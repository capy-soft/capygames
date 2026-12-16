import { test } from "node:test";
import assert from "node:assert/strict";
import { isLive, pickSubscription } from "./subscription";

const sub = (id: string, status: string, created: number) => ({ id, status, created });

test("no subscriptions picks nothing", () => {
  assert.equal(pickSubscription([]), null);
});

test("an active subscription beats a newer canceled one", () => {
  const picked = pickSubscription([sub("old", "active", 1), sub("new", "canceled", 2)]);
  assert.equal(picked?.id, "old");
});

test("among equals the newest wins", () => {
  const picked = pickSubscription([sub("a", "canceled", 1), sub("b", "canceled", 3), sub("c", "canceled", 2)]);
  assert.equal(picked?.id, "b");
});

test("past_due outranks incomplete", () => {
  const picked = pickSubscription([sub("a", "incomplete", 5), sub("b", "past_due", 1)]);
  assert.equal(picked?.id, "b");
});

test("only billed statuses block a new checkout", () => {
  for (const s of ["active", "trialing", "past_due", "unpaid"]) assert.equal(isLive(s), true, s);
  for (const s of ["canceled", "incomplete", "incomplete_expired", "paused"]) assert.equal(isLive(s), false, s);
});
