/** Everything heard: a small synthesiser, clicks, and the microphone listener. */
import { state } from "../state.js";
import { detectPitch } from "./pitch-detect.js";

/**
 * harmonics: loudness of each harmonic, starting with the fundamental.
 * attack and release are in seconds; hold keeps the note at full volume at least that long.
 */
const VOICES = {
  Piano: { harmonics: [1, 0.5, 0.22, 0.1, 0.05], attack: 0.004, release: 1.5, wave: "sine" },
  Bells: { harmonics: [1, 0, 0.35, 0, 0, 0.25], attack: 0.002, release: 2.2, wave: "sine" },
  Flute: { harmonics: [1, 0.18, 0.06], attack: 0.06, release: 0.7, wave: "sine", hold: 0.5 },
  Guitar: { harmonics: [1, 0.7, 0.45, 0.3, 0.2, 0.1], attack: 0.002, release: 0.9, wave: "triangle" },
  Robot: { harmonics: [0.35, 0, 0.2], attack: 0.01, release: 0.35, wave: "square", hold: 0.3 },
};

let audio = null;
let output = null;
let voiceName = "Piano";
let busyUntil = 0; // the app is making noise until this time, so the microphone should ignore it
let mic = null;

/** The shared AudioContext, created on first use and resumed if the browser paused it. */
function context() {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
    const compressor = audio.createDynamicsCompressor();
    output = audio.createGain();
    output.gain.value = 0.5;
    output.connect(compressor);
    compressor.connect(audio.destination);
  }
  if (audio.state !== "running") audio.resume().catch(() => {});
  return audio;
}

function note(midi, length = 0, volume = 1, name = voiceName) {
  const ac = context();
  const start = ac.currentTime;
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  const voice = VOICES[name];
  const peak = 0.42 * volume;
  const life = voice.release + (voice.hold ? Math.max(length, voice.hold) : 0);

  const envelope = ac.createGain();
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(peak, start + voice.attack);
  if (voice.hold) envelope.gain.setValueAtTime(peak, start + Math.max(length, voice.hold));
  envelope.gain.exponentialRampToValueAtTime(0.0008, start + life);
  envelope.connect(output);

  voice.harmonics.forEach((loudness, i) => {
    if (!loudness) return;
    const oscillator = ac.createOscillator();
    const level = ac.createGain();
    oscillator.type = voice.wave;
    oscillator.frequency.value = frequency * (i + 1);
    level.gain.value = loudness;
    oscillator.connect(level);
    level.connect(envelope);
    oscillator.start(start);
    oscillator.stop(start + life + 0.05);
  });

  busyUntil = Math.max(busyUntil, performance.now() + 450);
}

/** A metronome tick; `accent` is the higher one that marks the first beat. */
function click(accent) {
  const ac = context();
  const start = ac.currentTime;
  const oscillator = ac.createOscillator();
  const level = ac.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = accent ? 1500 : 1000;
  level.gain.setValueAtTime(0.35, start);
  level.gain.exponentialRampToValueAtTime(0.001, start + 0.06);
  oscillator.connect(level);
  level.connect(output);
  oscillator.start(start);
  oscillator.stop(start + 0.07);
}

/** A rising run of bells for success. */
function win() {
  [72, 76, 79, 84].forEach((midi, i) => setTimeout(() => note(midi, 0, 0.7, "Bells"), i * 95));
}

/* ---- microphone ---- */

// Inside a Claude artifact the microphone needs the viewer's permission first, so ask the host if it exists.
let hostAllowsMic = false;
if (window.top !== window && window.claude?.use) {
  Promise.resolve(window.claude.use("permissions"))
    .then((permissions) => permissions?.state("microphone"))
    .then((state) => {
      hostAllowsMic = Boolean(state) && state !== "unavailable";
      if (hostAllowsMic) dispatchEvent(new Event("rainbowkeys:mic"));
    })
    .catch(() => {});
}

function canListen() {
  if (!(navigator.mediaDevices?.getUserMedia && window.isSecureContext)) return false;
  if (hostAllowsMic) return true;
  if (document.featurePolicy) return document.featurePolicy.allowsFeature("microphone");
  return window.top === window;
}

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
 */
function noteTracker(sampleRate, onNote) {
  let candidate = null;
  let seen = 0; // frames in a row that agreed on the candidate
  let held = null; // the note already reported and still sounding
  let quietest = 1; // lowest level since the held note was struck
  let quietFrames = 0;

  return {
    release() {
      held = null;
    },
    hear(samples) {
      const level = loudness(samples);
      if (level < 0.008) {
        if (++quietFrames > 2) {
          held = null;
          quietest = 1;
        }
        return;
      }
      quietFrames = 0;

      if (held !== null) {
        quietest = Math.min(quietest, level);
        // A jump in volume means the same key was struck again.
        if (level > quietest * 1.8 && level > 0.015) held = null;
      }

      const frequency = detectPitch(samples, sampleRate);
      if (!frequency) return;
      const tuned = exactMidi(frequency) - (state.tune || 0);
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
        onNote(midi, exactMidi(frequency));
      }
    },
  };
}

/** Starts listening. Resolves to an object with stop(). */
async function listen(onNote) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const ac = context();
  const analyser = ac.createAnalyser();
  analyser.fftSize = 2048;
  const samples = new Float32Array(2048);
  ac.createMediaStreamSource(stream).connect(analyser);

  const tracker = noteTracker(ac.sampleRate, onNote);
  const timer = setInterval(() => {
    if (performance.now() < busyUntil) {
      tracker.release(); // ignore the app's own sound
      return;
    }
    analyser.getFloatTimeDomainData(samples);
    tracker.hear(samples);
  }, 28);

  mic = {
    stop() {
      clearInterval(timer);
      stream.getTracks().forEach((track) => track.stop());
      mic = null;
    },
  };
  return mic;
}

/**
 * The app's one sound object.
 * note(midi, seconds, volume, voice), click(accent), win(), wake() (call from a tap so audio may start),
 * voice (get or set), voices, listen(onNote), canListen(), mic (null when not listening).
 */
export const Sound = {
  note,
  click,
  win,
  listen,
  canListen,
  voices: Object.keys(VOICES),
  get voice() {
    return voiceName;
  },
  set voice(name) {
    voiceName = name;
  },
  get mic() {
    return mic;
  },
  wake: context,
};
