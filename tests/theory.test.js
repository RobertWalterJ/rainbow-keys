import { test } from "node:test";
import assert from "node:assert/strict";
import { SCALES, METERS, PATTERNS, scaleNotes, scaleRun, prefersFlats } from "../js/music/theory.js";
import { SONGS } from "../js/data/songs.js";
import { STAGES } from "../js/data/stages.js";
import { LOW, HIGH } from "../js/music/pitch.js";

const scale = (id) => SCALES.find((s) => s.id === id);

test("every scale spans one octave and fits the piano", () => {
  assert.equal(new Set(SCALES.map((s) => s.id)).size, SCALES.length);
  for (const s of SCALES) {
    const notes = scaleNotes(s);
    assert.equal(notes.at(-1) - notes[0], 12, s.id);
    assert.ok(notes[0] >= LOW && notes.at(-1) <= HIGH, s.id);
    assert.equal(scaleRun(s).at(-1), s.root, `${s.id} comes home`);
    assert.equal(
      notes.some((n) => n % 1),
      Boolean(s.quarter),
      s.id,
    );
    for (const id of s.songs || [])
      assert.ok(
        SONGS.some((song) => song.id === id),
        id,
      );
  }
});

test("the seven modes are the white keys from C, D, E, F, G, A and B", () => {
  const white = [0, 2, 4, 5, 7, 9, 11];
  for (const id of ["major", "dorian", "phrygian", "lydian", "mixolydian", "minor", "locrian"]) {
    for (const note of scaleNotes(scale(id))) assert.ok(white.includes(note % 12), `${id}: ${note}`);
  }
});

test("spelling", () => {
  assert.equal(prefersFlats(scale("major"), 65), true, "F major has B flat");
  assert.equal(prefersFlats(scale("major"), 67), false, "G major has F sharp");
});

test("songs named as examples of a scale use only its notes", () => {
  for (const [id, song] of [
    ["dorian", "scarborough"],
    ["in-scale", "sakura"],
    ["major", "twinkle"],
  ]) {
    const allowed = new Set(scaleNotes(scale(id)).map((n) => n % 12));
    for (const n of SONGS.find((s) => s.id === song).notes)
      if (n.m) assert.ok(allowed.has(n.m % 12), `${song}: ${n.m}`);
  }
});

test("meters and patterns are complete bars", () => {
  for (const m of METERS) {
    assert.equal(m.accents.length * m.unit, (4 * m.time[0]) / m.time[1]);
    assert.equal(m.count.length, m.accents.length);
  }
  for (const p of PATTERNS) assert.equal(p.hits.length % p.group, 0, p.name);
});

test("stages point at real scales, meters and patterns", () => {
  for (const { acts } of STAGES) {
    for (const [kind, , a, b] of acts) {
      if (kind === "scale") assert.ok(scale(a), a);
      if (kind === "beat") assert.ok(METERS.some((m) => m.time[0] === a && m.time[1] === b));
      if (kind === "pattern")
        assert.ok(
          PATTERNS.some((p) => p.name === a),
          a,
        );
    }
  }
});
