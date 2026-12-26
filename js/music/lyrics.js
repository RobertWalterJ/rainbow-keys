/** Puts the words of a song on its notes. The way words are written is explained in js/data/lyrics.js. */

/** Splits written words into one entry per note: { text, ends } for a syllable, or null where one is held. */
export function syllables(words) {
  return words
    .trim()
    .split(/\s+/)
    .flatMap((word) => {
      const parts = word.split("-");
      const last = parts.findLastIndex((part) => part !== "_");
      return parts.map((text, i) => (text === "_" ? null : { text, ends: i === last }));
    });
}

/** Copies the notes, giving each note that starts a syllable a `w`. Rests have no words. */
export function addWords(notes, words) {
  const left = syllables(words);
  return notes.map((note) => {
    if (note.m === null) return note;
    const syllable = left.shift();
    return syllable ? { ...note, w: syllable } : note;
  });
}

/**
 * The line to sing at a note: every syllable of that phrase, and which of them is sung now (-1 before the first).
 */
export function lineAt(notes, current) {
  const at = Math.min(current, notes.length - 1);
  let start = at;
  while (start > 0 && !notes[start].p) start--;
  let end = at + 1;
  while (end < notes.length && !notes[end].p) end++;
  const line = notes.slice(start, end);
  const sung = line.slice(0, at - start + 1).filter((note) => note.w).length - 1;
  return { start, words: line.filter((note) => note.w).map((note) => note.w), now: sung };
}
