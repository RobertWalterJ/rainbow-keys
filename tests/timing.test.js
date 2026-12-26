import { test } from "node:test";
import assert from "node:assert/strict";
import {
  catchNote,
  compareRhythm,
  isMissed,
  judgeLength,
  lastStretch,
  starsFor,
} from "../js/music/timing.js";

const SPEED = 2; // quarter notes per second
const tune = () => [
  { m: 60, t: 0 },
  { m: 60, t: 1 },
  { m: null, t: 2 },
  { m: 64, t: 3 },
];
const is = (wanted) => (midi) => midi === wanted;

test("a note played on time is perfect, and a little late is good", () => {
  const notes = tune();
  assert.deepEqual(catchNote(notes, 3.1, SPEED, is(64)), { note: notes[3], result: "perfect" });
  assert.deepEqual(catchNote(notes, 3.6, SPEED, is(64)), { note: notes[3], result: "good" });
});

test("a note played far too early, too late or on the wrong key catches nothing", () => {
  assert.equal(catchNote(tune(), 2, SPEED, is(64)), null);
  assert.equal(catchNote(tune(), 4, SPEED, is(64)), null);
  assert.equal(catchNote(tune(), 3, SPEED, is(62)), null);
});

test("of two equal notes the nearer one is caught, and never twice", () => {
  const notes = tune();
  assert.equal(catchNote(notes, 0.9, SPEED, is(60)).note, notes[1]);
  notes[1].result = "good";
  assert.equal(catchNote(notes, 0.9, SPEED, is(60)), null);
});

test("a note is missed only once it can no longer be caught, and a rest never is", () => {
  const notes = tune();
  assert.equal(isMissed(notes[3], 3.7, SPEED), false);
  assert.equal(isMissed(notes[3], 3.8, SPEED), true);
  assert.equal(isMissed(notes[2], 9, SPEED), false);
  assert.equal(isMissed({ ...notes[3], result: "good" }, 9, SPEED), false);
});

test("a long note cut short is told apart from one that was held", () => {
  assert.equal(judgeLength(0.5, 1), "short");
  assert.equal(judgeLength(0.9, 1), "right");
  assert.equal(judgeLength(1.4, 1), "right");
  assert.equal(judgeLength(4, 1), "long");
});

test("everybody who joins in gets a star", () => {
  assert.deepEqual([0.1, 0.7, 1].map(starsFor), [1, 2, 3]);
});

test("a rhythm matches at any steady speed near the one that was heard", () => {
  assert.ok(compareRhythm([0, 600, 1200], [1, 1, 2], 600).matched);
  assert.ok(compareRhythm([0, 800, 1600], [1, 1, 2], 600).matched);
  assert.ok(!compareRhythm([0, 200, 1200], [1, 1, 2], 600).matched);
  assert.ok(!compareRhythm([0, 200], [2, 2], 600).matched, "two taps have only their speed to go by");
});

test("the tap that was furthest off is found", () => {
  const { starts, played, worst } = compareRhythm([0, 600, 900, 1800], [1, 1, 1, 1], 600);
  assert.deepEqual(starts, [0, 1, 2, 3]);
  assert.deepEqual(played, [0, 1, 1.5, 3]);
  assert.equal(worst, 2);
});

test("the stretch to hear again is the last bar and a little before it", () => {
  assert.deepEqual(lastStretch([0, 1, 2, 3, 4, 5, 6], 4), { from: 0, to: 6 });
  assert.deepEqual(lastStretch([4, 5, 9], 2), { from: 4, to: 9 });
  assert.deepEqual(lastStretch([30, 40], 16), { from: 16, to: 40 });
  assert.deepEqual(lastStretch([13], 4), { from: 12, to: 13 });
});
