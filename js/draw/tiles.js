/** The opening of a tune as coloured tiles: higher notes sit higher, and longer notes are wider. */
import { cv, isBlack, nameOf } from "../music/pitch.js";

const MOST_SHOWN = 12;

/** The first notes of the tune, up to the end of a phrase if one ends in time. */
export function opening(notes) {
  const ends = notes.findLastIndex((note, i) => note.p && i >= 5 && i <= MOST_SHOWN);
  return notes.slice(0, ends > 0 ? ends : MOST_SHOWN);
}

export function tilesHTML(notes, flats) {
  const pitches = notes.filter((note) => note.m !== null).map((note) => note.m);
  const lowest = Math.min(...pitches);
  const range = Math.max(...pitches) - lowest || 1;
  const tiles = notes.map(({ m, d }) =>
    m === null
      ? `<i style="flex-grow:${d}"></i>`
      : `<i class="on ${isBlack(m) ? "black" : ""}" style="flex-grow:${d};${cv(m)};--up:${(m - lowest) / range}">${nameOf(m, flats)}</i>`,
  );
  return tiles.join("");
}
