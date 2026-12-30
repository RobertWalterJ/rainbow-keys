/** Teaches the microphone how the toy really sounds: one C is enough for the piano, every key for the others. */
import { state as S, save } from "../state.js";
import { $, toast, show, close, bar, whenClosed } from "../ui.js";
import { input } from "../input.js";
import { Sound } from "../audio/sound.js";
import { keyboard } from "../draw/keyboard.js";
import { cv, nameOf, colourWord, instrument } from "../music/pitch.js";

const BLOCKED =
  "The app may not use the microphone yet. Allow it for this site in your browser settings, then come back here.";
const SAME = 0.4; // two strikes this close, in semitones, are the same bar

/** Asks for each key twice, from the longest to the shortest, and remembers its pitch. */
function teachKeys() {
  const { keys, id, part } = instrument;
  const learned = [];
  let strikes = [];
  let isOpen = true;
  show(
    `${bar(`Teach the app your ${instrument.name}`)}<div></div><div class="game"><div class="dots" id="d"></div><div class="card" id="which"></div><h2 id="msg" aria-live="polite"></h2></div><div class="kwrap"><div id="kb" style="--kh:min(26vh,190px)"></div></div><div class="dock"><div class="rowf" style="justify-content:center"><button class="btn" id="back">One back</button><button class="btn" id="zero">Forget and stop</button></div></div>`,
    "toy",
  );
  const picture = keyboard($("#kb"), keys[0], keys.at(-1), () => {});
  // The kalimba is not painted, so its keys go by letter only.
  const describe = (midi) =>
    id === "xylophone"
      ? `the ${colourWord(midi)} bar, ${nameOf(midi)},`
      : `the next longest ${part}, ${nameOf(midi)},`;

  const ask = (words) => {
    const midi = keys[learned.length];
    $("#d").innerHTML = keys.map((_, i) => `<i class="${i < learned.length ? "y" : ""}"></i>`).join("");
    $("#which").style.cssText = cv(midi);
    $("#which").textContent = nameOf(midi);
    $("#msg").textContent =
      words ||
      (learned.length ? `Now ${describe(midi)} twice` : `Play the longest ${part} twice, and let it ring`);
    $("#back").disabled = !learned.length;
    picture.hint(midi);
  };

  const finish = () => {
    S.taught = { ...S.taught, [id]: learned };
    save();
    Sound.win();
    close();
    toast(`Done. The app now knows your ${instrument.name}.`);
  };

  const hear = (pitch) => {
    if (!isOpen) return;
    const agrees = strikes.findLast((earlier) => Math.abs(earlier - pitch) < SAME);
    if (learned.some((other) => Math.abs(other - pitch) < SAME)) {
      ask(`That one is done already. Find ${describe(keys[learned.length]).replace(/,$/, "")}`);
      return;
    }
    if (agrees === undefined) {
      strikes.push(pitch);
      ask(`Good. Once more, the same ${part}`);
      return;
    }
    picture.flash(keys[learned.length], 400);
    learned.push(Number(((agrees + pitch) / 2).toFixed(2)));
    strikes = [];
    if (learned.length === keys.length) finish();
    else ask();
  };

  whenClosed(() => {
    isOpen = false;
    Sound.stopListening();
  });
  $("#back").onclick = () => {
    learned.pop();
    strikes = [];
    ask();
  };
  $("#zero").onclick = () => {
    delete S.taught?.[id];
    save();
    close();
  };
  ask();
  // Any pitch at all will do here: the point is to find out what the keys sound like.
  Sound.listen((_, pitch) => hear(pitch), {
    nearest: Math.round,
    range: () => instrument.range,
    softest: () => instrument.softest,
  }).catch(() => isOpen && ($("#msg").textContent = BLOCKED));
}

/** Opens the right lesson for the toy being played. */
export const tuner = () => (instrument.id === "piano" ? matchPiano() : teachKeys());

function matchPiano() {
  show(
    `${bar("Match your piano")}<div></div><div class="game"><div class="card" style="${cv(60)}">C</div><h2 id="msg">Set the toy to its piano sound. Then press any red C three times, and let each one ring.</h2></div><div></div><div class="dock"><button class="btn" id="zero">Use standard tuning</button></div>`,
    "toy",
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
  // Listens without the tuning that was matched before, and keeps that one until a new one is found.
  Sound.listen((_, raw) => input.hear?.(raw)).catch(() => {
    if (input.hear) $("#msg").textContent = BLOCKED;
  });
  whenClosed(() => {
    input.hear = null;
    Sound.stopListening();
  });
  $("#zero").onclick = () => {
    S.tune = 0;
    save();
    close();
  };
}
