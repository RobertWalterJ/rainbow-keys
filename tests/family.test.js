import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as family from "../js/family.js";
import { state } from "../js/state.js";
import { SOUNDS, TOGETHER } from "../js/data/weeks.js";

beforeEach(() =>
  Object.assign(state, {
    children: [],
    toys: [],
    waiting: undefined,
    learner: undefined,
    prog: {},
    cards: {},
  }),
);

test("the name takes the place of your child, and cannot carry markup", () => {
  assert.equal(family.personal("Copy your child"), "Copy your child");
  family.setChild({ name: "  Sam   " });
  assert.equal(family.personal("Your child's turn, with your child"), "Sam's turn, with Sam");
  family.setChild({ name: "<b>$&" });
  assert.equal(family.personal("Your child"), "&#60;b&#62;$&#38;");
});

test("age is counted in months, and is unknown until it is given", () => {
  assert.equal(family.ageInMonths(), null);
  assert.ok(!family.canLead() && !family.canStudy());
  family.setChild({ born: "2024-11" });
  assert.equal(family.ageInMonths(new Date(2026, 0, 31)), 14);
  assert.equal(family.ageInMonths(new Date(2024, 9, 1)), 0);
  family.setChild({ born: "2024-13" });
  assert.equal(family.child(), null);
});

test("ideas use only the toys at home, and there is always something to do", () => {
  assert.ok(Object.values(SOUNDS).every(family.canTry));
  for (const toy of ["piano", "xylophone", "kalimba"]) {
    family.setToys([toy, "tuba"]);
    const possible = Object.values(SOUNDS).filter(family.canTry);
    assert.ok(possible.length >= 5, toy);
    assert.ok(possible.every((idea) => idea.with.every((each) => each === toy)));
  }
  assert.ok(Object.values(TOGETHER).every((idea) => idea.further));
});

test("the child's stars are kept apart from the grown-up's, and forgetting can be undone", () => {
  family.setChild({ name: "Sam" });
  state.prog = { "s1-0": 3 };
  family.learnAs("child");
  assert.deepEqual(state.prog, {});
  state.prog["s1-1"] = 1;
  const undo = family.forgetChild();
  assert.deepEqual([state.prog, family.child(), family.hasOwnStars()], [{ "s1-0": 3 }, null, false]);
  assert.ok(!JSON.stringify(state).includes("Sam"));
  undo();
  assert.deepEqual([state.prog, family.childName()], [{ "s1-1": 1 }, "Sam"]);
  family.learnAs("me");
  assert.deepEqual(state.prog, { "s1-0": 3 });
});

test("the code that speaks aloud cannot reach the name", () => {
  assert.doesNotMatch(
    readFileSync(new URL("../js/cues.js", import.meta.url), "utf8"),
    /family|childName|state\.children/,
  );
});
