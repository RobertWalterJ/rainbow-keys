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
    S.lastAct = id;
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

/** Every activity of the path that suits this toy, in order. */
const path = () =>
  stagesForToy().flatMap((st) =>
    st.acts.map((act, i) => ({ st, i, act })).filter(({ act }) => canDo(st, act)),
  );

/** The activity that follows this one on the path, whatever its stars. Null after the last one. */
export function actAfter(id) {
  const all = path();
  const at = all.findIndex(({ st, i }) => actId(st, i) === id);
  return (at >= 0 && all[at + 1]) || null;
}

/**
 * Where to carry on: the first new activity after the one finished last. When there is none,
 * the first new one that was skipped. Null when everything has been done.
 */
export function nextAct() {
  const all = path();
  const isNew = ({ st, i }) => !got(actId(st, i));
  const last = all.findIndex(({ st, i }) => actId(st, i) === S.lastAct);
  return all.slice(last + 1).find(isNew) || all.find(isNew) || null;
}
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
