/** Decides when a new note has been played, from what the microphone hears. */
import { detectPitch } from "./pitch-detect.js";

const loudness = (samples) => {
  let total = 0;
  for (const sample of samples) total += sample * sample;
  return Math.sqrt(total / samples.length);
};

/** A frequency as a MIDI note number with a fraction. */
const exactMidi = (frequency) => 69 + 12 * Math.log2(frequency / 440);

/**
 * Turns a stream of audio frames into note events: each new or re-struck note is reported once,
 * as onNote(nearest midi, exact midi).
 *
 * Call pause() on every frame while the app itself is making sound. Afterwards, a note that is already ringing
 * (the app's own tail, or a key still held on the piano) is not news: only a fresh, louder strike is reported.
 */
export function noteTracker(sampleRate, onNote, tuning = () => 0) {
  let candidate = null;
  let seen = 0; // frames in a row that agreed on the candidate
  let held = null; // the note already reported and still sounding
  let quietest = 1; // lowest level since the held note was struck
  let quietFrames = 0;
  let resuming = false; // just after a pause: what sounds now is left over

  return {
    pause() {
      held = null;
      resuming = true;
      quietest = 1;
      candidate = null;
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
        }
      }

      const frequency = detectPitch(samples, sampleRate);
      if (!frequency) return;
      const tuned = exactMidi(frequency) - tuning();
      const midi = Math.round(tuned);
      if (Math.abs(tuned - midi) > 0.42) return; // too close to halfway between two notes

      if (midi === candidate) {
        seen++;
      } else {
        candidate = midi;
        seen = 1;
      }
      if (seen >= 2 && midi !== held) {
        held = midi;
        quietest = level;
        if (resuming) {
          resuming = false;
          return;
        }
        onNote(midi, exactMidi(frequency));
      }
    },
  };
}
