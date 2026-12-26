/** Pitch detection for the microphone, using pitchy (the McLeod pitch method). */
import { PitchDetector } from "../../vendor/pitchy/pitchy.js";

const LOWEST_HZ = 110;
const MIN_CLARITY = 0.85; // how closely the signal must repeat to count as a pitch, from 0 to 1

let detector;

/**
 * The pitch of a block of audio samples.
 *
 * @param {Float32Array} samples
 * @param {number} sampleRate
 * @param {number} [highestHz] anything above this is ignored
 * @returns {number} frequency in Hz, or 0 if there is no clear pitch
 */
export function detectPitch(samples, sampleRate, highestHz = 2300) {
  if (detector?.inputLength !== samples.length) detector = PitchDetector.forFloat32Array(samples.length);
  const [frequency, clarity] = detector.findPitch(samples, sampleRate);
  return clarity >= MIN_CLARITY && frequency >= LOWEST_HZ && frequency <= highestHz ? frequency : 0;
}
