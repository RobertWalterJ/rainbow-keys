/** Timing shared by the Explore screens: cancellable timers and a beat clock on the audio clock. */
import { Sound } from "../audio/sound.js";

const LOOKAHEAD = 0.12; // seconds of clicks booked in advance
const TICK = 25; // milliseconds between bookings

/** A group of timeouts that can be cancelled together. */
export function timers() {
  const ids = [];
  return {
    later(action, delay) {
      ids.push(setTimeout(action, delay));
    },
    clear() {
      ids.splice(0).forEach(clearTimeout);
    },
  };
}

/**
 * Books a click at an exact moment on the audio clock.
 *
 * @param {AudioContext} ac the shared context, from Sound.wake()
 * @param {number} time when to sound, in audio-clock seconds
 * @param {number} accent 2 strong, 1 medium, 0 plain
 */
export function clickAt(ac, time, accent) {
  const oscillator = ac.createOscillator();
  const level = ac.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = [900, 1200, 1700][accent];
  level.gain.setValueAtTime([0.14, 0.22, 0.34][accent], time);
  level.gain.exponentialRampToValueAtTime(0.001, time + 0.07);
  oscillator.connect(level);
  level.connect(ac.destination);
  oscillator.start(time);
  oscillator.stop(time + 0.08);
}

/**
 * A looping bar of clicks. Times come from the audio clock, so the beat never drifts.
 *
 * @param {object} options
 *   length: clicks in one loop.
 *   seconds(): time from one click to the next, read again for every click.
 *   accent(i): 2, 1, 0, or -1 for silence.
 *   isTarget(i): whether a tap along should land on click i.
 *   onBeat(i): called as click i is heard (-1 when stopped).
 */
export function createPulse({ length, seconds, accent, isTarget, onBeat }) {
  let ac = null;
  let timer = 0;
  let frame = 0;
  let next = 0; // when the next unbooked click sounds
  let index = 0;
  let booked = []; // clicks not yet shown
  let history = []; // recent clicks, for judging taps

  const latency = () => ac.outputLatency || ac.baseLatency || 0;

  const book = () => {
    if (next < ac.currentTime) next = ac.currentTime + 0.05; // the page was asleep
    while (next < ac.currentTime + LOOKAHEAD) {
      const loudness = accent(index);
      if (loudness >= 0) clickAt(ac, next, loudness);
      booked.push({ time: next, index });
      history.push({ time: next, index });
      history = history.slice(-48);
      next += seconds();
      index = (index + 1) % length;
    }
  };

  const paint = () => {
    while (booked.length && booked[0].time + latency() <= ac.currentTime) onBeat(booked.shift().index);
    frame = requestAnimationFrame(paint);
  };

  const stop = () => {
    if (!timer) return;
    clearInterval(timer);
    cancelAnimationFrame(frame);
    timer = 0;
    onBeat(-1);
  };

  const start = () => {
    stop();
    ac = Sound.wake();
    next = ac.currentTime + 0.12;
    index = 0;
    booked = [];
    history = [];
    book();
    timer = setInterval(book, TICK);
    paint();
  };

  /**
   * How a tap made right now sits against the beat.
   *
   * @returns {{offset: number, window: number}} offset in seconds (negative is early)
   *   and how far off still counts as with the beat
   */
  const judge = () => {
    const now = ac.currentTime - latency();
    const coming = Array.from({ length }, (_, i) => ({
      time: next + i * seconds(),
      index: (index + i) % length,
    }));
    const targets = [...history, ...coming].filter((click) => isTarget(click.index));
    const offsets = targets.map((click) => now - click.time);
    const offset = offsets.reduce((best, o) => (Math.abs(o) < Math.abs(best) ? o : best), Infinity);
    const perTarget = (length * seconds()) / Math.max(1, targets.length - history.length);
    return { offset, window: Math.min(0.15, Math.max(0.07, perTarget * 0.2)) };
  };

  return {
    start,
    stop,
    judge,
    get playing() {
      return timer !== 0;
    },
  };
}
