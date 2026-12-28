import { test } from "node:test";
import assert from "node:assert/strict";
import { INSTRUMENTS, leftToRight } from "../js/data/instruments.js";
import { SONGS } from "../js/data/songs.js";
import { fitExactly } from "../js/music/fit.js";
import { expected, nearestNote, nearestBar, ontoToy } from "../js/audio/hearing.js";
import { strikeTracker } from "../js/audio/strike-tracker.js";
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

/** Plays strikes ({ at, pitch, over }) on a toy through the strike tracker. `over` lists [times the pitch, loudness, fade]. */
function strike(toy, strikes, seconds, pitches = expected(toy)) {
  const RATE = 48000;
  const SIZE = 4096;
  const wave = new Float32Array(RATE * seconds);
  for (const { at, pitch, loud = 0.2, over = [] } of strikes) {
    const hz = 440 * 2 ** ((pitch - 69) / 12);
    for (let i = Math.round(at * RATE); i < wave.length; i++) {
      const t = i / RATE - at;
      wave[i] += loud * Math.exp(-4 * t) * Math.sin(2 * Math.PI * hz * t);
      for (const [times, share, fade] of over)
        wave[i] += loud * share * Math.exp(-fade * t) * Math.sin(2 * Math.PI * times * hz * t);
    }
  }
  const heard = [];
  const tracker = strikeTracker(RATE, (midi) => heard.push(midi), {
    nearest: (pitch) => nearestBar(pitch, pitches, toy.keys),
    range: () => toy.range,
    softest: () => toy.softest,
  });
  for (let i = 0; i + SIZE < wave.length; i += 1344) tracker.hear(wave.subarray(i, i + SIZE));
  return heard;
}

test("xylophone bars are told apart, though an overtone is louder than the note", () => {
  const toy = INSTRUMENTS.xylophone;
  const measured = [83.97, 85.86, 87.93, 88.87, 90.93, 93.03, 94.97, 95.89]; // from a recording of the toy
  const strikes = measured.map((pitch, i) => ({ at: 0.3 + i * 0.5, pitch, over: [[2.58, 1.6, 12]] }));
  assert.deepEqual(strike(toy, strikes, 5), toy.keys);
});

test("kalimba keys are told apart while the ones before still ring, even when some are flat", () => {
  const toy = INSTRUMENTS.kalimba;
  const measured = [60.33, 62.2, 64.09, 65.1, 66.91, 69.17, 71.11, 72.23, 74.14, 76.15, 77.21, 79.15, 81.12, 82.65, 84.28, 85.27]; // prettier-ignore
  const strikes = measured.map((pitch, i) => ({ at: 0.3 + i * 0.4, pitch }));
  assert.deepEqual(strike(toy, strikes, 7.5), toy.keys.slice(0, 16));
});

test("the same key struck twice is heard twice, and a faint sound is not heard", () => {
  const strikes = [
    { at: 0.3, pitch: 72 },
    { at: 0.9, pitch: 72 },
    { at: 1.5, pitch: 76, loud: 0.01 },
  ];
  assert.deepEqual(strike(INSTRUMENTS.kalimba, strikes, 2.5), [72, 72]);
});

test("a toy that is out of tune is heard by the pitches it was taught", () => {
  const taught = [84.6, 86.7, 88.8, 89.9, 91.9, 94, 95.9, 96.9];
  const strikes = taught.map((pitch, i) => ({ at: 0.3 + i * 0.5, pitch }));
  assert.deepEqual(strike(INSTRUMENTS.xylophone, strikes, 5, taught), INSTRUMENTS.xylophone.keys);
});
