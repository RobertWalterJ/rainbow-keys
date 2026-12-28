/**
 * Decides when a bar has been struck or a metal key plucked, and which one.
 *
 * Such toys ring on, so several notes sound at once, and short metal bars have overtones that do not fit the
 * note and can be louder than it. So instead of looking for one repeating wave, this looks at the part of the
 * spectrum where the toy has its notes, and reports the pitch that has just become louder.
 */
import { FFT } from "../../vendor/fft/fft.js";

const SIZE = 4096; // samples in one look: the more, the finer the pitch
const BEFORE = 4; // a strike is judged against the look this many frames earlier
const SETTLE = 3; // frames to wait after the first sign, until the look holds only the new sound
const REST = 5; // frames after a report in which nothing new is expected
const RISE = 1.7; // how much louder than before a pitch must be to count as struck
const STANDS_OUT = 5; // how far a note rises above the rest of the spectrum. Knocks and voices spread out more

const pitchOf = (hz) => 69 + 12 * Math.log2(hz / 440);
const hzOf = (pitch) => 440 * 2 ** ((pitch - 69) / 12);

/**
 * Has the same shape as noteTracker: give it frames of sound, and it calls onNote(midi, exact pitch) once a strike.
 *
 * @param {number} sampleRate
 * @param {Function} onNote
 * @param {object} options nearest(pitch): the midi number for a pitch, or null. range(): the lowest and highest
 *   pitch that the toy can sound. softest(): how loud the quietest strike is, from 0 to 1
 */
export function strikeTracker(sampleRate, onNote, { nearest, range, softest }) {
  const fft = new FFT(SIZE);
  const spectrum = fft.createComplexArray();
  const hann = Float32Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE));
  let looks = []; // the latest loudnesses, one array for each frame
  let struck = null; // { before, frames } while a strike settles
  let resting = 0;

  /** The loudness of each step of the spectrum between the lowest and the highest note. */
  const lookAt = (samples, first, last) => {
    const wave = Array.from(hann, (weight, i) => weight * samples[i]);
    fft.realTransform(spectrum, wave);
    return Float32Array.from(
      { length: last - first + 1 },
      (_, i) => (4 * Math.hypot(spectrum[2 * (first + i)], spectrum[2 * (first + i) + 1])) / SIZE,
    );
  };

  /** The peak that grew the most, or null if none grew enough or none stands out. */
  const newest = (now, before) => {
    let best = null;
    for (let i = 1; i < now.length - 1; i++) {
      if (now[i] < now[i - 1] || now[i] < now[i + 1]) continue;
      const growth = now[i] - before[i];
      if (now[i] < softest() || now[i] < before[i] * RISE) continue;
      if (!best || growth > best.growth) best = { i, growth };
    }
    const middle = [...now].sort((a, b) => a - b)[now.length >> 1];
    return best && now[best.i] > middle * STANDS_OUT ? best.i : null;
  };

  /** The exact pitch of a peak, from the curve through it and its neighbours. */
  const exactPitch = (now, i, first) => {
    const [a, b, c] = [now[i - 1], now[i], now[i + 1]].map((loudness) => Math.log(loudness + 1e-9));
    const shift = a - 2 * b + c ? (a - c) / (2 * (a - 2 * b + c)) : 0;
    return pitchOf(((first + i + shift) * sampleRate) / SIZE);
  };

  return {
    /** Call on every frame while the app itself is making sound. What still rings afterwards is not news. */
    pause() {
      looks = [];
      struck = null;
      resting = 0;
    },
    hear(samples) {
      const [low, high] = range();
      const first = Math.floor((hzOf(low) * SIZE) / sampleRate);
      const last = Math.ceil((hzOf(high) * SIZE) / sampleRate);
      const now = lookAt(samples, first, last);
      if (looks[0]?.length !== now.length) looks = []; // another toy
      looks.push(now);
      if (looks.length <= BEFORE) return;
      const before = looks.shift();
      if (resting > 0) {
        resting--;
        return;
      }

      if (!struck) {
        if (newest(now, before) !== null) struck = { before, frames: 0 };
        return;
      }
      if (++struck.frames < SETTLE) return;
      const peak = newest(now, struck.before);
      struck = null;
      if (peak === null) return;
      resting = REST;
      const pitch = exactPitch(now, peak, first);
      const midi = nearest(pitch);
      if (midi !== null) onNote(midi, pitch);
    },
  };
}
