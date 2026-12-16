// npx tsx --test lib/timer.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY, hasStarted, parse, pause, restore, resume, shownSeconds, tick } from "./timer";

const S = 1000;

test("counts only the time between resume and pause", () => {
  let t = resume(EMPTY, 0);
  t = tick(t, 30 * S);
  assert.equal(shownSeconds(t), 30);
  t = pause(t, 40 * S);
  assert.equal(shownSeconds(t), 40);
  // An hour on the start screen or in another tab adds nothing.
  t = resume(t, 3_640 * S);
  t = pause(t, 3_650 * S);
  assert.equal(shownSeconds(t), 50);
});

test("a paused timer shows the same time however long it sits", () => {
  const t = pause(resume(EMPTY, 0), 75 * S);
  assert.equal(shownSeconds(tick(t, 10_000 * S)), 75);
});

test("resuming or pausing twice changes nothing", () => {
  const running = resume(EMPTY, 0);
  assert.equal(resume(running, 99 * S), running);
  const paused = pause(running, 10 * S);
  assert.equal(pause(paused, 99 * S), paused);
});

test("a timer left running when the page died stops at its last tick", () => {
  let t = resume(EMPTY, 0);
  t = tick(t, 12 * S);
  const saved = parse(JSON.stringify(t));
  const back = restore(saved);
  assert.equal(back.runningSince, null);
  assert.equal(shownSeconds(back), 12);
});

test("garbage in storage reads as no timer", () => {
  assert.equal(parse("{nope"), null);
  assert.equal(parse(JSON.stringify({ accumulatedMs: -5 })), null);
  assert.deepEqual(restore(parse(null)), EMPTY);
  assert.equal(hasStarted(EMPTY), false);
  assert.equal(hasStarted(resume(EMPTY, 1)), true);
});
