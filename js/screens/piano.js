/** Home: a playable copy of the toy, and the choice of toys. */
import { littleOnes } from "./little.js";
import { $, $$, esc, view, I, calm } from "../ui.js";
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

/** The switch between toys: a small picture of each, for choosing without reading, over its name. */
const picker = () =>
  `<div class="pick" role="group" aria-label="Which toy?">${Object.values(INSTRUMENTS)
    .map(({ id, title, colours }) => {
      const paint = Object.values(colours);
      const bars = PICTURES[id]
        .map((height, i) => `<i style="--c:${paint[i][0]};height:${height}%"></i>`)
        .join("");
      return `<button class="${id}" data-toy="${id}" aria-pressed="${id === instrument.id}"><span>${bars}</span>${title}</button>`;
    })
    .join("")}</div>`;

function chooseToy(id) {
  useInstrument(id);
  Sound.voice = instrument.voice;
  state.instrument = id;
  save();
  nameToyTab();
  pianoScreen();
  Sound.note(72);
}

const soundsHTML = () =>
  `<div class="sounds" role="group" aria-label="Sound">${Sound.voices.map((v) => `<button data-v="${v}" aria-pressed="${v === Sound.voice}">${v}</button>`).join("")}</div>`;

/** The toy itself: the piano under its lid, the xylophone on its wheels, or the kalimba with its sound hole. */
const toyHTML = () =>
  instrument.id === "piano"
    ? `<div class="toy">${lidSVG()}<div class="body">${soundsHTML()}<div id="hk"></div></div></div>`
    : `<div class="toy ${instrument.id}toy"><div class="frame"><div id="hk"></div></div></div>`;

export function pianoScreen() {
  const nx = nextAct();
  view.innerHTML = `<div class="home"><header><h1>Rainbow Keys</h1><div class="rowf homeact">${micBtn()}${installBtn()}</div>${picker()}</header>${toyHTML()}
    <button class="ldoor" id="little">${starFriend("awake", "#fff36b")}<span><b>Little ones</b>One to three years old</span></button>
    <div class="next">${nx ? `<div><span class="soft sm">Up next: ${nx.st.t}</span><b>${esc(actName(nx.st.acts[nx.i]))}</b></div><button class="btn go" id="goNext">${I.play}Start</button>` : `<div><span class="soft sm">Every stage finished</span><b>Pick any song</b></div><button class="btn go" id="goSongs">Songs</button>`}</div></div>`;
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
  $(".pick").onclick = (e) => {
    const toy = e.target.closest("[data-toy]")?.dataset.toy;
    if (toy && toy !== instrument.id) chooseToy(toy);
  };
  $(".sounds")?.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    Sound.voice = b.dataset.v;
    $$(".sounds button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    Sound.note(72);
  });
  $("#little").onclick = littleOnes;
  $("#mic")?.addEventListener("click", (e) => toggleMic(e.currentTarget));
  $("#goNext")?.addEventListener("click", () => runAct(nx.st, nx.i));
  $("#goSongs")?.addEventListener("click", () => go("songs"));
  if (!calm && instrument.id === "piano")
    [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84].forEach((m, i) =>
      setTimeout(() => root.isConnected && lightLid(root, m), 250 + i * 55),
    );
}
