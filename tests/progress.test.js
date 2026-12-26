import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { actAfter, actId, award, nextAct } from "../js/progress.js";
import { state } from "../js/state.js";
import { useInstrument } from "../js/music/pitch.js";
import { STAGES } from "../js/data/stages.js";

const idOf = (next) => next && actId(next.st, next.i);

beforeEach(() => {
  state.prog = {};
  state.lastAct = undefined;
  useInstrument("piano");
});

test("the path starts at the first activity", () => {
  assert.equal(idOf(nextAct()), "s1-0");
});

test("one star is enough to move on, and nothing is repeated", () => {
  award("s1-0", 1);
  assert.equal(idOf(actAfter("s1-0")), "s1-1");
  assert.equal(idOf(nextAct()), "s1-1");
});

test("starting further along carries on from there, not from what was skipped", () => {
  award("s3-2", 2);
  assert.equal(idOf(actAfter("s3-2")), "s4-0");
  assert.equal(idOf(nextAct()), "s4-0");
});

test("Next follows the path from first to last, on every toy", () => {
  for (const toy of ["piano", "xylophone", "kalimba"]) {
    useInstrument(toy);
    state.prog = {};
    state.lastAct = undefined;
    const seen = [];
    for (let next = nextAct(); next; next = actAfter(idOf(next))) seen.push(idOf(next));
    const inOrder = STAGES.flatMap((stage) => stage.acts.map((_, i) => actId(stage, i)));
    assert.deepEqual(
      seen,
      inOrder.filter((id) => seen.includes(id)),
    );
    assert.ok(seen.length > 10);
  }
});

test("after the last activity, those that were skipped are offered", () => {
  const last = STAGES.at(-1);
  award(actId(last, last.acts.length - 1), 3);
  assert.equal(actAfter(state.lastAct), null);
  assert.equal(idOf(nextAct()), "s1-0");
});
