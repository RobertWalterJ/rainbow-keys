/** Moves a tune onto the 25 keys of the piano. */
import { LOW, HIGH, isBlack } from "./pitch.js";

/** Scores a transposition; lower is better. */
function shiftCost(pitches, shift) {
  // Changing key (not a whole octave) has a small price of its own.
  let cost = shift % 12 ? 0.02 * pitches.length + 0.5 : 0;
  let outside = 0;
  let black = 0;
  for (const pitch of pitches) {
    const moved = pitch + shift;
    if (moved < LOW || moved > HIGH) {
      cost += 8;
      outside++;
    }
    if (isBlack(moved)) {
      cost += 1;
      black++;
    }
    cost += Math.max(0, moved - 72) * 0.012; // prefer the lower octave
  }
  return { cost, shift, outside, black };
}

/** Moves a note by octaves until it is on the keyboard. */
function foldIntoRange(midi) {
  while (midi < LOW) midi += 12;
  while (midi > HIGH) midi -= 12;
  return midi;
}

/**
 * Finds the best spot on the keyboard: in range first, then few black keys, then the lower octave.
 *
 * @returns {object} a copy of the song with moved notes, plus
 *   fit: {shift (semitones), folded (notes moved by an extra octave), black (black keys used)}
 */
export function fitToPiano(song) {
  const pitches = song.notes.filter((note) => note.m !== null).map((note) => note.m);
  let best = null;
  for (let shift = -60; shift <= 60; shift++) {
    const candidate = shiftCost(pitches, shift);
    if (!best || candidate.cost < best.cost - 1e-9) best = candidate;
  }
  return {
    ...song,
    notes: song.notes.map((note) => ({
      ...note,
      m: note.m === null ? null : foldIntoRange(note.m + best.shift),
    })),
    fit: { shift: best.shift, folded: best.outside, black: best.black },
  };
}
