/** Which key or bar a heard pitch belongs to, on the toy being played. Pitches are MIDI numbers with a fraction. */

const HALFWAY = 0.42; // further than this from a note is too close to the next one
const BAR_REACH = 0.7; // how far a bar may stray from the pitch it was taught with

/** The nearest note of ordinary tuning, or null if the pitch falls between two. `tuning` is how sharp the toy is. */
export function nearestNote(pitch, tuning = 0) {
  const tuned = pitch - tuning;
  const midi = Math.round(tuned);
  return Math.abs(tuned - midi) > HALFWAY ? null : midi;
}

/**
 * The key whose taught pitch is nearest, or null if none is near.
 * Small metal bars are often far out of tune, so the app goes by how each one really sounds.
 */
export function nearestBar(pitch, taught, keys) {
  let best = 0;
  taught.forEach((bar, i) => {
    if (Math.abs(bar - pitch) < Math.abs(taught[best] - pitch)) best = i;
  });
  return Math.abs(taught[best] - pitch) > BAR_REACH ? null : keys[best];
}

/** Moves a heard note by octaves until it is on the toy. */
export function ontoToy(midi, { keys }) {
  while (midi < keys[0]) midi += 12;
  while (midi > keys[keys.length - 1]) midi -= 12;
  return midi;
}
