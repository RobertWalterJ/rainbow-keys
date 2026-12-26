import test from "node:test";
import assert from "node:assert/strict";
import { noteTracker } from "../js/audio/note-tracker.js";

const RATE = 48000;
const FRAME = 2048;
const STEP = Math.round(RATE * 0.028);

/** Plays strikes ({ at, midi } in seconds) that ring and fade, and returns what is reported, and when. */
function hear(strikes, seconds, paused = () => false) {
  const heard = [];
  let now = 0;
  const tracker = noteTracker(RATE, (midi) => heard.push([midi, now]));
  const wave = new Float32Array(Math.ceil(seconds * RATE) + FRAME);
  for (const { at, midi } of strikes) {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    for (let i = Math.round(at * RATE); i < wave.length; i++) {
      const t = i / RATE - at;
      wave[i] += 0.3 * Math.exp(-3 * t) * Math.sin(2 * Math.PI * frequency * t);
    }
  }
  for (let i = 0; i + FRAME < wave.length; i += STEP) {
    now = i / RATE;
    if (paused(now)) tracker.pause();
    else tracker.hear(wave.subarray(i, i + FRAME));
  }
  return heard;
}

test("each strike is reported once, however long it rings", () => {
  const heard = hear(
    [
      { at: 0.1, midi: 60 },
      { at: 1.4, midi: 64 },
    ],
    2.6,
  );
  assert.deepEqual(
    heard.map(([midi]) => midi),
    [60, 64],
  );
});

test("a note still ringing after the app has spoken is not reported again", () => {
  const heard = hear([{ at: 0.1, midi: 60 }], 1.6, (now) => now > 0.3 && now < 0.9);
  assert.deepEqual(
    heard.map(([midi]) => midi),
    [60],
  );
});

test("a fresh strike after the app has spoken is reported", () => {
  const strikes = [
    { at: 0.1, midi: 60 },
    { at: 1.2, midi: 67 },
  ];
  const heard = hear(strikes, 2, (now) => now > 0.3 && now < 0.9);
  assert.deepEqual(
    heard.map(([midi]) => midi),
    [60, 67],
  );
});
