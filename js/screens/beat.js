/** Beat and tempo: a metronome for each meter, rhythm patterns, and tapping along. */
import { $, $$, I, esc, show, bar, whenClosed } from "../ui.js";
import { Sound } from "../audio/sound.js";
import { METERS, tempoFor } from "../music/theory.js";
import { finish } from "./games.js";
import { timeline } from "../draw/timeline.js";
import { lastStretch } from "../music/timing.js";
import { createPulse, drum, playTogether } from "./pulse.js";

const MIN_BPM = 40;
const MAX_BPM = 200;
const TAPS_TO_FINISH = 16;
const TAP_TEMPO_GAP = 2000; // milliseconds of silence that start tap tempo afresh

/** Splits click indices into clusters, starting a new one wherever `starts(i)` is true. */
function cluster(length, starts) {
  const groups = [];
  for (let i = 0; i < length; i++) {
    if (!groups.length || starts(i)) groups.push([]);
    groups[groups.length - 1].push(i);
  }
  return groups;
}

const groupsHTML = (groups, dotHTML) =>
  groups.map((group) => `<span class="grp">${group.map(dotHTML).join("")}</span>`).join("");

/** How one meter sounds, looks and is counted. */
function meterTrack(meter) {
  const [top, bottom] = meter.time;
  const compound = bottom === 8 && top % 3 === 0;
  // Clicks per felt beat: threes in 6/8 and 12/8, eighth notes at twice the speed in 7/8.
  const perBeat = compound ? 3 : bottom === 8 ? 2 : 1;
  const starts = bottom === 8 ? (i) => meter.accents[i] > 0 : (i) => i === 0 || meter.accents[i] > 0;
  const dot = (i) => `<i class="d a${meter.accents[i]}" data-i="${i}">${meter.count[i]}</i>`;
  return {
    length: meter.accents.length,
    seconds: (bpm) => 60 / bpm / perBeat,
    accent: (i) => meter.accents[i],
    isTarget: bottom === 8 ? (i) => meter.accents[i] > 0 : () => true,
    dots: groupsHTML(cluster(meter.accents.length, starts), dot),
    unit: compound ? "Dotted quarter beats" : "Quarter-note beats",
    heading: `<span class="sig" role="img" aria-label="${top} ${bottom} time"><b>${top}</b><b>${bottom}</b></span>`,
    line: meter.feel,
  };
}

/** How one rhythm pattern sounds and looks: filled circles are hits, rings are rests. */
function patternTrack(pattern) {
  const { hits, group } = pattern;
  const dot = (i) =>
    hits[i] === "x"
      ? `<i class="d hit" data-i="${i}" role="img" aria-label="hit"></i>`
      : `<i class="d rest" data-i="${i}" role="img" aria-label="rest"></i>`;
  return {
    length: hits.length,
    seconds: (bpm) => 60 / bpm / group,
    accent: (i) => (hits[i] === "x" ? (i === 0 ? 2 : 1) : -1),
    isTarget: (i) => hits[i] === "x",
    dots: groupsHTML(
      cluster(hits.length, (i) => i % group === 0),
      dot,
    ),
    unit: "Filled circles sound, rings rest",
    heading: "",
    line: pattern.place,
  };
}

const meterSegHTML = (time) =>
  `<div class="meters scroll" role="group" aria-label="Time signature"><div class="seg">${METERS.map(
    ({ time: [top, bottom] }) =>
      `<button data-meter="${top}/${bottom}" aria-pressed="${top === time[0] && bottom === time[1]}">${top}/${bottom}</button>`,
  ).join("")}</div></div>`;

function studioHTML(track, { title, picker, bpm, id }) {
  const counter = id
    ? `<div class="dots small" id="count" aria-hidden="true">${"<i></i>".repeat(TAPS_TO_FINISH)}</div>`
    : "";
  return `<div class="xp studio">${bar(title)}
    <div class="sfield">
      ${picker}
      <div class="meterline">${track.heading}<p>${esc(track.line)}</p></div>
      <div class="pulse">${track.dots}</div>
      <div id="strip"></div>
      <p class="status f" id="status" role="status">Press Play, then tap along</p>
      <button class="pad f" id="pad">Tap</button>
      ${counter}
    </div>
    <div class="scontrols">
      <div class="tempoline" aria-live="polite">
        <b class="bpm f" id="bpm"></b>
        <span><b class="f" id="tname"></b><span class="soft sm" id="tmeans"></span></span>
        <button class="pill" id="taptempo" title="Tap this at the speed you want">Tap a speed</button>
      </div>
      <input id="speed" type="range" min="${MIN_BPM}" max="${MAX_BPM}" value="${bpm}" aria-label="Tempo in beats per minute">
      <p class="soft sm unit">${esc(track.unit)}</p>
      <div class="rowf"><button class="btn" id="back" disabled></button><button class="btn go" id="play"></button></div>
    </div>
  </div>`;
}

/**
 * The screen shared by meters and patterns.
 *
 * @param {object} track from meterTrack or patternTrack
 * @param {object} options title, picker (HTML), bpm, id, more, again, line (for the win screen)
 */
function studio(track, options) {
  let bpm = options.bpm;
  let taps = 0;
  let close = 0; // taps that were with the beat
  let tempoTaps = [];
  let done = false;
  let tapped = []; // { step, at, verdict } of every tap, with `at` in steps since the start
  let marks = []; // the taps on the strip, as { step, remove }
  let stopBack = null; // stops the playback of the taps, while there is one

  show(studioHTML(track, options), "toy");
  const dots = $$(".pulse .d");

  const lightDot = (index) =>
    dots.forEach((dot) => dot.classList.toggle("on", Number(dot.dataset.i) === index));

  // Half a step of room on each side, for a tap just before the first beat.
  const strip = timeline($("#strip"), {
    beats: Array.from({ length: track.length }, (_, i) => ({ at: i, strong: track.accent(i) === 2 })).filter(
      ({ at }) => track.isTarget(at),
    ),
    from: -0.5,
    to: track.length - 0.5,
  });
  const inBar = (at) => ((at + 0.5) % track.length) - 0.5;

  /** Shows a tap below the beat that it was meant for. */
  const markTap = ({ step, at, verdict }) => {
    const remove = strip.tap((step % track.length) + at - step, verdict);
    marks.push({ step, remove });
  };
  /** Takes away the marks that the line is about to reach again. */
  const wipe = (step) => {
    marks.filter((mark) => mark.step <= step - track.length).forEach((mark) => mark.remove());
    marks = marks.filter((mark) => mark.step > step - track.length);
  };

  const pulse = createPulse({
    length: track.length,
    seconds: () => track.seconds(bpm),
    accent: track.accent,
    isTarget: track.isTarget,
    onBeat(index, step) {
      lightDot(index);
      wipe(step + 1);
    },
    onFrame: (step) => strip.now(inBar(step)),
  });
  const onHide = () => {
    if (document.hidden) stop();
  };
  document.addEventListener("visibilitychange", onHide);
  whenClosed(() => {
    pulse.stop();
    stopBack?.();
    document.removeEventListener("visibilitychange", onHide);
  });

  const drawPlay = () => {
    $("#play").innerHTML = pulse.playing ? `${I.stop}Stop` : `${I.play}Play`;
    $(".studio").classList.toggle("playing", pulse.playing);
    $("#back").innerHTML = stopBack ? `${I.stop}Stop` : `${I.ear}Hear my taps`;
    $("#back").disabled = !tapped.length;
  };
  const clearStrip = () => {
    strip.clear();
    strip.now(null);
    marks = [];
  };
  const resetPad = () => {
    delete $("#pad").dataset.verdict;
    $("#pad").textContent = "Tap";
  };
  const start = () => {
    endBack();
    clearStrip();
    resetPad();
    tapped = [];
    pulse.start();
    drawPlay();
  };
  const stop = () => {
    pulse.stop();
    endBack();
    strip.now(null);
    drawPlay();
  };
  const endBack = () => {
    stopBack?.();
    stopBack = null;
    lightDot(-1);
  };

  /** Plays the last bars again, with the beat and the taps at the moments they really came. */
  const hearBack = (then) => {
    pulse.stop();
    clearStrip();
    resetPad();
    const seconds = track.seconds(bpm);
    const { from, to } = lastStretch(
      tapped.map(({ step }) => step),
      track.length,
    );
    const steps = Array.from({ length: to - from + 1 }, (_, i) => from + i);
    const again = tapped.filter(({ step }) => step >= from);
    let bar = -1;
    stopBack = playTogether({
      clicks: steps
        .map((step) => ({ at: (step - from) * seconds, accent: track.accent(step % track.length) }))
        .filter(({ accent }) => accent >= 0),
      taps: again.map(({ at }) => (at - from) * seconds),
      length: (steps.length + 0.5) * seconds,
      onFrame(at) {
        const step = Math.max(from - 0.5, Math.min(to + 0.49, from + at / seconds));
        const barNow = Math.floor((step + 0.5) / track.length);
        if (barNow !== bar) {
          bar = barNow;
          clearStrip();
          again.filter((tap) => Math.floor(tap.step / track.length) === bar).forEach(markTap);
        }
        strip.now(inBar(step));
        lightDot(at < 0 ? -1 : Math.floor(step) % track.length);
      },
      onEnd() {
        stop();
        then?.();
      },
    });
    $("#status").textContent = "High click: the beat. Drum: you.";
    drawPlay();
  };

  const setTempo = (value) => {
    bpm = Math.round(Math.min(MAX_BPM, Math.max(MIN_BPM, value)));
    const tempo = tempoFor(bpm);
    $("#speed").value = bpm;
    $("#bpm").textContent = bpm;
    $("#tname").textContent = tempo.name;
    $("#tmeans").textContent = `${tempo.means}, like ${tempo.like}`;
  };

  const tapTempo = () => {
    Sound.wake();
    Sound.click(false);
    const now = performance.now();
    if (now - tempoTaps[tempoTaps.length - 1] > TAP_TEMPO_GAP) tempoTaps = [];
    tempoTaps = [...tempoTaps, now].slice(-5);
    if (tempoTaps.length < 2) {
      $("#status").textContent = "Keep tapping your speed";
      return;
    }
    const gap = (now - tempoTaps[0]) / (tempoTaps.length - 1);
    setTempo(60000 / gap);
    $("#status").textContent = `Your speed: ${bpm}`;
  };

  /** Says how close a tap was. Returns with, early or late. */
  const feedback = ({ offset, window }) => {
    const pad = $("#pad");
    const verdict = Math.abs(offset) <= window ? "with" : offset < 0 ? "early" : "late";
    pad.dataset.verdict = verdict;
    $("#status").textContent = {
      with: "With the beat!",
      early: "A little early",
      late: "A little late",
    }[verdict];
    pad.textContent = { with: "Yes!", early: "Early", late: "Late" }[verdict];
    navigator.vibrate?.(verdict === "with" ? 20 : 8);
    return verdict;
  };

  const complete = () => {
    const share = close / taps;
    finish(
      options.id,
      share >= 0.6 ? 3 : share >= 0.3 ? 2 : 1,
      `${close} of ${taps} taps were right with the beat.`,
      options.again,
      options.more,
    );
  };

  /** @param {number} ago seconds since the finger landed */
  const tap = (ago = 0) => {
    if (done) {
      complete();
      return;
    }
    drum();
    if (!pulse.playing) {
      start();
      $("#status").textContent = "Listen, then tap along";
      return;
    }
    const { offset, window, step } = pulse.judge(ago);
    const verdict = feedback({ offset, window });
    if (verdict === "with") close++;
    const latest = { step, at: step + offset / track.seconds(bpm), verdict };
    tapped = [...tapped, latest].slice(-64);
    markTap(latest);
    $("#back").disabled = false;
    taps++;
    $$("#count i")[taps - 1]?.classList.add("y");
    if (options.id && taps >= TAPS_TO_FINISH) {
      done = true; // from here a tap skips the playback
      hearBack(complete);
      $("#pad").textContent = "Next";
    }
  };

  $("#pad").onpointerdown = (event) => {
    event.preventDefault();
    tap(Math.min(0.2, Math.max(0, performance.now() - event.timeStamp) / 1000));
  };
  // A click with no pointer behind it comes from the keyboard or a screen reader.
  $("#pad").onclick = (event) => {
    if (event.detail === 0) tap();
  };
  $("#play").onclick = () => (pulse.playing ? stop() : start());
  $("#back").onclick = () => (stopBack ? stop() : hearBack(done ? complete : null));
  $("#speed").oninput = (event) => setTempo(Number(event.target.value));
  $("#taptempo").onclick = tapTempo;

  setTempo(bpm);
  drawPlay();
  return { tempo: () => bpm };
}

/**
 * A metronome in one time signature.
 *
 * @param {object} options time ([top, bottom]), id and more (when it is a stage activity),
 *   title, bpm
 */
export function beatScreen(options) {
  const [top, bottom] = options.time;
  const meter = METERS.find(({ time }) => time[0] === top && time[1] === bottom);
  const current = studio(meterTrack(meter), {
    ...options,
    title: options.title || "Beat and tempo",
    picker: options.id ? "" : meterSegHTML(meter.time),
    bpm: options.bpm || (bottom === 8 && top % 3 === 0 ? 72 : 96),
    again: () => beatScreen(options),
  });

  const picker = $(".meters");
  if (!picker) return;
  const chosen = $('[aria-pressed="true"]', picker);
  picker.scrollLeft = chosen.offsetLeft - picker.clientWidth / 2;
  picker.onclick = (event) => {
    const button = event.target.closest("[data-meter]");
    if (!button) return;
    const time = button.dataset.meter.split("/").map(Number);
    beatScreen({ ...options, time, bpm: current.tempo() });
    $(`[data-meter="${button.dataset.meter}"]`).focus({ preventScroll: true });
  };
}

/**
 * A rhythm pattern on a loop.
 *
 * @param {object} options pattern (from PATTERNS), id and more (when it is a stage activity), title
 */
export function patternScreen(options) {
  const { pattern } = options;
  studio(patternTrack(pattern), {
    ...options,
    title: options.title || pattern.name,
    picker: "",
    bpm: 92,
    again: () => patternScreen(options),
  });
}
