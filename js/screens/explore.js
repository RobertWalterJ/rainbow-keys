/** The Explore tab: scales and modes, beat and tempo, ear training and chords. */
import { $, esc, view } from "../ui.js";
import { input } from "../input.js";
import { Sound } from "../audio/sound.js";
import { nameOf } from "../music/pitch.js";
import { SCALES, PATTERNS, METERS, CHORDS, WORLD_NOTE, scaleNotes } from "../music/theory.js";
import { scaleScreen, noteFill } from "./scale.js";
import { beatScreen, patternScreen } from "./beat.js";
import { earGame, playChord } from "./ear.js";
import { timers } from "./pulse.js";
import { playground } from "./playground.js";

const EAR_GAMES = [
  ["steps", "Small step or big step?"],
  ["mood", "Major or minor?"],
  ["meter", "Twos or threes?"],
  ["intervals", "Which distance?"],
];

const clock = timers();

/** A strip of colours, each as wide as the step to the next note: the shape of the scale. */
function miniStrip(scale) {
  const notes = scaleNotes(scale);
  const parts = scale.steps.map((step, i) => `<i style="flex:${step};--fill:${noteFill(notes[i])}"></i>`);
  const top = `<i class="top" style="--fill:${noteFill(notes[notes.length - 1])}"></i>`;
  return `<span class="shape" aria-hidden="true">${parts.join("")}${top}</span>`;
}

function scaleRow(scale) {
  const place = scale.place ? `<small>${esc(scale.place)}</small>` : "";
  return `<button class="entry" data-scale="${scale.id}"><h3>${esc(scale.name)}</h3>${place}${miniStrip(scale)}</button>`;
}

function scalesHTML() {
  const groups = [...new Set(SCALES.map((scale) => scale.group))];
  return groups
    .map((group) => {
      const scales = SCALES.filter((scale) => scale.group === group);
      const note = group === "Around the world" ? `<p class="soft sm">${esc(WORLD_NOTE)}</p>` : "";
      return `<h3 class="group">${esc(group)}</h3><div class="entries">${scales.map(scaleRow).join("")}</div>${note}`;
    })
    .join("");
}

function patternRow(pattern) {
  const dots = [...pattern.hits].map((hit) => `<i class="${hit === "x" ? "hit" : ""}"></i>`).join("");
  return `<button class="entry" data-pattern="${esc(pattern.name)}"><h3>${esc(pattern.name)}</h3><small>${esc(pattern.place)}</small><span class="beads" aria-hidden="true">${dots}</span></button>`;
}

function beatHTML() {
  const meters = METERS.map(
    ({ time: [top, bottom] }) =>
      `<button class="btn" data-time="${top}/${bottom}" aria-label="${top} ${bottom} time">${top}/${bottom}</button>`,
  ).join("");
  return `<p>Choose how many counts are in a bar, set a speed, and tap along.</p>
    <div class="rowf">${meters}</div>
    <h3 class="group">Rhythms from around the world</h3>
    <div class="entries">${PATTERNS.map(patternRow).join("")}</div>`;
}

function earHTML() {
  const games = EAR_GAMES.map(
    ([kind, title]) => `<button class="tile f" data-ear="${kind}">${title}</button>`,
  ).join("");
  const chords = CHORDS.map(
    (chord, i) => `<button class="pill" data-chord="${i}">${esc(chord.name)}</button>`,
  ).join("");
  return `<div class="games">${games}</div>
    <h3 class="group">Hear a chord</h3>
    <div class="rowf">${chords}</div>
    <p class="chordline" id="chordline" role="status"><span class="soft">Several notes at once. Tap a name to listen.</span></p>`;
}

function hearChord(index) {
  const chord = CHORDS[index];
  const notes = chord.steps.map((step) => chord.root + step);
  Sound.wake();
  clock.clear();
  playChord(clock, chord.root, chord.steps);
  const dots = notes
    .map((note) => `<i style="--fill:${noteFill(note)}" data-name="${nameOf(note)}"></i>`)
    .join("");
  $("#chordline").innerHTML =
    `<span class="chorddots" role="img" aria-label="${notes.map((note) => nameOf(note)).join(" ")}">${dots}</span><span>${esc(chord.feel)}</span>`;
}

function onTap(event) {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.id === "playground") {
    clock.clear();
    playground();
    return;
  }
  const { scale, pattern, time, ear, chord } = button.dataset;
  if (chord) {
    hearChord(Number(chord));
    return;
  }
  clock.clear();
  Sound.wake();
  if (scale) scaleScreen({ scale: SCALES.find((item) => item.id === scale) });
  else if (pattern) patternScreen({ pattern: PATTERNS.find((item) => item.name === pattern) });
  else if (time) beatScreen({ time: time.split("/").map(Number) });
  else if (ear) earGame({ kind: ear });
}

/** Draws the Explore tab. */
export function exploreScreen() {
  input.onNote = null;
  clock.clear();
  view.innerHTML = `<div class="head"><div class="wrap"><h1>Explore</h1><p>Scales, beats and listening games. Poke anything and hear what happens.</p></div></div>
    <div class="wrap explore" id="explore">
      <button class="ldoor" id="playground"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><polygon points="50,6 88,28 88,72 28,88 6,50"/></svg><span><b>Playground</b>Choose any key and make things up. It shows the notes and chords that belong, and tells you what you played.</span></button>
      <section><h2>Scales and modes</h2><p class="soft">Each colour bar is one scale. Wider blocks are bigger steps.</p>${scalesHTML()}</section>
      <section><h2>Beat and tempo</h2>${beatHTML()}</section>
      <section><h2>Train your ear</h2>${earHTML()}</section>
    </div>`;
  $("#explore").onclick = onTap;
}
