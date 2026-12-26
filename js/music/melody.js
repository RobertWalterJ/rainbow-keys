/**
 * Helpers for a melody: a single line of notes, used by every reader.
 *
 * A note is {m, d, p}:
 *   m  MIDI note number (60 is middle C), or null for a rest
 *   d  duration in quarter notes
 *   p  true if the note starts a phrase
 * Readers also use `t`, the start time in quarter notes.
 */

/**
 * Turns overlapping events [{m, d, t}] into a single line: the highest note wins,
 * as melody usually sits on top. Gaps become rests.
 *
 * @returns {Array<{m: number|null, d: number}>}
 */
export function skyline(events) {
  const sorted = events.filter((event) => event.d > 0).sort((a, b) => a.t - b.t || b.m - a.m);
  const line = [];
  for (const event of sorted) {
    const previous = line[line.length - 1];
    if (previous && Math.abs(event.t - previous.t) < 0.02) continue; // a lower note of a chord

    if (previous && event.t < previous.t + previous.d - 0.02) {
      if (event.m < previous.m) continue;
      previous.d = event.t - previous.t; // a higher note cuts the earlier one short
    }

    const end = previous ? previous.t + previous.d : 0;
    if (event.t - end > 0.1) {
      line.push({ m: null, t: end, d: event.t - end });
    } else if (previous && event.t > end) {
      previous.d = event.t - previous.t; // too small a gap to write as a rest
    }
    line.push({ ...event });
  }
  return line.map(({ m, d }) => ({ m, d }));
}

/**
 * Marks a new phrase about every four bars, for files that do not say where phrases are.
 * Changes the song's notes and returns the song.
 */
export function markPhrases(song) {
  const phraseLength = 4 * ((4 * song.time[0]) / song.time[1]);
  let time = -(song.pick || 0);
  let nextPhrase = 0;
  song.notes.forEach((note, i) => {
    note.p = i === 0 || time >= nextPhrase - 0.01;
    if (note.p) {
      nextPhrase = (Math.floor(Math.max(0, time) / phraseLength + 0.01) + 1) * phraseLength;
    }
    time += note.d;
  });
  return song;
}
