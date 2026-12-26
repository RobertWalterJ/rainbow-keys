/** Cross-checks our hand-written scales and chords against Tonal, an independent music theory library. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { SCALES, CHORDS, scaleNotes } from "../js/music/theory.js";

// Tonal is a development dependency. Without `npm install` these tests are skipped.
const tonal = await import("tonal").catch(() => null);
const options = { skip: !tonal && "run npm install to compare with Tonal" };

/** Our scale id to Tonal's name for it. Scales that Tonal does not list are left out. */
const SCALE_NAMES = {
  major: "major",
  minor: "aeolian",
  "harmonic-minor": "harmonic minor",
  "melodic-minor": "melodic minor",
  chromatic: "chromatic",
  dorian: "dorian",
  phrygian: "phrygian",
  lydian: "lydian",
  mixolydian: "mixolydian",
  locrian: "locrian",
  "major-pentatonic": "major pentatonic",
  "minor-pentatonic": "minor pentatonic",
  blues: "blues",
  "whole-tone": "whole tone",
  hijaz: "phrygian dominant",
  bhairav: "double harmonic major",
  kafi: "dorian",
  kalyan: "lydian",
  hirajoshi: "hirajoshi",
  "hungarian-minor": "hungarian minor",
  "ukrainian-dorian": "dorian #4",
  tizita: "major pentatonic",
  pelog: "pelog",
  "in-scale": "kumoijoshi",
  ambassel: "kumoijoshi",
  ryukyu: "ionian pentatonic",
};

const CHORD_SYMBOLS = {
  Major: "M",
  Minor: "m",
  Diminished: "dim",
  Augmented: "aug",
  "Dominant seventh": "7",
};

const semitones = (intervals) => intervals.map((interval) => tonal.Interval.semitones(interval));

test("scales agree with Tonal", options, () => {
  for (const [id, name] of Object.entries(SCALE_NAMES)) {
    const scale = SCALES.find((one) => one.id === id);
    const theirs = tonal.Scale.get("C " + name);
    assert.ok(!theirs.empty, `Tonal does not know "${name}"`);
    assert.deepEqual(scaleNotes(scale, 0).slice(0, -1), semitones(theirs.intervals), id);
  }
});

test("chords agree with Tonal", options, () => {
  for (const chord of CHORDS) {
    const theirs = tonal.Chord.get("C" + CHORD_SYMBOLS[chord.name]);
    assert.deepEqual(chord.steps, semitones(theirs.intervals), chord.name);
  }
});
