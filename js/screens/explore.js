/** The Explore tab: why things sound different, scales and modes, beat and tempo, ear training and chords. */
import { $, esc, view, fold } from "../ui.js";
import { input } from "../input.js";
import { Sound } from "../audio/sound.js";
import { instrument, nameOf } from "../music/pitch.js";
import { SOUNDS } from "../data/weeks.js";
import { SCALES, PATTERNS, METERS, CHORDS, WORLD_NOTE, scaleNotes } from "../music/theory.js";
import { scaleScreen, noteFill } from "./scale.js";
import { beatScreen, patternScreen } from "./beat.js";
import { earGame, playChord } from "./ear.js";
import { timers } from "./pulse.js";
import { playground } from "./playground.js";
import { canTry, childName } from "../family.js";
import { needsOf, whySound } from "./moment.js";
import { pictureHTML, screenToy } from "./toy.js";

const EAR_GAMES = [
  ["steps", "Small step or big step?", "Tones and semitones"],
  ["mood", "Major or minor?", "Bright and dark chords"],
  ["meter", "Twos or threes?", "Marches and waltzes"],
  ["intervals", "Which distance?", "All twelve intervals"],
];

const clock = timers();
let opened = -1; // the section that is unfolded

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

/** Small experiments with the real toys. */
const soundsHTML = () =>
  `<p class="soft">Twelve small experiments in the science of sound, to try with ${childName() || "your child"}.</p><div class="entries">${Object.entries(
    SOUNDS,
  )
    .sort(([, a], [, b]) => canTry(b) - canTry(a)) // what can be done today comes first
    .map(
      ([id, idea]) =>
        `<button class="entry" data-sound="${id}"><h3>${idea.name}</h3><small>${needsOf(idea)}</small></button>`,
    )
    .join("")}</div>`;

function patternRow(pattern) {
  const dots = [...pattern.hits].map((hit) => `<i class="${hit === "x" ? "hit" : ""}"></i>`).join("");
  return `<button class="entry" data-pattern="${esc(pattern.name)}"><h3>${esc(pattern.name)}</h3><small>${esc(pattern.place)}</small><span class="beads" aria-hidden="true">${dots}</span></button>`;
}

function beatHTML() {
  const meters = METERS.map(
    ({ time: [top, bottom] }) =>
      `<button class="btn" data-time="${top}/${bottom}" aria-label="${top} ${bottom} time">${top}/${bottom}</button>`,
  ).join("");
  return `<p class="soft">The beat is the steady pulse you tap your foot to. Tempo is its speed. The top number says how many counts come before the pattern starts again. Choose one, then tap along.</p>
    <div class="rowf">${meters}</div>
    <h3 class="group">Rhythms from around the world</h3>
    <p class="soft">Filled beads sound and open beads are silent.</p>
    <div class="entries">${PATTERNS.map(patternRow).join("")}</div>`;
}

function earHTML() {
  const games = EAR_GAMES.map(
    ([kind, title, about]) =>
      `<button class="tile" data-ear="${kind}"><span><b class="f">${title}</b><small class="soft">${about}</small></span></button>`,
  ).join("");
  const chords = CHORDS.map(
    (chord, i) => `<button class="pill" data-chord="${i}">${esc(chord.name)}</button>`,
  ).join("");
  return `<p class="soft">Listening is a skill, and it grows with practice. Each game takes about two minutes.</p>
    <div class="games">${games}</div>
    <h3 class="group">Hear a chord</h3>
    <div class="rowf">${chords}</div>
    <p class="chordline" id="chordline" role="status"><span class="soft">A chord is several notes sounding together. Tap a name to hear one.</span></p>`;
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
  if (button.id === "screentoy") {
    screenToy();
    return;
  }
  const { scale, pattern, time, ear, chord, sound } = button.dataset;
  if (sound) {
    whySound(sound);
    return;
  }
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
  const scales = `<p class="soft">A scale is a staircase of notes, and its character comes from where the small steps fall. Each strip is one scale. A narrow block is a semitone, the very next key. A wider block is a bigger step.</p>${scalesHTML()}`;
  view.innerHTML = `<div class="head"><div class="wrap"><h1>Explore</h1></div></div>
    <div class="wrap explore" id="explore">
      <div class="places">
        <button class="ldoor" id="playground"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><polygon points="50,6 88,28 88,72 28,88 6,50"/></svg><span><b>Playground</b>Make something up.</span></button>
        <button class="ldoor" id="screentoy">${pictureHTML(instrument)}<span><b>${instrument.title} on the screen</b>When the real one is away.</span></button>
      </div>
      <div class="folds">
        ${fold("Why things sound different", soundsHTML(), "explore")}
        ${fold("Scales and modes", scales, "explore")}
        ${fold("Beat and tempo", beatHTML(), "explore")}
        ${fold("Train your ear", earHTML(), "explore")}
      </div>
    </div>`;
  $("#explore").onclick = onTap;
  // The section stays open on coming back from something in it.
  const folds = [...document.querySelectorAll("#explore .fold")];
  if (folds[opened]) folds[opened].open = true;
  folds.forEach((each, i) => {
    each.ontoggle = () => {
      if (each.open) opened = i;
      else if (opened === i) opened = -1;
    };
  });
}
