/** Pitch detection for the microphone, using the YIN method. */

const LOWEST_HZ = 110;
const HIGHEST_HZ = 2300;
const THRESHOLD = 0.15; // how closely the signal must repeat to count as a pitch

/**
 * For each delay (lag), how different the signal is from a delayed copy of itself,
 * divided by the average difference at shorter lags. A dip marks a repeating period.
 */
function normalisedDifference(samples, maxLag) {
  const window = samples.length >> 1;
  const result = new Float32Array(maxLag + 1);
  let runningSum = 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    let difference = 0;
    for (let i = 0; i < window; i++) {
      const delta = samples[i] - samples[i + lag];
      difference += delta * delta;
    }
    runningSum += difference;
    result[lag] = runningSum ? (difference * lag) / runningSum : 1;
  }
  return result;
}

/** Fits a parabola through a low point and its neighbours, to find the period between samples. */
function refineLag(values, lag) {
  const before = values[lag - 1];
  const after = values[lag + 1];
  const curve = before + after - 2 * values[lag];
  return lag + (curve ? (before - after) / (2 * curve) : 0);
}

/**
 * The pitch of a block of audio samples.
 *
 * @param {Float32Array} samples
 * @param {number} sampleRate
 * @returns {number} frequency in Hz, or 0 if there is no clear pitch
 */
export function detectPitch(samples, sampleRate) {
  const minLag = Math.floor(sampleRate / HIGHEST_HZ);
  const maxLag = Math.min((samples.length >> 1) - 1, Math.floor(sampleRate / LOWEST_HZ));
  const difference = normalisedDifference(samples, maxLag);

  for (let lag = Math.max(2, minLag); lag < maxLag; lag++) {
    if (difference[lag] >= THRESHOLD) continue;
    // Walk down to the bottom of this dip.
    while (lag + 1 < maxLag && difference[lag + 1] < difference[lag]) lag++;
    return sampleRate / refineLag(difference, lag);
  }
  return 0;
}
