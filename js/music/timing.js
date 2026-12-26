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
