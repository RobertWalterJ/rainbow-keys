/** The page for choosing a toy and its sound, and a copy of the toy to play on the screen when the real one is away. */
import { $, $$, show, close, bar } from "../ui.js";
import { setupPage } from "./setup.js";
import { setToys } from "../family.js";
import { input, micBtn } from "../input.js";
import { Sound } from "../audio/sound.js";
import { INSTRUMENTS } from "../data/instruments.js";
import { instrument, useInstrument } from "../music/pitch.js";
import { ontoToy } from "../audio/hearing.js";
import { state, save } from "../state.js";
import { lidSVG, lightLid } from "../draw/lid.js";
import { keyboard } from "../draw/keyboard.js";

// The height of each key in the little pictures of the toys, in percent.
const PICTURES = {
  piano: [100, 100, 100, 100, 100],
  xylophone: [100, 94, 88, 82, 76, 70, 64, 58],
  kalimba: [45, 60, 80, 100, 90, 70, 52],
};

/** A small drawing of a toy, for choosing without reading. */
export function pictureHTML({ id, colours }) {
  const paint = Object.values(colours);
  const bars = PICTURES[id].map((height, i) => `<i style="--c:${paint[i][0]};height:${height}%"></i>`);
  return `<span class="mini ${id}">${bars.join("")}</span>`;
}

export function useToy(id) {
  useInstrument(id);
  Sound.voice = instrument.voice;
  state.instrument = id;
  save();
}

function chooseToy(id) {
  useToy(id);
  if (state.toys.length && !state.toys.includes(id)) setToys([...state.toys, id]); // so it is at home after all
  close();
  Sound.note(72);
}

/** The page for choosing the toy, and the sound that the app makes. */
export function toysPage() {
  const toys = Object.values(INSTRUMENTS).map(
    (toy) =>
      `<button data-toy="${toy.id}" aria-pressed="${toy.id === instrument.id}">${pictureHTML(toy)}${toy.title}</button>`,
  );
  const sounds = Sound.voices.map(
    (voice) =>
      `<button class="pill" data-v="${voice}" aria-pressed="${voice === Sound.voice}">${voice}</button>`,
  );
  show(
    `${bar("My toy")}<div class="toys"><div class="pick" role="group" aria-label="Which toy?">${toys.join("")}</div>
    <h3>Sound of the app</h3><div class="rowf sounds" role="group" aria-label="Sound">${sounds.join("")}</div>
    <button class="quiet" id="family">Your toys and child</button></div>`,
    "screen",
  );
  $("#x").onclick = close;
  $("#family").onclick = setupPage;
  $(".pick").onclick = (event) => {
    const id = event.target.closest("[data-toy]")?.dataset.toy;
    if (id === instrument.id) close();
    else if (id) chooseToy(id);
  };
  $(".sounds").onclick = (event) => {
    const chosen = event.target.closest("button");
    if (!chosen) return;
    Sound.voice = chosen.dataset.v;
    $$(".sounds button").forEach((button) => button.setAttribute("aria-pressed", button === chosen));
    Sound.note(72);
  };
}

/** The toy itself: the piano under its lid, the xylophone on its wheels, or the kalimba with its sound hole. */
const toyHTML = () =>
  instrument.id === "piano"
    ? `<div class="toy">${lidSVG()}<div class="body"><div id="hk"></div></div></div>`
    : `<div class="toy ${instrument.id}toy"><div class="frame"><div id="hk"></div></div></div>`;

/** The toy on the screen. */
export function screenToy() {
  show(`<div class="home">${bar(instrument.title, micBtn())}${toyHTML()}</div>`, "toy");
  const root = $(".home");
  const keys = keyboard($("#hk"), instrument.keys[0], instrument.keys.at(-1), (midi) => {
    Sound.note(midi);
    lightLid(root, midi);
  });
  input.onNote = (played, heard) => {
    const midi = heard ? ontoToy(played, instrument) : played;
    if (!heard) Sound.note(midi);
    lightLid(root, midi);
    keys.flash(midi);
  };
}
