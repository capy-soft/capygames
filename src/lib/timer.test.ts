import { expect, test } from 'vitest';

import { EMPTY, hasStarted, parse, pause, restore, resume, shownSeconds, tick } from './timer';

const S = 1000;

test('counts only the time between resume and pause', () => {
  let t = resume(EMPTY, 0);
  t = tick(t, 30 * S);
  expect(shownSeconds(t)).toBe(30);
  t = pause(t, 40 * S);
  expect(shownSeconds(t)).toBe(40);
  // An hour on the start screen or in another tab adds nothing.
  t = resume(t, 3_640 * S);
  t = pause(t, 3_650 * S);
  expect(shownSeconds(t)).toBe(50);
});

test('a paused timer shows the same time however long it sits', () => {
  const t = pause(resume(EMPTY, 0), 75 * S);
  expect(shownSeconds(tick(t, 10_000 * S))).toBe(75);
});

test('resuming or pausing twice changes nothing', () => {
  const running = resume(EMPTY, 0);
  expect(resume(running, 99 * S)).toBe(running);
  const paused = pause(running, 10 * S);
  expect(pause(paused, 99 * S)).toBe(paused);
});

test('a timer left running when the page died stops at its last tick', () => {
  let t = resume(EMPTY, 0);
  t = tick(t, 12 * S);
  const saved = parse(JSON.stringify(t));
  const back = restore(saved);
  expect(back.runningSince).toBe(null);
  expect(shownSeconds(back)).toBe(12);
});

test('garbage in storage reads as no timer', () => {
  expect(parse('{nope')).toBe(null);
  expect(parse(JSON.stringify({ accumulatedMs: -5 }))).toBe(null);
  expect(restore(parse(null))).toEqual(EMPTY);
  expect(hasStarted(EMPTY)).toBe(false);
  expect(hasStarted(resume(EMPTY, 1))).toBe(true);
});
