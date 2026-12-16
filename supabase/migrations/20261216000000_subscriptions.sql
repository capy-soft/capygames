-- Premium subscriptions (Stripe). Written only by the Stripe webhook using the
-- service role; users can read their own row. Kept out of `profiles` because
-- users may update their own profile row, and must not be able to grant
-- themselves premium.
create table if not exists subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text not null default 'inactive',  -- Stripe subscription status
  price_id text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table subscriptions enable row level security;

drop policy if exists "subscriptions_select_own" on subscriptions;
create policy "subscriptions_select_own" on subscriptions
  for select to authenticated using (auth.uid() = user_id);
