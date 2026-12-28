/** Which key or bar a heard pitch belongs to, on the toy being played. Pitches are MIDI numbers with a fraction. */

const HALFWAY = 0.42; // further than this from a note is too close to the next one
const BAR_REACH = 0.9; // how far a bar may stray from the pitch that is expected of it

/** The nearest note of ordinary tuning, or null if the pitch falls between two. `tuning` is how sharp the toy is. */
export function nearestNote(pitch, tuning = 0) {
  const tuned = pitch - tuning;
  const midi = Math.round(tuned);
  return Math.abs(tuned - midi) > HALFWAY ? null : midi;
}

/**
 * The key whose pitch is nearest, or null if none is near. A toy key may be most of a semitone out of tune and
 * still be known, because no other key is closer.
 *
 * @param {number} pitch
 * @param {number[]} pitches how each key sounds: as it was taught, or as it should be (see expected)
 * @param {number[]} keys
 */
export function nearestBar(pitch, pitches, keys) {
  let best = 0;
  pitches.forEach((bar, i) => {
    if (Math.abs(bar - pitch) < Math.abs(pitches[best] - pitch)) best = i;
  });
  return Math.abs(pitches[best] - pitch) > BAR_REACH ? null : keys[best];
}

/** How each key of a toy sounds when it is in tune. */
export const expected = ({ keys, sounds }) => keys.map((key) => key + sounds);

/** Moves a heard note by octaves until it is on the toy. */
export function ontoToy(midi, { keys }) {
  while (midi < keys[0]) midi += 12;
  while (midi > keys[keys.length - 1]) midi -= 12;
  return midi;
}
