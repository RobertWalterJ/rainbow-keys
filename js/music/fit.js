/** Moves a tune onto the keys of a toy. */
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

/**
 * Moves a tune, without changing its shape, so that every note is one of `keys`.
 * It stays where it is if it can, then tries whole octaves, then the nearest other key.
 *
 * @returns {object|null} a copy of the song, or null if it cannot be played on those keys
 */
export function fitExactly(song, keys) {
  const pitches = [...new Set(song.notes.filter((note) => note.m !== null).map((note) => note.m))];
  const playable = [];
  for (let shift = -36; shift <= 36; shift++) {
    if (pitches.every((pitch) => keys.includes(pitch + shift))) playable.push(shift);
  }
  if (!playable.length) return null;
  const price = (shift) => Math.abs(shift) + (shift % 12 ? 100 : 0);
  const shift = playable.reduce((best, next) => (price(next) < price(best) ? next : best));
  if (!shift) return song;
  return {
    ...song,
    flats: false,
    notes: song.notes.map((note) => (note.m === null ? note : { ...note, m: note.m + shift })),
  };
}
