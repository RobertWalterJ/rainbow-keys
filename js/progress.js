/** Stars earned, what comes next, and when each note is due for review. */
import { state as S, save } from "./state.js";
import { STAGES } from "./data/stages.js";
import { songBy, forToy } from "./library.js";
import { instrument } from "./music/pitch.js";

export const actId = (st, i) => st.id + "-" + i;
export const got = (id) => S.prog[id] || 0;
export const award = (id, k) => {
  if (id) {
    S.prog[id] = Math.max(got(id), k);
    save();
  }
};

/** Whether an activity can be done on the toy being played. The path was written for the piano, which has every note. */
export function canDo(st, act) {
  if (instrument.id === "piano") return true;
  const [kind, name, style, , , clef] = act;
  if (kind === "song") return !clef && Boolean(forToy(songBy(name)));
  if (kind === "scale") return style === "major" && act[3] === instrument.keys[0];
  if (kind === "find" || kind === "echo") {
    return !/[bg]staff/.test(String(style)) && st.set.every((midi) => instrument.keys.includes(midi));
  }
  return true;
}
/** Stages worth showing: at least two things to do on this toy. */
export const stagesForToy = () => STAGES.filter((st) => st.acts.filter((act) => canDo(st, act)).length > 1);

export const nextAct = () => {
  for (const st of stagesForToy())
    for (let i = 0; i < st.acts.length; i++)
      if (canDo(st, st.acts[i]) && got(actId(st, i)) < 2) return { st, i };
  return null;
};
export const actName = (a) => (a[0] === "song" ? songBy(a[1]).title : a[1]);
const DAY = 864e5,
  WAIT = [0, 1, 2, 4, 8, 16];
export const due = () =>
  Object.entries(S.cards)
    .filter(([, c]) => c.at <= Date.now())
    .map(([k]) => k)
    .filter(
      (k) => instrument.id === "piano" || (instrument.keys.includes(parseInt(k)) && !/[bg]staff/.test(k)),
    );
export function mark(m, show, ok) {
  const k = m + ":" + show,
    c = (S.cards[k] ||= { b: 0, at: 0 });
  if (ok && c.at > Date.now()) return;
  c.b = ok ? Math.min(5, c.b + 1) : 0;
  c.at = Date.now() + WAIT[c.b] * DAY;
}
