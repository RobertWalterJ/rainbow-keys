/** Home: a playable copy of the toy, and the page for choosing a toy and its sound. */
import { littleOnes } from "./little.js";
import { $, $$, esc, view, I, calm, show, close, bar } from "../ui.js";
import { input, toggleMic, micBtn } from "../input.js";
import { nextAct, actName } from "../progress.js";
import { go, nameToyTab } from "../tabs.js";
import { Sound } from "../audio/sound.js";
import { INSTRUMENTS } from "../data/instruments.js";
import { instrument, useInstrument } from "../music/pitch.js";
import { ontoToy } from "../audio/hearing.js";
import { state, save } from "../state.js";
import { lidSVG, lightLid } from "../draw/lid.js";
import { starFriend } from "../draw/stars.js";
import { keyboard } from "../draw/keyboard.js";
import { installBtn } from "../install.js";
import { runAct } from "./games.js";

// The height of each key in the little pictures of the toys, in percent.
const PICTURES = {
  piano: [100, 100, 100, 100, 100],
  xylophone: [100, 94, 88, 82, 76, 70, 64, 58],
  kalimba: [45, 60, 80, 100, 90, 70, 52],
};

/** A small drawing of a toy, for choosing without reading. */
function pictureHTML({ id, colours }) {
  const paint = Object.values(colours);
  const bars = PICTURES[id].map((height, i) => `<i style="--c:${paint[i][0]};height:${height}%"></i>`);
  return `<span class="mini ${id}">${bars.join("")}</span>`;
}

function chooseToy(id) {
  useInstrument(id);
  Sound.voice = instrument.voice;
  state.instrument = id;
  save();
  nameToyTab();
  close();
  pianoScreen();
  Sound.note(72);
}

/** The page for choosing the toy, and the sound that the app makes. */
function toysPage() {
  const toys = Object.values(INSTRUMENTS).map(
    (toy) =>
      `<button data-toy="${toy.id}" aria-pressed="${toy.id === instrument.id}">${pictureHTML(toy)}${toy.title}</button>`,
  );
  const sounds = Sound.voices.map(
    (voice) =>
      `<button class="pill" data-v="${voice}" aria-pressed="${voice === Sound.voice}">${voice}</button>`,
  );
  show(`${bar("My toy")}<div class="toys"><div class="pick" role="group" aria-label="Which toy?">${toys.join("")}</div>
    <h3>Sound of the app</h3><div class="rowf sounds" role="group" aria-label="Sound">${sounds.join("")}</div></div>`);
  $("#x").onclick = close;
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

export function pianoScreen() {
  const nx = nextAct();
  const next = nx ? esc(actName(nx.st.acts[nx.i])) : "Pick any song";
  view.innerHTML = `<div class="home"><header><h1>Rainbow Keys</h1><div class="rowf homeact">${installBtn()}${micBtn()}<button class="pill" id="toys" aria-label="My toy: ${instrument.title}" title="My toy">${pictureHTML(instrument)}<span class="wide">Change toy</span></button></div></header>${toyHTML()}
    <div class="doors"><button class="ldoor" id="little">${starFriend("awake", "#fff36b")}<b>Little ones</b></button>
    <button class="ldoor next" id="next">${I.play}<span><b>${nx ? "Start" : "Songs"}</b><small>${next}</small></span></button></div></div>`;
  const root = $(".home"),
    kb = keyboard($("#hk"), instrument.keys[0], instrument.keys.at(-1), (m) => {
      Sound.note(m);
      lightLid(root, m);
    });
  input.onNote = (m, mic) => {
    if (mic) m = ontoToy(m, instrument);
    else Sound.note(m);
    lightLid(root, m);
    kb.flash(m);
  };
  $("#toys").onclick = toysPage;
  $("#little").onclick = littleOnes;
  $("#mic")?.addEventListener("click", (e) => toggleMic(e.currentTarget));
  $("#next").onclick = () => (nx ? runAct(nx.st, nx.i) : go("songs"));
  if (!calm && instrument.id === "piano")
    [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84].forEach((m, i) =>
      setTimeout(() => root.isConnected && lightLid(root, m), 250 + i * 55),
    );
}
