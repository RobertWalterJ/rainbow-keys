/** Which chords live in a key, which keys are neighbours, and what somebody has just played. */
import { detect } from "../../vendor/tonal/chord-detect.js";
import { CHORDS, SCALES, scaleNotes } from "./theory.js";
import { SHARP } from "./pitch.js";

const pitchClass = (midi) => ((midi % 12) + 12) % 12;
const classesOf = (scale, root) => new Set(scaleNotes(scale, root).map(pitchClass));
const holdsAll = (set, classes) => [...classes].every((each) => set.has(each));

/** Scales that every key of a piano can play. */
export const PLAYABLE = SCALES.filter((scale) => !scale.quarter);

const TRIADS = CHORDS.filter((chord) => chord.steps.length === 3);

/**
 * The three-note chord on each note of a scale, made only of its notes. Notes that carry none are left out.
 *
 * @returns {{number: number, root: number, chord: object}[]} number is the place of its lowest note in the scale
 */
export function chordsIn(scale, root) {
  const inside = classesOf(scale, root);
  return scaleNotes(scale, root)
    .slice(0, -1)
    .map((note, i) => ({
      number: i + 1,
      root: 60 + pitchClass(note),
      chord: TRIADS.find(({ steps }) => steps.every((step) => inside.has(pitchClass(note + step)))),
    }))
    .filter(({ chord }) => chord);
}

/** The endings that Tonal puts after the root, for the chords worth naming here, with their usual sign and full name. */
const KINDS = {
  M: ["", "major"],
  m: ["m", "minor"],
  dim: ["°", "diminished"],
  aug: ["+", "augmented"],
  7: ["7", "seventh"],
  maj7: ["maj7", "major seventh"],
  m7: ["m7", "minor seventh"],
  sus4: ["sus4", "suspended fourth"],
};

/** The sign for one of the chords in theory.js, such as m for Minor. */
export const signOf = (chord) =>
  Object.values(KINDS).find(([, name]) => name === chord.name.toLowerCase())?.[0];

/**
 * Names three or more notes that were played together, whichever of them is lowest.
 *
 * @param {number[]} midis
 * @returns {{root: number, sign: string, name: string} | null} root is a pitch class, 0 for C
 */
export function nameChord(midis) {
  const inOrder = [...new Set([...midis].sort((a, b) => a - b).map(pitchClass))];
  if (inOrder.length < 3) return null;
  for (const answer of detect(inOrder.map((each) => SHARP[each].replace("♯", "#")))) {
    const [, root, kind] = answer.match(/^([A-G]#?)([^/]*)/) || [];
    if (KINDS[kind]) {
      const [sign, name] = KINDS[kind];
      return { root: SHARP.indexOf(root.replace("#", "♯")), sign, name };
    }
  }
  return null;
}

const WESTERN = PLAYABLE.filter((scale) => scale.group !== "Around the world" && scale.id !== "chromatic");
const ROOTS = Array.from({ length: 12 }, (_, i) => 60 + i);

/** Every familiar scale on every home note. */
const KEYS = WESTERN.flatMap((scale) => ROOTS.map((root) => ({ scale, root })));

/**
 * Where to go from a key.
 *
 * @returns {{same: object[], near: object[]}} same: other scales made of exactly these notes, with another home.
 *   near: the same scale on another home, where only one note changes.
 */
export function neighbours(scale, root) {
  const here = classesOf(scale, root);
  const shared = (there) => [...there].filter((each) => here.has(each)).length;
  const isHere = (key) => pitchClass(key.root) === pitchClass(root);
  const same = KEYS.filter((key) => {
    const there = classesOf(key.scale, key.root);
    return !isHere(key) && there.size === here.size && shared(there) === here.size;
  });
  const near = ROOTS.map((each) => ({ scale, root: each })).filter(
    (key) => !isHere(key) && shared(classesOf(scale, key.root)) === here.size - 1,
  );
  return { same, near };
}

/**
 * A key that holds everything played lately, when the chosen one does not. The same kind of scale comes first, on the
 * home that changes the fewest notes, then any other seven-note scale on the same home, then on another.
 * Null when the notes fit already, are too few to tell, or fit nothing.
 */
export function keyThatFits(played, scale, root) {
  const classes = new Set(played.map(pitchClass));
  const here = classesOf(scale, root);
  if (classes.size < 4 || holdsAll(here, classes)) return null;
  const inCommon = (key) => [...classesOf(key.scale, key.root)].filter((each) => here.has(each)).length;
  const sameKind = ROOTS.map((each) => ({ scale, root: each })).sort((a, b) => inCommon(b) - inCommon(a));
  const others = KEYS.filter((key) => key.scale.steps.length === 7);
  const isHome = (key) => pitchClass(key.root) === pitchClass(root);
  const inOrder = [...sameKind, ...others.filter(isHome), ...others];
  return inOrder.find((key) => holdsAll(classesOf(key.scale, key.root), classes)) || null;
}
