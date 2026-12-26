import { test } from "node:test";
import assert from "node:assert/strict";
import { parseABC } from "../js/music/abc.js";

const tune = (body, header = "M:4/4\nL:1/4\nK:C") => parseABC(`X:1\n${header}\n${body}`);
const pitches = (song) => song.notes.map((note) => note.m);
const lengths = (song) => song.notes.map((note) => note.d);

test("reads the header", () => {
  const song = parseABC("T:Test\nC:Someone\nM:3/4\nL:1/8\nQ:1/4=90\nK:G\nG2 A2 B2|");
  assert.equal(song.title, "Test");
  assert.equal(song.credit, "Someone");
  assert.deepEqual(song.time, [3, 4]);
  assert.equal(song.bpm, 90);
  assert.deepEqual(lengths(song), [1, 1, 1]);
});

test("octaves, rests and lengths", () => {
  const song = tune("C, C c c' z2 D/ E3/2");
  assert.deepEqual(pitches(song), [48, 60, 72, 84, null, 62, 64]);
  assert.deepEqual(lengths(song), [1, 1, 1, 1, 2, 0.5, 1.5]);
});

test("key signatures and accidentals last to the bar line", () => {
  assert.deepEqual(pitches(tune("F =F F|F", "K:G")), [66, 65, 65, 66]);
  const flat = tune("B", "K:Dm");
  assert.deepEqual(pitches(flat), [70]);
  assert.equal(flat.flats, true);
});

test("ties, broken rhythm, triplets and chords", () => {
  assert.deepEqual(lengths(tune("C-C D>E")), [2, 1.5, 0.5]);
  assert.deepEqual(lengths(tune("(3CDE")), [2 / 3, 2 / 3, 2 / 3]);
  assert.deepEqual(pitches(tune("[CEG]2")), [67]);
});

test("repeats with first and second endings", () => {
  assert.deepEqual(pitches(tune("|:C D|1 E:|2 F|]")), [60, 62, 64, 60, 62, 65]);
});

test("notices a pickup and marks phrases", () => {
  const song = tune("G|c c c c|\nd d d d|");
  assert.equal(song.pick, 1);
  assert.deepEqual(
    song.notes.map((note) => note.p),
    [true, false, false, false, false, true, false, false, false],
  );
});

test("keeps only the first voice and the first tune", () => {
  const song = parseABC("X:1\nK:C\nV:1\nC\nV:2\nE\nX:2\nK:C\nG");
  assert.deepEqual(pitches(song), [60]);
});

test("explains what is wrong", () => {
  assert.throws(() => parseABC("CDE"), /K: for the key/);
  assert.throws(() => parseABC("K:C\nz4"), /No notes/);
});
