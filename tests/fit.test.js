import { test } from "node:test";
import assert from "node:assert/strict";
import { fitToPiano } from "../js/music/fit.js";

const song = (...pitches) => ({ title: "t", notes: pitches.map((m) => ({ m, d: 1 })) });
const pitches = (fitted) => fitted.notes.map((note) => note.m);

test("leaves a tune that already fits", () => {
  const fitted = fitToPiano(song(60, 64, 67, null));
  assert.deepEqual(pitches(fitted), [60, 64, 67, null]);
  assert.deepEqual(fitted.fit, { shift: 0, folded: 0, black: 0 });
});

test("moves a low tune up by whole octaves", () => {
  const fitted = fitToPiano(song(36, 40, 43));
  assert.deepEqual(pitches(fitted), [60, 64, 67]);
  assert.equal(fitted.fit.shift, 24);
});

test("changes key to avoid black keys", () => {
  const fitted = fitToPiano(song(61, 63, 65, 66, 68));
  assert.equal(fitted.fit.black, 0);
});

test("folds notes when the range is too wide", () => {
  const fitted = fitToPiano(song(36, 60, 96));
  assert.ok(pitches(fitted).every((m) => m >= 60 && m <= 84));
  assert.ok(fitted.fit.folded > 0);
});

test("does not change the original", () => {
  const original = song(36);
  fitToPiano(original);
  assert.equal(original.notes[0].m, 36);
});
