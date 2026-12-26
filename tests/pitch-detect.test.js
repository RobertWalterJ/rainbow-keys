import { test } from "node:test";
import assert from "node:assert/strict";
import { detectPitch } from "../js/audio/pitch-detect.js";

/** A tone with a few harmonics, as a toy piano might make. */
function tone(frequency, rate) {
  return Float32Array.from({ length: 2048 }, (_, i) => {
    const phase = (2 * Math.PI * frequency * i) / rate;
    return 0.5 * Math.sin(phase) + 0.2 * Math.sin(2 * phase) + 0.1 * Math.sin(3 * phase);
  });
}

for (const rate of [44100, 48000]) {
  test(`finds MIDI 48 to 96 within 20 cents at ${rate} Hz`, () => {
    for (let midi = 48; midi <= 96; midi++) {
      const frequency = 440 * 2 ** ((midi - 69) / 12);
      const found = detectPitch(tone(frequency, rate), rate);
      const cents = 1200 * Math.log2(found / frequency);
      assert.ok(Math.abs(cents) < 20, `MIDI ${midi}: got ${found} Hz, ${cents.toFixed(1)} cents out`);
    }
  });
}

test("returns 0 for silence", () => {
  assert.equal(detectPitch(new Float32Array(2048), 48000), 0);
});
