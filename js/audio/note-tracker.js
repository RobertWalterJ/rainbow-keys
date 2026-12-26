/** Decides when a new note has been played, from what the microphone hears. */
import { detectPitch } from "./pitch-detect.js";
import { nearestNote } from "./hearing.js";

const loudness = (samples) => {
  let total = 0;
  for (const sample of samples) total += sample * sample;
  return Math.sqrt(total / samples.length);
};

const STEADY = 0.12; // semitones between one frame and the next

/** A frequency as a MIDI note number with a fraction. */
const exactMidi = (frequency) => 69 + 12 * Math.log2(frequency / 440);

/**
 * Turns a stream of audio frames into note events: each new or re-struck note is reported once,
 * as onNote(midi, exact midi). `nearest` turns an exact pitch into a midi number, or null if it is no note at all.
 *
 * Call pause() on every frame while the app itself is making sound. Afterwards, a note that is already ringing
 * (the app's own tail, or a key still held on the piano) is not news: only a fresh, louder strike is reported.
 */
export function noteTracker(sampleRate, onNote, { nearest = nearestNote, highestHz = () => 2300 } = {}) {
  let before = 0; // the exact pitch one frame ago
  let held = null; // the note already reported and still sounding
  let quietest = 1; // lowest level since the held note was struck
  let quietFrames = 0;
  let resuming = false; // just after a pause: what sounds now is left over

  return {
    pause() {
      held = null;
      resuming = true;
      quietest = 1;
      before = 0;
      quietFrames = 0;
    },
    hear(samples) {
      const level = loudness(samples);
      if (level < 0.008) {
        if (++quietFrames > 2) {
          held = null;
          resuming = false;
          quietest = 1;
        }
        return;
      }
      quietFrames = 0;

      if (held !== null || resuming) {
        quietest = Math.min(quietest, level);
        // A jump in volume means the same key was struck again.
        if (level > quietest * 1.8 && level > 0.015) {
          held = null;
          resuming = false;
          before = 0;
        }
      }

      const frequency = detectPitch(samples, sampleRate, highestHz());
      if (!frequency) return;
      const pitch = exactMidi(frequency);
      // A fresh strike slides for a moment, until the note before it has died away. Wait for it to settle.
      const settled = Math.abs(pitch - before) < STEADY;
      before = pitch;
      const midi = settled ? nearest(pitch) : null;
      if (midi !== null && midi !== held) {
        held = midi;
        quietest = level;
        if (resuming) {
          resuming = false;
          return;
        }
        onNote(midi, pitch);
      }
    },
  };
}
