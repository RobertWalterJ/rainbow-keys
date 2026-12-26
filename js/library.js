/** Built-in songs plus the ones added on this device. */
import { SONGS } from "./data/songs.js";
import { state as S } from "./state.js";

export const allSongs = () => [...SONGS, ...S.mine];
export const songBy = (id) => allSongs().find((s) => s.id === id);
