/** Matches the microphone to the toy's tuning. */
import { state as S, save } from "../state.js";
import { $, toast, show, close, bar, whenClosed } from "../ui.js";
import { input } from "../input.js";
import { Sound } from "../audio/sound.js";
import { cv } from "../music/pitch.js";

export function tuner() {
  show(
    `${bar("Match your piano")}<div></div><div class="game"><div class="card" style="${cv(60)}">C</div><h2 id="msg">Set the toy to its piano sound, then press any red C three times</h2></div><div></div><div class="dock"><button class="btn" id="zero">Use standard tuning</button></div>`,
  );
  const heard = [];
  input.hear = (raw) => {
    let d = (((raw % 12) + 18) % 12) - 6;
    heard.push(d);
    if (heard.length >= 3) {
      const m = heard.slice(-3).sort((a, b) => a - b);
      if (m[2] - m[0] < 0.5) {
        S.tune = +m[1].toFixed(2);
        save();
        input.hear = null;
        Sound.win();
        close();
        toast("Matched. The app now knows your piano.");
      }
    }
  };
  S.tune = 0;
  Sound.mic?.stop();
  Sound.listen((m, raw) => input.hear?.(raw)).catch(() => {
    $("#msg").textContent = "The microphone is blocked. Allow it in the browser settings for this site.";
  });
  whenClosed(() => {
    input.hear = null;
  });
  $("#zero").onclick = () => {
    S.tune = 0;
    save();
    close();
  };
}
