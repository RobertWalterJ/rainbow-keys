/** Built-in songs plus the ones added on this device. */
import { SONGS } from "./data/songs.js";
import { state as S } from "./state.js";
import { instrument } from "./music/pitch.js";
import { fitExactly } from "./music/fit.js";

export const allSongs = () => [...SONGS, ...S.mine];
export const songBy = (id) => allSongs().find((s) => s.id === id);

/** The song moved onto the toy being played, or null if the toy does not have the notes. */
export const forToy = (song) => (instrument.id === "piano" ? song : fitExactly(song, instrument.keys));
