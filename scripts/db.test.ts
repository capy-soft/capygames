/**
 * Run every migration against a throwaway Postgres with Supabase's roles and
 * auth.uid() stubbed, then check who can change times, streaks and friendships.
 *
 *   docker run -d --name capygames-testdb -e POSTGRES_PASSWORD=test -p 55439:5432 postgres:17-alpine
 *   TEST_DATABASE_URL=postgres://postgres:test@localhost:55439/postgres pnpm test:db
 *
 * Never point it at a real database: it drops and recreates capygames_test.
 */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import type { Client } from 'pg';

import { appliedVersions, apply, applyOnce, clientFor, readMigrations } from './lib/migrations';

type Row = Record<string, unknown>;

const admin = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:test@localhost:55439/postgres';
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(admin))
  throw new Error('TEST_DATABASE_URL must be a local database.');

const SUPABASE_STUB = `
  do $$ begin
    -- Roles belong to the cluster and outlive the dropped test database.
    if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
  end $$;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  -- Supabase's defaults: the API roles get everything in public; RLS and grants do the rest.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

const ALICE = '00000000-0000-0000-0000-00000000000a';
const BOB = '00000000-0000-0000-0000-00000000000b';
const CAROL = '00000000-0000-0000-0000-00000000000c';

let db: Client;

/** Run sql as a role; for authenticated, as the given user. Rolls back. */
async function as<T = Record<string, unknown>>(
  role: string,
  user: string | null,
  sql: string,
  params: unknown[] = [],
) {
  await db.query<Row>('begin');
  try {
    await db.query<Row>(`set local role ${role}`);
    if (user) await db.query<Row>(`select set_config('request.jwt.claim.sub', $1, true)`, [user]);
    const res = await db.query<Row>(sql, params);
    return res.rows as T[];
  } finally {
    await db.query<Row>('rollback');
  }
}

/** Same, but commits (for setup through the service role). */
async function service(sql: string, params: unknown[] = []) {
  await db.query<Row>('begin');
  try {
    await db.query<Row>('set local role service_role');
    const res = await db.query<Row>(sql, params);
    await db.query<Row>('commit');
    return res.rows;
  } catch (e) {
    await db.query<Row>('rollback');
    throw e;
  }
}

async function puzzle(game: string, date: string): Promise<number> {
  const [row] = await service(
    `insert into puzzles (game, play_date, data, solution) values ($1, $2, '{}', '{}') returning id`,
    [game, date],
  );
  return Number(row!.id);
}

before(async () => {
  const root = clientFor(admin);
  await root.connect();
  await root.query('drop database if exists capygames_test');
  await root.query('create database capygames_test');
  await root.end();

  const url = new URL(admin);
  url.pathname = '/capygames_test';
  db = clientFor(url.toString());
  await db.connect();
  await db.query<Row>(SUPABASE_STUB);
  await appliedVersions(db);
  for (const m of readMigrations()) await apply(db, m);

  await db.query<Row>(`insert into auth.users (id) values ($1), ($2), ($3)`, [ALICE, BOB, CAROL]);
  await db.query<Row>(
    `insert into profiles (id, username) values ($1, 'alice'), ($2, 'bob'), ($3, 'carol')`,
    [ALICE, BOB, CAROL],
  );
});

after(async () => {
  await db.end();
});

void test('two builds migrating at once apply each migration once', async () => {
  const url = new URL(admin);
  url.pathname = '/capygames_test';
  const [a, b] = [clientFor(url.toString()), clientFor(url.toString())];
  await Promise.all([a.connect(), b.connect()]);
  try {
    const m = { version: '29990101000000', name: 'race', sql: 'create table race_check (id int)' };
    const results = await Promise.all([applyOnce(a, m), applyOnce(b, m)]);
    assert.deepEqual(results.sort(), [false, true]);
    const { rows } = await db.query<Row>(
      'select count(*)::int as n from supabase_migrations.schema_migrations where version = $1',
      [m.version],
    );
    assert.equal(rows[0]!.n, 1);
    assert.equal(await applyOnce(a, m), false);
  } finally {
    await Promise.all([a.end(), b.end()]);
  }
});

void test("signed-in users can't record solves or start puzzles themselves", async () => {
  const id = await puzzle('sudoku', '2027-01-01');
  await assert.rejects(
    as('authenticated', ALICE, `select record_solve($1, $2, 3, false, true, true)`, [ALICE, id]),
    /permission denied/,
  );
  await assert.rejects(
    as('authenticated', ALICE, `select start_puzzle($1, $2)`, [ALICE, id]),
    /permission denied/,
  );
  await assert.rejects(
    as('anon', null, `select start_puzzle($1, $2)`, [ALICE, id]),
    /permission denied/,
  );
});

void test('signed-in users can read but not write their own progress', async () => {
  const id = await puzzle('sudoku', '2027-01-02');
  await service(`select start_puzzle($1, $2)`, [ALICE, id]);
  await assert.rejects(
    as(
      'authenticated',
      ALICE,
      `insert into progress (user_id, puzzle_id, status, duration_seconds) values ($1, $2, 'solved', 1)`,
      [BOB, id],
    ),
    /row-level security/,
  );
  const updated = await as(
    'authenticated',
    ALICE,
    `update progress set status = 'solved', duration_seconds = 1 where user_id = $1 returning 1`,
    [ALICE],
  );
  assert.equal(updated.length, 0, 'update should match no rows');
  assert.equal((await as('authenticated', ALICE, `select 1 from progress`)).length, 1);
  assert.equal((await as('authenticated', BOB, `select 1 from progress`)).length, 0);
});

void test('start_puzzle keeps the first start time', async () => {
  const id = await puzzle('kakuro', '2027-01-03');
  const [first] = await service(`select start_puzzle($1, $2) as t`, [ALICE, id]);
  await new Promise((r) => setTimeout(r, 20));
  const [second] = await service(`select start_puzzle($1, $2) as t`, [ALICE, id]);
  assert.deepEqual(second!.t, first!.t);
});

void test("the first solve is final: replays don't change the time or best", async () => {
  const id = await puzzle('nonogram', '2027-01-04');
  await service(`select record_solve($1, $2, 100, false, true, true)`, [ALICE, id]);
  await service(`select record_solve($1, $2, 3, false, true, true)`, [ALICE, id]);
  const [p] = await service(
    `select duration_seconds, ranked from progress where user_id = $1 and puzzle_id = $2`,
    [ALICE, id],
  );
  const [s] = await service(
    `select best_seconds, total_solved from stats where user_id = $1 and game = 'nonogram'`,
    [ALICE],
  );
  assert.equal(p!.duration_seconds, 100);
  assert.equal(p!.ranked, true);
  assert.equal(s!.best_seconds, 100);
  assert.equal(s!.total_solved, 1);
});

void test("streaks: consecutive days count, gaps reset, archive replays don't count", async () => {
  const d1 = await puzzle('bridges', '2027-02-01');
  const d2 = await puzzle('bridges', '2027-02-02');
  const d4 = await puzzle('bridges', '2027-02-04');
  const old = await puzzle('bridges', '2027-01-15');
  const streak = async () =>
    (
      await service(
        `select current_streak, longest_streak, last_solved_date::text d from stats where user_id = $1 and game = 'bridges'`,
        [BOB],
      )
    )[0];

  await service(`select record_solve($1, $2, 50, false, true, true)`, [BOB, d1]);
  await service(`select record_solve($1, $2, 50, false, true, true)`, [BOB, d2]);
  assert.equal((await streak())!.current_streak, 2);
  await service(`select record_solve($1, $2, 50, false, true, false)`, [BOB, old]);
  assert.deepEqual(await streak(), { current_streak: 2, longest_streak: 2, d: '2027-02-02' });
  await service(`select record_solve($1, $2, 50, false, true, true)`, [BOB, d4]);
  assert.deepEqual(await streak(), { current_streak: 1, longest_streak: 2, d: '2027-02-04' });
});

void test('unranked and assisted solves never set a best time', async () => {
  const id = await puzzle('nonomini', '2027-03-01');
  await service(`select record_solve($1, $2, 9, true, false, true)`, [CAROL, id]);
  const [s] = await service(
    `select best_seconds, current_streak from stats where user_id = $1 and game = 'nonomini'`,
    [CAROL],
  );
  assert.equal(s!.best_seconds, null);
  assert.equal(s!.current_streak, 1);
});

void test("friendships are read-only to users and the leaderboard shows only friends' ranked times", async () => {
  await assert.rejects(
    as(
      'authenticated',
      ALICE,
      `insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`,
      [ALICE, BOB],
    ),
    /row-level security/,
  );
  const id = await puzzle('sudoku', '2027-04-01');
  await service(
    `insert into friendships (requester_id, addressee_id, status) values ($1, $2, 'accepted')`,
    [BOB, ALICE],
  );
  await service(`select record_solve($1, $2, 80, false, true, true)`, [ALICE, id]);
  await service(`select record_solve($1, $2, 70, false, true, true)`, [BOB, id]);
  await service(`select record_solve($1, $2, 60, false, true, true)`, [CAROL, id]); // not a friend
  const board = await as<{ username: string; seconds: number }>(
    'authenticated',
    ALICE,
    `select username, seconds from friend_leaderboard('sudoku', '2027-04-01')`,
  );
  assert.deepEqual(board, [
    { username: 'bob', seconds: 70 },
    { username: 'alice', seconds: 80 },
  ]);
  assert.equal((await as('authenticated', CAROL, `select 1 from friendships`)).length, 0);
  assert.equal((await as('authenticated', ALICE, `select 1 from friendships`)).length, 1);
  await assert.rejects(
    service(`insert into friendships (requester_id, addressee_id) values ($1, $2)`, [ALICE, BOB]),
    /friendships_pair_key/,
  );
});

void test('usernames are unique regardless of case and keep their format', async () => {
  await db.query<Row>(
    `insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000d1'), ('00000000-0000-0000-0000-0000000000d2')`,
  );
  await assert.rejects(
    service(
      `insert into profiles (id, username) values ('00000000-0000-0000-0000-0000000000d1', 'Alice')`,
    ),
    /profiles_username_lower_key/,
  );
  await assert.rejects(
    service(
      `insert into profiles (id, username) values ('00000000-0000-0000-0000-0000000000d2', 'no spaces')`,
    ),
    /profiles_username_format/,
  );
});

void test('puzzles only accept known games', async () => {
  await assert.rejects(puzzle('chess', '2027-05-01'), /puzzles_game_check/);
});
