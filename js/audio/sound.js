/** Everything heard: a small synthesiser, clicks, and the microphone listener. */
import { noteTracker } from "./note-tracker.js";
import { strikeTracker } from "./strike-tracker.js";

/**
 * harmonics: loudness of each harmonic, starting with the fundamental.
 * attack and release are in seconds; hold keeps the note at full volume at least that long.
 * recorded: MIDI numbers of the recordings in sounds/, played on top of the harmonics.
 */
const VOICES = {
  Piano: { harmonics: [1, 0.5, 0.22, 0.1, 0.05], attack: 0.004, release: 1.5, wave: "sine" },
  Bells: { harmonics: [1, 0, 0.35, 0, 0, 0.25], attack: 0.002, release: 2.2, wave: "sine" },
  Flute: { harmonics: [1, 0.18, 0.06], attack: 0.06, release: 0.7, wave: "sine", hold: 0.5 },
  Guitar: { harmonics: [1, 0.7, 0.45, 0.3, 0.2, 0.1], attack: 0.002, release: 0.9, wave: "triangle" },
  Robot: { harmonics: [0.35, 0, 0.2], attack: 0.01, release: 0.35, wave: "square", hold: 0.3 },
  // The recording is the pluck; the quiet harmonics let the key ring on, as a real one does.
  Kalimba: {
    harmonics: [0.3, 0.03],
    attack: 0.03,
    release: 2,
    wave: "sine",
    recorded: { folder: "sounds/kalimba/", notes: [60, 65, 71, 76, 81, 86], loudness: 6 },
  },
};

let audio = null;
let output = null;
let voiceName = "Piano";
let busyUntil = 0; // the app is making noise until this time, so the microphone should ignore it
let mic = null;
let request = 0; // counts the times listening was asked for or called off, so that a late answer is dropped
let starting = false;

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

const recordings = new Map(); // address -> AudioBuffer, or null while it loads

/** Fetches the recordings of a voice. Until they arrive, or if they cannot, the harmonics play alone. */
function loadRecordings({ recorded }) {
  for (const midi of recorded?.notes || []) {
    const address = `${recorded.folder}${midi}.mp3`;
    if (recordings.has(address)) continue;
    recordings.set(address, null);
    const decoder = new OfflineAudioContext(1, 1, 44100); // unlike the real one, it needs no tap first
    fetch(address)
      .then((response) => response.arrayBuffer())
      .then((bytes) => decoder.decodeAudioData(bytes))
      .then((sound) => recordings.set(address, sound))
      .catch(() => recordings.delete(address));
  }
}

/** Plays the nearest recording, sped up or slowed down to the right pitch. */
function playRecording({ folder, notes, loudness }, midi, volume, start) {
  const nearest = notes.reduce((best, each) => (Math.abs(each - midi) < Math.abs(best - midi) ? each : best));
  const sound = recordings.get(`${folder}${nearest}.mp3`);
  if (!sound) return;
  const source = audio.createBufferSource();
  const level = audio.createGain();
  source.buffer = sound;
  source.playbackRate.value = 2 ** ((midi - nearest) / 12);
  level.gain.value = loudness * 0.42 * volume;
  source.connect(level);
  level.connect(output);
  source.start(start);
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
  if (voice.recorded) playRecording(voice.recorded, midi, volume, start);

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

  busyUntil = Math.max(busyUntil, performance.now() + 700);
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

let hummed = null; // the hum that is sounding, as the volume control of its two notes

/** Holds a soft low note and its fifth under the playing, so that home can be felt. 0 stops it. */
function hum(midi) {
  if (hummed) {
    hummed.level.gain.setTargetAtTime(0, audio.currentTime, 0.15);
    hummed.voices.forEach((voice) => voice.stop(audio.currentTime + 1));
    hummed = null;
  }
  if (!midi) return;
  const ac = context();
  const level = ac.createGain();
  level.gain.setValueAtTime(0, ac.currentTime);
  level.gain.setTargetAtTime(0.1, ac.currentTime, 0.4);
  level.connect(output);
  const voices = [midi - 12, midi - 5].map((note) => {
    const voice = ac.createOscillator();
    voice.type = "triangle";
    voice.frequency.value = 440 * 2 ** ((note - 69) / 12);
    voice.connect(level);
    voice.start();
    return voice;
  });
  hummed = { level, voices };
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

/**
 * Starts listening. Resolves to an object with stop().
 *
 * @param {Function} onNote called as onNote(midi, exact pitch)
 * @param {object} hearing nearest(pitch): the note for a pitch. range() and softest(): see
 *   strikeTracker. range() is undefined for a toy that plays steady sounds
 */
async function listen(onNote, hearing = {}) {
  stopListening();
  const mine = request;
  starting = true;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } finally {
    if (mine === request) starting = false;
  }
  if (mine !== request) {
    stream.getTracks().forEach((track) => track.stop());
    throw new DOMException("Listening was called off.", "AbortError");
  }
  const ac = context();
  const analyser = ac.createAnalyser();
  analyser.fftSize = 4096;
  const samples = new Float32Array(4096);
  const source = ac.createMediaStreamSource(stream);
  source.connect(analyser);

  const steady = noteTracker(ac.sampleRate, onNote, hearing);
  const strikes = strikeTracker(ac.sampleRate, onNote, hearing);
  const timer = setInterval(() => {
    if (performance.now() < busyUntil) {
      steady.pause(); // ignore the app's own sound
      strikes.pause();
      return;
    }
    analyser.getFloatTimeDomainData(samples);
    if (hearing.range?.()) strikes.hear(samples);
    else steady.hear(samples.subarray(2048)); // the newest half
  }, 28);

  // The microphone was unplugged, or another app took it.
  stream.getTracks()[0].onended = () => {
    stopListening();
    dispatchEvent(new Event("rainbowkeys:lost"));
  };
  document.documentElement.classList.add("listening");
  queueMicrotask(() => dispatchEvent(new Event("rainbowkeys:listening")));
  mic = {
    stop() {
      clearInterval(timer);
      source.disconnect();
      stream.getTracks().forEach((track) => track.stop());
      mic = null;
      document.documentElement.classList.remove("listening");
      dispatchEvent(new Event("rainbowkeys:listening"));
    },
  };
  return mic;
}

/** Turns the microphone off, even if the browser is still asking whether it may be used. */
function stopListening() {
  request++;
  starting = false;
  mic?.stop();
}

/**
 * The app's one sound object.
 * note(midi, seconds, volume, voice), click(accent), hum(midi) (0 stops it), humming, win(), wake() (call from a tap so audio may start),
 * voice (get or set), voices, listen(onNote), stopListening(), canListen(), mic (null when not listening).
 */
export const Sound = {
  note,
  click,
  hum,
  win,
  listen,
  stopListening,
  canListen,
  voices: Object.keys(VOICES),
  get voice() {
    return voiceName;
  },
  set voice(name) {
    voiceName = name;
    loadRecordings(VOICES[name]);
  },
  get humming() {
    return Boolean(hummed);
  },
  get mic() {
    return mic;
  },
  /** True while the browser is asking whether the microphone may be used. */
  get starting() {
    return starting;
  },
  wake: context,
  /** Makes the microphone ignore the next `ms`, because the app is about to speak. */
  hush(ms) {
    busyUntil = Math.max(busyUntil, performance.now() + ms);
  },
};
