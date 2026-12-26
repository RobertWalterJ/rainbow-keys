/** Everything the app remembers, kept in this browser under one key. */
const KEY = "rainbowkeys:v1";
export const state = { prog: {}, cards: {}, mine: [], tempo: {}, tune: 0, paste: "", last: "" };
try {
  Object.assign(state, JSON.parse(localStorage.getItem(KEY) || "{}"));
} catch {
  /* start fresh */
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
