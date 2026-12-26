/** Judges when notes are played, and how long they are held. Free of page code, so that the tests can load it. */

// How far from its moment a note may be played and still count, in seconds. Small hands are late more than early.
export const EARLY = 0.28;
export const LATE = 0.38;
const PERFECT = 0.13;

/**
 * Finds the note that somebody meant to play.
 *
 * @param {object[]} notes each with t (quarter notes), m (null for a rest) and result (once it is judged)
 * @param {number} position where the song is, in quarter notes
 * @param {number} speed quarter notes per second
 * @param {(midi: number) => boolean} matches whether the key that was pressed is right for a note
 * @returns {{note: object, result: "perfect" | "good"} | null}
 */
export function catchNote(notes, position, speed, matches) {
  let best = null;
  let bestOffset = Infinity;
  for (const note of notes) {
    if (note.m === null || note.result || !matches(note.m)) continue;
    const offset = (position - note.t) / speed;
    if (offset < -EARLY || offset > LATE) continue;
    if (Math.abs(offset) < Math.abs(bestOffset)) {
      best = note;
      bestOffset = offset;
    }
  }
  return best && { note: best, result: Math.abs(bestOffset) <= PERFECT ? "perfect" : "good" };
}

/** Whether a note can no longer be caught. */
export const isMissed = (note, position, speed) =>
  note.m !== null && !note.result && (position - note.t) / speed > LATE;

/**
 * How long a note was given, going by when the next one began. Struck toys ring by themselves, so the moment
 * a key is let go says little; what makes a long note long is that the next note waits for it.
 *
 * @returns {"short" | "right" | "long"}
 */
export function judgeLength(played, written) {
  const ratio = played / written;
  if (ratio < 0.65) return "short";
  return ratio > 1.7 ? "long" : "right";
}

/** One to three stars for a share between 0 and 1. */
export const starsFor = (share) => (share >= 0.85 ? 3 : share >= 0.6 ? 2 : 1);

/**
 * Sets somebody's taps against a rhythm. Any steady speed near the one they heard is fine, so the taps are
 * stretched to the length of the rhythm first.
 *
 * @param {number[]} taps when each tap came, in milliseconds, one for every note
 * @param {number[]} lengths of the notes, in beats
 * @param {number} beatMs how long a beat lasted when the rhythm was played
 * @returns {{matched: boolean, starts: number[], played: number[], worst: number}} where each note starts and where
 *   each tap came, in beats, and the index of the tap that was furthest off
 */
export function compareRhythm(taps, lengths, beatMs) {
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((sum, each) => sum + each, 0));
  const msPerBeat = (taps.at(-1) - taps[0]) / starts.at(-1);
  const played = taps.map((time) => (time - taps[0]) / msPerBeat);
  // The last note has no tap after it, so its length cannot be judged.
  const steady = lengths.slice(0, -1).every((length, i) => {
    const gap = played[i + 1] - played[i];
    return Math.abs(gap - length) < 0.38 * Math.max(0.7, length);
  });
  const speed = msPerBeat / beatMs;
  const off = played.map((each, i) => Math.abs(each - starts[i]));
  return {
    matched: steady && speed > 0.5 && speed < 1.9,
    starts,
    played,
    worst: off.indexOf(Math.max(...off)),
  };
}

/**
 * The part of a run of taps worth hearing again: the bar of the last tap and the bar or so before it.
 *
 * @param {number[]} steps the click that each tap belongs to, counted from the start, in order
 * @param {number} length clicks in a bar
 * @returns {{from: number, to: number}} the first and last click to play
 */
export function lastStretch(steps, length) {
  const barOf = (step) => Math.floor(step / length) * length;
  const to = steps.at(-1);
  return { from: Math.max(barOf(steps[0]), barOf(to) - Math.ceil(4 / length) * length), to };
}
