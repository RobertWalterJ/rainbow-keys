/** Stars earned, what comes next, and when each note is due for review. */
import { state as S, save } from "./state.js";
import { STAGES } from "./data/stages.js";
import { songBy } from "./library.js";

export const actId = (st, i) => st.id + "-" + i;
export const got = (id) => S.prog[id] || 0;
export const award = (id, k) => {
  if (id) {
    S.prog[id] = Math.max(got(id), k);
    save();
  }
};
export const nextAct = () => {
  for (const st of STAGES)
    for (let i = 0; i < st.acts.length; i++) if (got(actId(st, i)) < 2) return { st, i };
  return null;
};
export const actName = (a) => (a[0] === "song" ? songBy(a[1]).title : a[1]);
const DAY = 864e5,
  WAIT = [0, 1, 2, 4, 8, 16];
export const due = () =>
  Object.entries(S.cards)
    .filter(([, c]) => c.at <= Date.now())
    .map(([k]) => k);
export function mark(m, show, ok) {
  const k = m + ":" + show,
    c = (S.cards[k] ||= { b: 0, at: 0 });
  if (ok && c.at > Date.now()) return;
  c.b = ok ? Math.min(5, c.b + 1) : 0;
  c.at = Date.now() + WAIT[c.b] * DAY;
}
