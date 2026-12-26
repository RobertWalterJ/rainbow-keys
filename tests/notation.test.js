import test from "node:test";
import assert from "node:assert/strict";
import { staffSVG } from "../js/draw/notation.js";
import { SONGS } from "../js/data/songs.js";
import { STAGES } from "../js/data/stages.js";

const draw = (keys, clef) =>
  staffSVG(
    { time: [4, 4] },
    keys.map((m) => ({ m, d: 1 })),
    0,
    { width: 600, clef, letters: true },
  );
/** Height of each note head above the bottom line of its staff, in staff steps. */
const steps = (svg) => {
  const lines = [...svg.matchAll(/<path d="M(?:2|10) ([\d.]+)H/g)].map((match) => +match[1]);
  const bottoms = lines.filter((_, i) => i % 5 === 4);
  return [...svg.matchAll(/<ellipse transform="translate\([\d.]+ ([\d.]+)\)/g)].map((match) => {
    const y = +match[1];
    const nearest = bottoms.reduce((a, b) => (Math.abs(b - 20 - y) < Math.abs(a - 20 - y) ? b : a));
    return [bottoms.indexOf(nearest), Math.round((nearest - y) / 5)];
  });
};

test("treble clef: the lowest key is middle C, one short line below the staff", () => {
  assert.deepEqual(steps(draw([60, 64], "treble")), [
    [0, -2],
    [0, 0],
  ]);
});

test("bass clef: the middle red key is middle C, one short line above the staff", () => {
  assert.deepEqual(steps(draw([72, 65], "bass")), [
    [0, 10],
    [0, 6],
  ]);
});

test("grand staff: keys below middle C go on the lower staff", () => {
  assert.deepEqual(steps(draw([72, 71, 76], "grand")), [
    [0, -2],
    [1, 9],
    [0, 0],
  ]);
});

test("every song in the learning path can be drawn as its stage asks", () => {
  for (const stage of STAGES) {
    for (const [kind, id, view, , , clef] of stage.acts) {
      if (kind !== "song" || view !== "staff") continue;
      const song = SONGS.find((item) => item.id === id);
      assert.ok(song, id);
      const svg = staffSVG(song, song.notes, -(song.pick || 0), {
        width: 380,
        clef,
        letters: true,
        meter: true,
      });
      assert.ok(!/NaN|undefined|Infinity/.test(svg), id);
    }
  }
});
