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
 * @param {AudioNode} to where the sound goes
 */
export function clickAt(ac, time, accent, to = ac.destination) {
  const oscillator = ac.createOscillator();
  const level = ac.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = [900, 1200, 1700][accent];
  level.gain.setValueAtTime([0.14, 0.22, 0.34][accent], time);
  level.gain.exponentialRampToValueAtTime(0.001, time + 0.07);
  oscillator.connect(level);
  level.connect(to);
  oscillator.start(time);
  oscillator.stop(time + 0.08);
}

/** The player's own sound: a wooden drum, far below the clicks, so that the two are never confused. */
export function drumAt(ac, time, to = ac.destination) {
  const oscillator = ac.createOscillator();
  const level = ac.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(420, time);
  oscillator.frequency.exponentialRampToValueAtTime(190, time + 0.06);
  level.gain.setValueAtTime(0.75, time);
  level.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
  oscillator.connect(level);
  level.connect(to);
  oscillator.start(time);
  oscillator.stop(time + 0.2);
}

/** Sounds the drum at once, for a tap. */
export function drum() {
  const ac = Sound.wake();
  drumAt(ac, ac.currentTime);
}

const latencyOf = (ac) => ac.outputLatency || ac.baseLatency || 0;

/**
 * Plays the right beat and somebody's taps together, each at its own moment.
 *
 * @param {object} options
 *   clicks: { at, accent } for every sound of the beat, with `at` in seconds. taps: seconds.
 *   length: seconds until it is over. onFrame(at): called while it plays. onEnd(): called unless it was stopped.
 * @returns {Function} stops it
 */
export function playTogether({ clicks, taps, length, onFrame, onEnd }) {
  const ac = Sound.wake();
  const out = ac.createGain();
  out.connect(ac.destination);
  const begin = ac.currentTime + 0.4;
  clicks.forEach(({ at, accent }) => clickAt(ac, begin + at, accent, out));
  taps.forEach((at) => drumAt(ac, begin + at, out));

  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    out.disconnect();
  };
  const paint = () => {
    const at = ac.currentTime - latencyOf(ac) - begin;
    if (at >= length) {
      stop();
      onEnd();
      return;
    }
    onFrame(at);
    frame = requestAnimationFrame(paint);
  };
  paint();
  return stop;
}

/**
 * A looping bar of clicks. Times come from the audio clock, so the beat never drifts.
 *
 * @param {object} options
 *   length: clicks in one loop.
 *   seconds(): time from one click to the next, read again for every click.
 *   accent(i): 2, 1, 0, or -1 for silence.
 *   isTarget(i): whether a tap along should land on click i.
 *   onBeat(i, step): called as click i is heard (-1 when stopped). step counts on from bar to bar.
 *   onFrame(step): called all the time while it runs, with the step as a fraction.
 */
export function createPulse({ length, seconds, accent, isTarget, onBeat, onFrame }) {
  let ac = null;
  let timer = 0;
  let frame = 0;
  let next = 0; // when the next unbooked click sounds
  let step = 0; // how many clicks have been booked
  let shown = null; // the last click that was heard
  let booked = []; // clicks not yet shown
  let history = []; // recent clicks, for judging taps

  const book = () => {
    if (next < ac.currentTime) next = ac.currentTime + 0.05; // the page was asleep
    while (next < ac.currentTime + LOOKAHEAD) {
      const loudness = accent(step % length);
      if (loudness >= 0) clickAt(ac, next, loudness);
      booked.push({ time: next, step });
      history.push({ time: next, step });
      history = history.slice(-48);
      next += seconds();
      step++;
    }
  };

  const paint = () => {
    const heard = ac.currentTime - latencyOf(ac);
    while (booked.length && booked[0].time <= heard) {
      shown = booked.shift();
      onBeat(shown.step % length, shown.step);
    }
    if (shown) onFrame(shown.step + Math.min(1, (heard - shown.time) / seconds()));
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
    step = 0;
    shown = null;
    booked = [];
    history = [];
    book();
    timer = setInterval(book, TICK);
    paint();
  };

  /**
   * How a tap sits against the beat.
   *
   * @param {number} ago seconds since the finger landed
   * @returns {{offset: number, window: number, step: number}} offset in seconds (negative is early),
   *   how far off still counts as with the beat, and the click that was meant
   */
  const judge = (ago) => {
    const now = ac.currentTime - latencyOf(ac) - ago;
    const coming = Array.from({ length }, (_, i) => ({
      time: next + i * seconds(),
      step: step + i,
    }));
    const targets = [...history, ...coming].filter((click) => isTarget(click.step % length));
    const far = (click) => Math.abs(now - click.time);
    const meant = targets.reduce((best, click) => (far(click) < far(best) ? click : best));
    const perTarget = (length * seconds()) / Math.max(1, targets.length - history.length);
    return {
      offset: now - meant.time,
      window: Math.min(0.15, Math.max(0.07, perTarget * 0.2)),
      step: meant.step,
    };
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
