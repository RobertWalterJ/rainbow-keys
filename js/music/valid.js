/** Refuses music that would freeze the app: a file can claim a note that lasts for a year. */

const LONGEST_NOTE = 64; // quarter notes
const MOST_NOTES = 5000;
const MOST_BARS = 1500;

const isTime = (time) =>
  Array.isArray(time) &&
  Number.isInteger(time[0]) &&
  time[0] >= 1 &&
  time[0] <= 32 &&
  [1, 2, 4, 8, 16, 32].includes(time[1]);
const isNote = (note) =>
  Boolean(note) &&
  note.d > 0 &&
  note.d <= LONGEST_NOTE &&
  (note.m === null || (Number.isInteger(note.m) && note.m >= 0 && note.m <= 127));

/** What is wrong with a song, in words for the user, or "" when it can be played. */
export function problemWith(song) {
  if (!song || !Array.isArray(song.notes) || !song.notes.length) return "No notes were found.";
  if (!isTime(song.time)) return "The time signature in this music does not make sense.";
  if (!song.notes.every(isNote)) return "Some notes in this music have a length that cannot be played.";
  const bars = song.notes.reduce((sum, note) => sum + note.d, 0) / ((4 * song.time[0]) / song.time[1]);
  if (song.notes.length > MOST_NOTES || bars > MOST_BARS) return "This piece is too long for the app.";
  return "";
}

export const isPlayable = (song) => !problemWith(song);

/** Keeps the parts that can be played, or throws with the reason. */
export function playableParts(parts) {
  const good = parts.filter(isPlayable);
  if (!good.length) throw Error(problemWith(parts[0]));
  return good.map((part) => ({ ...part, bpm: part.bpm >= 20 && part.bpm <= 400 ? part.bpm : 0 }));
}
