import { test } from "node:test";
import assert from "node:assert/strict";
import { WEEKS, TOGETHER, SOUNDS } from "../js/data/weeks.js";
import { SONGS } from "../js/data/songs.js";
import { INSTRUMENTS } from "../js/data/instruments.js";
import { fitExactly } from "../js/music/fit.js";

test("every song of the week fits every toy", () => {
  for (const { song: id } of WEEKS) {
    const song = SONGS.find((each) => each.id === id);
    assert.ok(song, id);
    for (const toy of Object.values(INSTRUMENTS)) {
      if (toy.id !== "piano") assert.ok(fitExactly(song, toy.keys), `${id} on the ${toy.name}`);
    }
  }
});

test("every idea is used, and is short enough to read at a glance", () => {
  assert.deepEqual(new Set(WEEKS.map((week) => week.together)), new Set(Object.keys(TOGETHER)));
  assert.deepEqual(new Set(WEEKS.map((week) => week.sound)), new Set(Object.keys(SOUNDS)));
  for (const idea of [...Object.values(TOGETHER), ...Object.values(SOUNDS)]) {
    const words = (text) => text.split(/\s+/).length;
    assert.ok(words(idea.do) <= 32, `${idea.name}: too much to do`);
    assert.ok(words(idea.say) <= 8, `${idea.name}: too much to say`);
    assert.ok(words(idea.why) <= 42, `${idea.name}: too long to read`);
    assert.match(idea.why, /<b>.+<\/b>/, `${idea.name}: give the idea its proper name`);
  }
});
