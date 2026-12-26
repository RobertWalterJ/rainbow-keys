/** Home: a playable copy of the toy. */
import { littleOnes } from "./little.js";
import { $, $$, esc, view, I, calm } from "../ui.js";
import { input, toggleMic, micBtn } from "../input.js";
import { nextAct, actName } from "../progress.js";
import { go } from "../tabs.js";
import { Sound } from "../audio/sound.js";
import { LOW, HIGH } from "../music/pitch.js";
import { lidSVG, lightLid } from "../draw/lid.js";
import { starFriend } from "../draw/stars.js";
import { keyboard } from "../draw/keyboard.js";
import { installBtn } from "../install.js";
import { runAct } from "./games.js";

export function pianoScreen() {
  const nx = nextAct();
  view.innerHTML = `<div class="home"><header><h1>Rainbow Keys</h1><div class="rowf homeact">${micBtn()}${installBtn()}</div></header><div class="toy">${lidSVG()}<div class="body"><div class="sounds" role="group" aria-label="Sound">${Sound.voices.map((v) => `<button data-v="${v}" aria-pressed="${v === Sound.voice}">${v}</button>`).join("")}</div><div id="hk"></div></div></div>
    <button class="ldoor" id="little">${starFriend("awake", "#fff36b")}<span><b>Little ones</b>One to three years old</span></button>
    <div class="next">${nx ? `<div><span class="soft sm">Up next: ${nx.st.t}</span><b>${esc(actName(nx.st.acts[nx.i]))}</b></div><button class="btn go" id="goNext">${I.play}Start</button>` : `<div><span class="soft sm">Every stage finished</span><b>Pick any song</b></div><button class="btn go" id="goSongs">Songs</button>`}</div></div>`;
  const root = $(".home"),
    kb = keyboard($("#hk"), LOW, HIGH, (m) => {
      Sound.note(m);
      lightLid(root, m);
    });
  input.onNote = (m, mic) => {
    if (mic) {
      while (m < LOW) m += 12;
      while (m > HIGH) m -= 12;
    } else Sound.note(m);
    lightLid(root, m);
    kb.flash(m);
  };
  $(".sounds").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    Sound.voice = b.dataset.v;
    $$(".sounds button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    Sound.note(72);
  };
  $("#little").onclick = littleOnes;
  $("#mic")?.addEventListener("click", (e) => toggleMic(e.currentTarget));
  $("#goNext")?.addEventListener("click", () => runAct(nx.st, nx.i));
  $("#goSongs")?.addEventListener("click", () => go("songs"));
  if (!calm)
    [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84].forEach((m, i) =>
      setTimeout(() => root.isConnected && lightLid(root, m), 250 + i * 55),
    );
}
