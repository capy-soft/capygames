import { expect, test } from 'vitest';

import { isLive, pickSubscription } from './subscription';

const sub = (id: string, status: string, created: number) => ({ id, status, created });

test('no subscriptions picks nothing', () => {
  expect(pickSubscription([])).toBe(null);
});

test('an active subscription beats a newer canceled one', () => {
  const picked = pickSubscription([sub('old', 'active', 1), sub('new', 'canceled', 2)]);
  expect(picked?.id).toBe('old');
});

test('among equals the newest wins', () => {
  const picked = pickSubscription([
    sub('a', 'canceled', 1),
    sub('b', 'canceled', 3),
    sub('c', 'canceled', 2),
  ]);
  expect(picked?.id).toBe('b');
});

test('past_due outranks incomplete', () => {
  const picked = pickSubscription([sub('a', 'incomplete', 5), sub('b', 'past_due', 1)]);
  expect(picked?.id).toBe('b');
});

test('only billed statuses block a new checkout', () => {
  for (const s of ['active', 'trialing', 'past_due', 'unpaid']) expect(isLive(s), s).toBe(true);
  for (const s of ['canceled', 'incomplete', 'incomplete_expired', 'paused'])
    expect(isLive(s), s).toBe(false);
});
