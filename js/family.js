/**
 * Which toys there are, and who is being played with. All of it is optional, is kept in this browser only, and
 * may be changed or forgotten under Help. It suggests and never locks. The name is only ever written on the
 * screen: some phones send text away to turn it into speech, so it must never be passed to say().
 */
import { state, save } from "./state.js";
import { esc } from "./escape.js";
import { INSTRUMENTS } from "./data/instruments.js";

const LONGEST_NAME = 20;
const BORN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** The child, or null. A list is kept so that a sibling can be added one day. */
export const child = () => state.children?.[0] || null;
/** The name, safe to put in HTML, or "" when there is none. */
export const childName = () => esc(child()?.name || "");
/** Puts the name in place of "your child". The text is HTML. */
export const personal = (html) => (childName() ? html.replace(/\byour child\b/gi, () => childName()) : html);

/** Age in whole months, or null when it is not known. */
export function ageInMonths(today = new Date()) {
  const born = child()?.born;
  if (!born) return null;
  const [year, month] = born.split("-").map(Number);
  return Math.max(0, (today.getFullYear() - year) * 12 + today.getMonth() + 1 - month);
}
/** From about two, a child can take a turn at leading. */
export const canLead = () => ageInMonths() >= 24;
/** From about four, the lessons suit the child as well as the grown-up. */
export const canStudy = () => ageInMonths() >= 48;

export function setChild({ name = "", born = "" }) {
  const kept = {
    name: name.trim().replace(/\s+/g, " ").slice(0, LONGEST_NAME),
    born: BORN.test(born) ? born : "",
  };
  state.children = kept.name || kept.born ? [kept, ...(state.children || []).slice(1)] : [];
  save();
}

/** The toys at home. Until somebody says, it could be any of them. */
export const toysAtHome = () => (state.toys?.length ? state.toys : Object.keys(INSTRUMENTS));
export function setToys(ids) {
  state.toys = ids.filter((id) => INSTRUMENTS[id]);
  save();
}
/** Whether an idea can be done with what is at home. */
export const canTry = (idea) => idea.with.every((toy) => toysAtHome().includes(toy));

/* ---- whose stars ---- */

/** "me" is the grown-up. The child has stars of their own from the day somebody starts them. */
export const learner = () => state.learner || "me";
export const hasOwnStars = () => learner() === "child" || Boolean(state.waiting?.child);

export function learnAs(who) {
  if (who === learner()) return;
  const { prog, cards, lastAct } = state;
  const { [who]: next = {}, ...others } = state.waiting || {};
  state.waiting = { ...others, [learner()]: { prog, cards, lastAct } };
  Object.assign(state, {
    prog: next.prog || {},
    cards: next.cards || {},
    lastAct: next.lastAct,
    learner: who,
  });
  save();
}

/** Forgets the child and their stars. Returns a function that puts everything back. */
export function forgetChild() {
  const { children, waiting, learner: who, prog, cards, lastAct } = structuredClone(state);
  learnAs("me");
  state.children = [];
  delete state.waiting;
  save();
  return () => {
    Object.assign(state, { children, waiting, learner: who, prog, cards, lastAct });
    save();
  };
}
