/** Finds songs in the library: by a few letters, typing mistakes included, or by what they are good for. */
import Fuse from "../vendor/fuse/fuse.js";
import { ALSO_CALLED, CAROLS, CLASSICS, NURSERY } from "./data/songs.js";

const hasWords = (song) => song.notes.some((note) => note.w);

/** The words of a song as one line of plain text. */
const wordsOf = (song) => song.notes.map(({ w }) => (w ? w.text + (w.ends ? " " : "") : "")).join("");

/** The buttons above the list. Each keeps the songs for which `test` is true. */
export const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "loved", label: "Favourites", test: (song, state) => Boolean(state.loved?.[song.id]) },
  { id: "easy", label: "Easy", test: (song) => song.lv <= 2 },
  { id: "nursery", label: "Nursery rhymes", test: (song) => NURSERY.includes(song.id) },
  { id: "classics", label: "Famous pieces", test: (song) => CLASSICS.includes(song.id) },
  { id: "sing", label: "Sing along", test: hasWords },
  { id: "carols", label: "Christmas", test: (song) => CAROLS.includes(song.id) },
  { id: "mine", label: "My music", test: (song, state) => state.mine.includes(song) },
];

/**
 * Songs that match what was typed, best match first. The title counts most, then the words, then the credit.
 *
 * @param {object[]} songs
 * @param {string} typed
 * @returns {object[]}
 */
export function findSongs(songs, typed) {
  const entries = songs.map((song) => ({
    song,
    title: song.title,
    words: wordsOf(song),
    more: `${ALSO_CALLED[song.id] || ""} ${song.credit || ""} ${CAROLS.includes(song.id) ? "Christmas carol" : ""}`,
  }));
  const fuse = new Fuse(entries, {
    keys: [
      { name: "title", weight: 4 },
      { name: "words", weight: 1 },
      { name: "more", weight: 1 },
    ],
    threshold: 0.3,
    ignoreLocation: true, // a match anywhere in the words is as good as one at the start
    ignoreDiacritics: true,
    minMatchCharLength: 2,
  });
  return fuse.search(typed).map(({ item }) => item.song);
}
