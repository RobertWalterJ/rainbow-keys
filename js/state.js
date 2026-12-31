/** Everything the app remembers, kept in this browser under one key. */
import { isPlayable } from "./music/valid.js";

const KEY = "rainbowkeys:v1";
const empty = () => ({ prog: {}, cards: {}, mine: [], tempo: {}, tune: 0, paste: "", last: "" });
export const state = empty();

/** Takes over what was saved. A song that could freeze the app is left out. */
function take(saved) {
  Object.assign(state, empty(), JSON.parse(saved || "{}"));
  for (const box of ["prog", "cards", "tempo"]) {
    if (typeof state[box] !== "object" || !state[box]) state[box] = {};
  }
  const isBox = (value) => typeof value === "object" && value !== null;
  state.children = (Array.isArray(state.children) ? state.children : []).filter(
    (each) => isBox(each) && typeof each.name === "string" && typeof each.born === "string",
  );
  state.toys = Array.isArray(state.toys) ? state.toys : [];
  if (!isBox(state.waiting)) delete state.waiting;
  state.mine = Array.isArray(state.mine) ? state.mine.filter(isPlayable) : [];
}

try {
  const saved = localStorage.getItem(KEY);
  try {
    take(saved);
  } catch {
    localStorage.setItem(KEY + ":unreadable", saved); // starting fresh, but nothing is thrown away
  }
} catch {
  /* this browser does not allow storage */
}

let onFail = () => {};
export const onSaveFail = (fn) => {
  onFail = fn;
};
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    onFail();
  }
}

/** Keeps two open windows alike, so that one does not write over the other. */
export function followOtherWindows(changed) {
  addEventListener("storage", (event) => {
    if (event.key !== KEY || !event.newValue) return;
    take(event.newValue);
    changed();
  });
}
