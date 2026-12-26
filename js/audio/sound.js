import { state as S } from "../state.js";
import { detectPitch } from "./pitch-detect.js";
// Everything heard: a small synthesiser, clicks, and the microphone listener.
export const Sound = (() => {
  let ac, out;
  const voices = {
    Piano: { h: [1, 0.5, 0.22, 0.1, 0.05], a: 0.004, r: 1.5, t: "sine" },
    Bells: { h: [1, 0, 0.35, 0, 0, 0.25], a: 0.002, r: 2.2, t: "sine" },
    Flute: { h: [1, 0.18, 0.06], a: 0.06, r: 0.7, t: "sine", hold: 0.5 },
    Guitar: { h: [1, 0.7, 0.45, 0.3, 0.2, 0.1], a: 0.002, r: 0.9, t: "triangle" },
    Robot: { h: [0.35, 0, 0.2], a: 0.01, r: 0.35, t: "square", hold: 0.3 },
  };
  let voice = "Piano",
    busyUntil = 0;
  const ctx = () => {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
      const c = ac.createDynamicsCompressor();
      out = ac.createGain();
      out.gain.value = 0.5;
      out.connect(c);
      c.connect(ac.destination);
    }
    if (ac.state !== "running") ac.resume().catch(() => {});
    return ac;
  };
  function note(m, len = 0, vol = 1, v = voice) {
    const c = ctx(),
      t = c.currentTime,
      f = 440 * 2 ** ((m - 69) / 12),
      V = voices[v],
      g = c.createGain(),
      life = V.r + (V.hold ? Math.max(len, V.hold) : 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.42 * vol, t + V.a);
    if (V.hold) g.gain.setValueAtTime(0.42 * vol, t + Math.max(len, V.hold));
    g.gain.exponentialRampToValueAtTime(0.0008, t + life);
    g.connect(out);
    V.h.forEach((a, i) => {
      if (!a) return;
      const o = c.createOscillator(),
        og = c.createGain();
      o.type = V.t;
      o.frequency.value = f * (i + 1);
      og.gain.value = a;
      o.connect(og);
      og.connect(g);
      o.start(t);
      o.stop(t + life + 0.05);
    });
    busyUntil = Math.max(busyUntil, performance.now() + 450);
  }
  function click(hi) {
    const c = ctx(),
      t = c.currentTime,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = "triangle";
    o.frequency.value = hi ? 1500 : 1000;
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + 0.07);
  }
  const win = () => [72, 76, 79, 84].forEach((m, i) => setTimeout(() => note(m, 0, 0.7, "Bells"), i * 95));

  // Microphone: reports each new note as a pitch class, so the toy's octave does not matter.
  let mic = null;
  const canListen = () =>
    !!(navigator.mediaDevices?.getUserMedia && window.isSecureContext) &&
    (document.featurePolicy ? document.featurePolicy.allowsFeature("microphone") : window.top === window);
  async function listen(cb) {
    const s = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    const c = ctx(),
      an = c.createAnalyser(),
      b = new Float32Array(2048);
    an.fftSize = 2048;
    c.createMediaStreamSource(s).connect(an);
    let cand = null,
      seen = 0,
      held = null,
      low = 1,
      quiet = 0;
    const id = setInterval(() => {
      if (performance.now() < busyUntil) {
        held = null;
        return;
      } // ignore the app's own sound
      an.getFloatTimeDomainData(b);
      let r = 0;
      for (const x of b) r += x * x;
      r = Math.sqrt(r / b.length);
      if (r < 0.008) {
        if (++quiet > 2) {
          held = null;
          low = 1;
        }
        return;
      }
      quiet = 0;
      if (held !== null) {
        low = Math.min(low, r);
        if (r > low * 1.8 && r > 0.015) {
          held = null;
        }
      } // struck again
      const f = detectPitch(b, c.sampleRate);
      if (!f) return;
      const x = 69 + 12 * Math.log2(f / 440) - (S.tune || 0),
        m = Math.round(x);
      if (Math.abs(x - m) > 0.42) return;
      if (m === cand) seen++;
      else {
        cand = m;
        seen = 1;
      }
      if (seen >= 2 && m !== held) {
        held = m;
        low = r;
        cb(m, 69 + 12 * Math.log2(f / 440));
      }
    }, 28);
    mic = {
      stop() {
        clearInterval(id);
        s.getTracks().forEach((t) => t.stop());
        mic = null;
      },
    };
    return mic;
  }
  return {
    note,
    click,
    win,
    listen,
    canListen,
    voices: Object.keys(voices),
    get voice() {
      return voice;
    },
    set voice(v) {
      voice = v;
    },
    get mic() {
      return mic;
    },
    wake: ctx,
  };
})();
