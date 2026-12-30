import { test } from "node:test";
import assert from "node:assert/strict";
import { isPlayable, playableParts, problemWith } from "../js/music/valid.js";
import { parseABC } from "../js/music/abc.js";
import { parseMIDI } from "../js/music/midi.js";
import { SONGS } from "../js/data/songs.js";

const song = (notes, time = [4, 4]) => ({ time, bpm: 90, notes });

test("every song in the app is playable", () => {
  assert.deepEqual(SONGS.map(problemWith).filter(Boolean), []);
});

test("notes that would freeze the app are refused", () => {
  assert.ok(!isPlayable(parseABC("K:C\nC D E99999999 F|")));
  for (const d of [0, -1, NaN, Infinity, null, 1000]) assert.ok(!isPlayable(song([{ m: 60, d }])));
  assert.ok(!isPlayable(song(Array(6000).fill({ m: 60, d: 1 }))));
  assert.ok(!isPlayable(song([{ m: "60<b>", d: 1 }])));
  assert.ok(!isPlayable(null));
});

test("a time signature must make sense", () => {
  const notes = [{ m: 60, d: 1 }];
  for (const time of [[0, 4], [4, 0], [4, 5], undefined, "4/4"]) assert.ok(!isPlayable({ time, notes }));
  assert.ok(isPlayable(song(notes, [7, 8])));
});

test("good parts are kept when another part is broken, and the reason is given when none is good", () => {
  const good = song([{ m: 60, d: 1 }]);
  assert.equal(playableParts([song([]), good]).length, 1);
  assert.throws(() => playableParts([song([])]), /No notes/);
  assert.equal(playableParts([{ ...good, bpm: 1e9 }])[0].bpm, 0);
});

test("a MIDI file with a pause of millions of beats is read quickly and refused", () => {
  const events = [
    0, 0x90, 60, 64, 96, 0x80, 60, 0, 0xff, 0xff, 0xff, 0x7f, 0x90, 62, 64, 96, 0x80, 62, 0, 0, 0xff, 0x2f, 0,
  ];
  const head = [
    0x4d,
    0x54,
    0x68,
    0x64,
    0,
    0,
    0,
    6,
    0,
    0,
    0,
    1,
    0,
    96,
    0x4d,
    0x54,
    0x72,
    0x6b,
    0,
    0,
    0,
    events.length,
  ];
  const parts = parseMIDI(new Uint8Array([...head, ...events]).buffer);
  assert.throws(() => playableParts(parts));
});
