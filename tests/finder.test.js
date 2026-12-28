import { test } from "node:test";
import assert from "node:assert/strict";
import { FILTERS, findSongs } from "../js/finder.js";
import { SONGS } from "../js/data/songs.js";

const first = (typed) => findSongs(SONGS, typed)[0]?.id;
const keep = (id, state = { mine: [] }) =>
  SONGS.filter((song) => FILTERS.find((filter) => filter.id === id).test(song, state)).map((song) => song.id);

test("a song is found by part of its name, with or without accents", () => {
  assert.equal(first("shark"), "shark");
  assert.equal(first("frere"), "jacques");
  assert.equal(first("Frere Jaque"), "jacques");
  assert.equal(first("brother john"), "jacques");
});

test("typing mistakes are forgiven", () => {
  assert.equal(first("twinkel"), "twinkle");
  assert.equal(first("babby shark"), "shark");
});

test("a song is found by its words", () => {
  assert.equal(first("fleece was white"), "mary");
  assert.equal(first("yankee submarine"), undefined);
});

test("the filters keep the right songs", () => {
  assert.equal(keep("all").length, SONGS.length);
  assert.ok(keep("carols").includes("silent") && !keep("carols").includes("shark"));
  assert.ok(keep("easy").includes("shark") && !keep("easy").includes("elise"));
  assert.deepEqual(keep("loved", { mine: [], loved: { rain: true, shark: false } }), ["rain"]);
  assert.deepEqual(keep("mine"), []);
});
