import { test } from "node:test";
import assert from "node:assert/strict";
import { INSTRUMENTS, leftToRight } from "../js/data/instruments.js";
import { SONGS } from "../js/data/songs.js";
import { fitExactly } from "../js/music/fit.js";
import { nearestNote, nearestBar, ontoToy } from "../js/audio/hearing.js";
import { noteTracker } from "../js/audio/note-tracker.js";
import { useInstrument, colOf, colourWord } from "../js/music/pitch.js";

test("each toy lists its keys from low to high, and lays out exactly those keys", () => {
  for (const toy of Object.values(INSTRUMENTS)) {
    const sorted = [...toy.keys].sort((a, b) => a - b);
    assert.deepEqual(toy.keys, sorted, toy.id);
    assert.deepEqual(
      [...leftToRight(toy)].sort((a, b) => a - b),
      sorted,
      toy.id,
    );
    for (const [colour, ink, word] of Object.values(toy.colours)) assert.ok(colour && ink && word, toy.id);
  }
});

test("the xylophone paints its two Cs differently, and the piano does not", () => {
  useInstrument("xylophone");
  assert.equal(colourWord(60), "purple");
  assert.equal(colourWord(72), "red");
  useInstrument("piano");
  assert.equal(colOf(60), colOf(72));
});

test("a song moved to another toy keeps its shape and uses only that toy's keys", () => {
  for (const { id, keys } of [INSTRUMENTS.xylophone, INSTRUMENTS.kalimba]) {
    const moved = SONGS.map((song) => [song, fitExactly(song, keys)]).filter(([, fitted]) => fitted);
    assert.ok(moved.length >= 10, `${id}: only ${moved.length} songs`);
    for (const [song, fitted] of moved) {
      const shift = fitted.notes.find((note) => note.m).m - song.notes.find((note) => note.m).m;
      fitted.notes.forEach((note, i) => {
        assert.equal(note.m, song.notes[i].m === null ? null : song.notes[i].m + shift);
        assert.ok(note.m === null || keys.includes(note.m), `${id}: ${song.id}`);
      });
    }
  }
  assert.equal(fitExactly({ notes: [{ m: 60 }, { m: 61 }, { m: 62 }] }, INSTRUMENTS.xylophone.keys), null);
});

test("a heard pitch goes to the nearest note, or to the nearest bar once taught", () => {
  assert.equal(nearestNote(60.3), 60);
  assert.equal(nearestNote(60.5), null);
  assert.equal(nearestNote(60.5, 0.5), 60);
  const taught = [96.4, 98.1, 100.6, 101.2, 103.5, 105.3, 107.4, 108.2]; // high and out of tune
  const { keys } = INSTRUMENTS.xylophone;
  taught.forEach((pitch, i) => assert.equal(nearestBar(pitch + 0.1, taught, keys), keys[i]));
  assert.equal(nearestBar(90, taught, keys), null);
  assert.equal(ontoToy(100, INSTRUMENTS.xylophone), 64);
});

test("struck metal bars are told apart once taught, though they are high and out of tune", () => {
  const RATE = 48000;
  const taught = [96.4, 98.1, 100.6, 101.2, 103.5, 105.3, 107.4, 108.2];
  const { keys, highestHz } = INSTRUMENTS.xylophone;
  const wave = new Float32Array(RATE * 9);
  taught.forEach((pitch, n) => {
    const hz = 440 * 2 ** ((pitch - 69) / 12);
    for (let i = 0; i < RATE; i++) {
      const t = i / RATE;
      // a bar also rings at about 2.76 times its main pitch, which dies away quickly
      wave[((n * 1.1 + 0.1) * RATE + i) | 0] +=
        0.3 * Math.exp(-6 * t) * Math.sin(2 * Math.PI * hz * t) +
        0.12 * Math.exp(-30 * t) * Math.sin(2 * Math.PI * 2.76 * hz * t);
    }
  });
  const heard = [];
  const tracker = noteTracker(RATE, (midi) => heard.push(midi), {
    nearest: (pitch) => nearestBar(pitch, taught, keys),
    highestHz: () => highestHz,
  });
  for (let i = 0; i + 2048 < wave.length; i += 1344) tracker.hear(wave.subarray(i, i + 2048));
  assert.deepEqual(heard, keys);
});
