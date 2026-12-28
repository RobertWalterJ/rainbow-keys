import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseABC } from "../js/music/abc.js";
import { SONGS, ALSO_CALLED, CAROLS, CLASSICS, NURSERY, ON_TOY } from "../js/data/songs.js";
import { LYRICS } from "../js/data/lyrics.js";
import { syllables, lineAt } from "../js/music/lyrics.js";
import { STAGES } from "../js/data/stages.js";
import { LOW, HIGH } from "../js/music/pitch.js";

const source = readFileSync(new URL("../js/data/songs.js", import.meta.url), "utf8");
// Each entry ends: "time", bpm, `abc`. The bar lines are only in the ABC text, so read it from the file.
const tunes = [...source.matchAll(/"(\d+)\/(\d+)",\s*\d+,\s*`([^`]*)`/g)];

/** Length of a stretch of ABC in quarter notes (a C is added so that rests alone still parse). */
const quarters = (abc) => parseABC(`L:1/4\nK:C\n${abc} C`).notes.reduce((sum, note) => sum + note.d, 0) - 1;

test("every bar of every song adds up", () => {
  assert.equal(tunes.length, SONGS.length);
  tunes.forEach(([, beats, beatType, abc], index) => {
    const { id } = SONGS[index];
    const fullBar = (4 * beats) / beatType;
    // Pieces end at a bar line or a line break. A line break may fall inside a bar.
    const pieces = abc.trim().split(/([|\n])/);
    let filled = 0;
    let first = true;
    for (let i = 0; i < pieces.length; i += 2) {
      filled += pieces[i] ? quarters(pieces[i]) : 0;
      assert.ok(filled < fullBar + 1e-4, `${id}: too many beats in "${pieces[i]}"`);
      const full = fullBar - filled < 1e-4;
      // Only the first bar (a pickup) and the last may be short.
      if (pieces[i + 1] === "|" && filled && !full) {
        assert.ok(first, `${id}: too few beats in "${pieces[i]}"`);
      }
      if (full || pieces[i + 1] === "|") {
        filled = 0;
        first = false;
      }
    }
  });
});

test("all notes are on the 25 keys", () => {
  for (const song of SONGS) {
    for (const note of song.notes) {
      assert.ok(note.m === null || (note.m >= LOW && note.m <= HIGH), `${song.id}: ${note.m}`);
    }
  }
});

test("song ids are unique, and every id used elsewhere exists", () => {
  const ids = new Set(SONGS.map((song) => song.id));
  assert.equal(ids.size, SONGS.length);
  for (const id of Object.keys(ON_TOY)) assert.ok(ids.has(id), `ON_TOY: ${id}`);
  for (const id of [...CAROLS, ...NURSERY, ...CLASSICS]) assert.ok(ids.has(id), `lists: ${id}`);
  for (const id of Object.keys(ALSO_CALLED)) assert.ok(ids.has(id), `ALSO_CALLED: ${id}`);
  for (const id of Object.keys(LYRICS)) assert.ok(ids.has(id), `LYRICS: ${id}`);
  for (const stage of STAGES) {
    for (const [kind, id] of stage.acts) {
      if (kind === "song") assert.ok(ids.has(id), `${stage.id}: ${id}`);
    }
  }
});

test("every line of words has one syllable for each note", () => {
  for (const [id, words] of Object.entries(LYRICS)) {
    const { notes } = SONGS.find((song) => song.id === id);
    const sung = notes.filter((note) => note.m !== null).length;
    assert.equal(syllables(words).length, sung, id);
  }
});

test("held syllables stay lit, and a word knows where it ends", () => {
  assert.deepEqual(syllables("Si-_-lent night"), [
    { text: "Si", ends: false },
    null,
    { text: "lent", ends: true },
    { text: "night", ends: true },
  ]);
  const { notes } = SONGS.find((song) => song.id === "silent");
  assert.equal(lineAt(notes, 0).now, 0);
  assert.equal(lineAt(notes, 1).now, 0); // still "Si"
  assert.equal(lineAt(notes, 2).now, 1);
});
