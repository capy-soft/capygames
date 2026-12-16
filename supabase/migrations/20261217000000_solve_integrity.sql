-- Solve integrity: times, streaks and friendships can only change through the
-- server, after it has checked the answer.
--
-- Before this, any signed-in user could call record_solve from the browser
-- (Supabase grants EXECUTE to anon and authenticated by default), write their
-- own progress rows, re-solve to overwrite a best time, and insert an
-- "accepted" friendship with anyone.

-- ------------------------------------------------------------
-- Constraints that match what the app already assumes
-- ------------------------------------------------------------

alter table puzzles
  add constraint puzzles_game_check
  check (game in ('sudoku', 'nonogram', 'nonomini', 'kakuro', 'bridges'));
create index puzzles_play_date_idx on puzzles (play_date);

alter table profiles
  add constraint profiles_username_format
  check (username ~ '^[A-Za-z0-9_]{3,20}$');
-- "Sam" and "sam" are the same person to everyone reading a leaderboard.
create unique index profiles_username_lower_key on profiles (lower(username));

-- ------------------------------------------------------------
-- Progress: server-recorded start, ranked flag, no client writes
-- ------------------------------------------------------------

alter table progress
  add column started_at timestamptz,
  -- true only for an unassisted solve the server validated and timed from its
  -- own started_at. Leaderboards read only ranked rows.
  add column ranked boolean not null default false,
  add constraint progress_status_check check (status in ('in_progress', 'solved')),
  add constraint progress_duration_check check (duration_seconds is null or duration_seconds > 0);

-- Solves recorded before this migration keep ranked = false: their answers
-- were validated, but their times were whatever the browser sent.

create index progress_leaderboard_idx
  on progress (puzzle_id, duration_seconds)
  where status = 'solved' and ranked;

drop policy "progress_all" on progress;
create policy "progress_select_own" on progress
  for select to authenticated using ((select auth.uid()) = user_id);
-- No insert/update/delete policies: writes go through start_puzzle and
-- record_solve, called by the server with the service role.

-- ------------------------------------------------------------
-- Friendships: one row per pair, requester → addressee
-- ------------------------------------------------------------

-- The old table had no rows and a shape the addressee could never accept.
drop function friend_leaderboard(text, date);
drop table friendships;

create table friendships (
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  primary key (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
-- A→B and B→A are the same friendship.
create unique index friendships_pair_key
  on friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_idx on friendships (addressee_id, status);

alter table friendships enable row level security;
create policy "friendships_select_own" on friendships
  for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));
-- Requests, accepts and removals go through the server (friends feature).

-- ------------------------------------------------------------
-- Server-only functions
-- ------------------------------------------------------------

drop function record_solve(bigint, integer, boolean);

-- First open of a puzzle: remember when, by the server's clock.
create function start_puzzle(p_user_id uuid, p_puzzle_id bigint)
returns timestamptz
language sql
security definer
set search_path = ''
as $$
  insert into public.progress (user_id, puzzle_id, status, started_at, updated_at)
  values (p_user_id, p_puzzle_id, 'in_progress', now(), now())
  on conflict (user_id, puzzle_id) do update
    set started_at = coalesce(public.progress.started_at, excluded.started_at)
  returning started_at;
$$;

-- Record a validated solve. The first solve of a puzzle is final: replaying it
-- never changes the time, the streak or the best.
--   p_daily: the puzzle is the player's "today" (counts for streak, total and
--            best); false for archive replays.
--   p_ranked: unassisted, validated and timed against started_at.
create function record_solve(
  p_user_id uuid,
  p_puzzle_id bigint,
  p_seconds int,
  p_assisted boolean,
  p_ranked boolean,
  p_daily boolean
)
returns public.stats
language plpgsql
security definer
set search_path = ''
as $$
declare
  g text;
  d date;
  already boolean;
  cur public.stats;
  new_streak int;
begin
  select game, play_date into g, d from public.puzzles where id = p_puzzle_id;
  if g is null then
    raise exception 'puzzle % not found', p_puzzle_id;
  end if;

  select status = 'solved' into already
  from public.progress where user_id = p_user_id and puzzle_id = p_puzzle_id;

  if coalesce(already, false) then
    select * into cur from public.stats where user_id = p_user_id and game = g;
    return cur;
  end if;

  insert into public.progress
    (user_id, puzzle_id, status, duration_seconds, assisted, ranked, completed_at, updated_at)
  values
    (p_user_id, p_puzzle_id, 'solved', p_seconds, p_assisted, p_ranked, now(), now())
  on conflict (user_id, puzzle_id) do update set
    status = 'solved',
    duration_seconds = excluded.duration_seconds,
    assisted = excluded.assisted,
    ranked = excluded.ranked,
    completed_at = excluded.completed_at,
    updated_at = excluded.updated_at;

  if not p_daily then
    select * into cur from public.stats where user_id = p_user_id and game = g;
    return cur;
  end if;

  select * into cur from public.stats where user_id = p_user_id and game = g;

  new_streak := case
    when cur.last_solved_date >= d     then cur.current_streak
    when cur.last_solved_date = d - 1  then cur.current_streak + 1
    else 1
  end;

  insert into public.stats
    (user_id, game, current_streak, longest_streak, best_seconds, total_solved, last_solved_date)
  values
    (p_user_id, g, new_streak, new_streak, case when p_ranked then p_seconds end, 1, d)
  on conflict (user_id, game) do update set
    current_streak = new_streak,
    longest_streak = greatest(public.stats.longest_streak, new_streak),
    best_seconds = case
      when p_ranked then least(coalesce(public.stats.best_seconds, p_seconds), p_seconds)
      else public.stats.best_seconds
    end,
    total_solved = public.stats.total_solved + 1,
    last_solved_date = greatest(public.stats.last_solved_date, d);

  select * into cur from public.stats where user_id = p_user_id and game = g;
  return cur;
end;
$$;

-- The caller's and accepted friends' ranked times for one puzzle.
create function friend_leaderboard(p_game text, p_date date)
returns table (user_id uuid, username text, seconds int)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select auth.uid() as id),
  circle as (
    select id from me
    union
    select case when f.requester_id = me.id then f.addressee_id else f.requester_id end
    from public.friendships f, me
    where f.status = 'accepted' and me.id in (f.requester_id, f.addressee_id)
  )
  select pg.user_id, pr.username, pg.duration_seconds
  from public.progress pg
  join public.puzzles z on z.id = pg.puzzle_id and z.game = p_game and z.play_date = p_date
  join public.profiles pr on pr.id = pg.user_id
  where pg.status = 'solved' and pg.ranked and pg.user_id in (select id from circle)
  order by pg.duration_seconds, pg.completed_at;
$$;

revoke all on function start_puzzle(uuid, bigint) from public, anon, authenticated;
revoke all on function record_solve(uuid, bigint, int, boolean, boolean, boolean) from public, anon, authenticated;
grant execute on function start_puzzle(uuid, bigint) to service_role;
grant execute on function record_solve(uuid, bigint, int, boolean, boolean, boolean) to service_role;

revoke all on function friend_leaderboard(text, date) from public, anon;
grant execute on function friend_leaderboard(text, date) to authenticated, service_role;
