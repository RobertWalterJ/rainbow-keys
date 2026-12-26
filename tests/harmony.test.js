import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAYABLE, chordsIn, keyThatFits, nameChord, neighbours, signOf } from "../js/music/harmony.js";
import { SCALES, scaleNotes, speller } from "../js/music/theory.js";
import { nameOf } from "../js/music/pitch.js";

const scale = (id) => SCALES.find((each) => each.id === id);
const chordNames = (id, root) =>
  chordsIn(scale(id), root).map((each) => nameOf(each.root) + signOf(each.chord));
const keyNames = (keys) => keys.map((key) => `${nameOf(key.root)} ${key.scale.id}`);

test("the chords of a key", () => {
  assert.deepEqual(chordNames("major", 60), ["C", "Dm", "Em", "F", "G", "Am", "B°"]);
  assert.deepEqual(chordNames("minor", 69), ["Am", "B°", "C", "Dm", "Em", "F", "G"]);
  assert.deepEqual(chordNames("major-pentatonic", 60), ["C", "Am"]);
});

test("every chord offered uses only notes of its scale", () => {
  for (const each of PLAYABLE) {
    const inside = new Set(scaleNotes(each).map((note) => note % 12));
    for (const { root, chord } of chordsIn(each, each.root))
      for (const step of chord.steps) assert.ok(inside.has((root + step) % 12), each.id);
  }
});

test("chords that were played are named, whichever note is lowest", () => {
  assert.deepEqual(nameChord([60, 64, 67]), { root: 0, sign: "", name: "major" });
  assert.deepEqual(nameChord([64, 67, 72]), { root: 0, sign: "", name: "major" });
  assert.deepEqual(nameChord([62, 65, 69]), { root: 2, sign: "m", name: "minor" });
  assert.deepEqual(nameChord([67, 71, 74, 77]), { root: 7, sign: "7", name: "seventh" });
  assert.equal(nameChord([60, 62, 64]), null, "a run of steps is not a chord");
  assert.equal(nameChord([60, 72, 67]), null, "two different notes are not a chord");
});

test("the neighbours of a key", () => {
  const { same, near } = neighbours(scale("major"), 60);
  assert.deepEqual(keyNames(near).sort(), ["F major", "G major"]);
  assert.ok(keyNames(same).includes("A minor") && keyNames(same).includes("D dorian"));
});

test("notes from outside point to the key they belong to", () => {
  const major = scale("major");
  assert.equal(keyThatFits([60, 62, 64, 65], major, 60), null, "they fit already");
  assert.equal(keyThatFits([60, 66], major, 60), null, "too few to tell");
  assert.deepEqual(keyNames([keyThatFits([67, 69, 71, 66], major, 60)]), ["G major"]);
});

test("scales of seven notes use every letter once", () => {
  const names = (id, root) =>
    scaleNotes(scale(id), root)
      .slice(0, -1)
      .map(speller(scale(id), root))
      .join(" ");
  assert.equal(names("hijaz", 62), "D E♭ F♯ G A B♭ C");
  assert.equal(names("major", 61), "D♭ E♭ F G♭ A♭ B♭ C");
  assert.equal(names("major", 65), "F G A B♭ C D E");
  assert.equal(names("harmonic-minor", 69), "A B C D E F G♯");
});
