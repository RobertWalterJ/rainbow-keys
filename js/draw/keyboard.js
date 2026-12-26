/** The on-screen keys, bars of the xylophone or keys of the kalimba: touch, mouse and screen-reader presses. */
import { cv, nameOf, isBlack, instrument } from "../music/pitch.js";
import { leftToRight } from "../data/instruments.js";

function whiteKey(midi) {
  const name = nameOf(midi);
  return `<button class="k" data-m="${midi}" style="${cv(midi)}" aria-label="${name}"><span>${name}</span></button>`;
}

/** A black key straddles the edge after the white key at `index`. */
function blackKey(midi, index, whiteWidth) {
  const name = nameOf(midi);
  const width = whiteWidth * 0.58;
  const left = whiteWidth * (index + 1) - whiteWidth * 0.29;
  return `<button class="bk" data-m="${midi}" style="width:${width}%;left:${left}%" aria-label="${name}"><span>${name}</span></button>`;
}

/** A bar of the xylophone. The low ones are the longest. */
function toneBar(midi, index, bars) {
  const length = 100 - (38 * index) / Math.max(7, bars.length - 1);
  const name = nameOf(midi);
  return `<button class="k tone" data-m="${midi}" style="${cv(midi)};height:${length}%" aria-label="${name}"><span>${name}</span></button>`;
}

/** A metal key of the kalimba, longest in the middle, with its number: 1 is C, and a dot above is an octave up. */
function tine(midi, toy) {
  const rank = toy.keys.indexOf(midi);
  const length = 100 - (52 * rank) / (toy.keys.length - 1);
  const number = `${"·".repeat(Math.floor(midi / 12) - 5)}<br>${(rank % 7) + 1}`;
  const name = nameOf(midi);
  return `<button class="k tine" data-m="${midi}" style="${cv(midi)};height:${length}%" aria-label="${name}"><span>${name}<small>${number}</small></span></button>`;
}

function keysHTML(whites, toy) {
  if (toy.id === "kalimba") return whites.map((midi) => tine(midi, toy)).join("");
  if (toy.id === "xylophone") return whites.map(toneBar).join("");
  const whiteWidth = 100 / whites.length; // percent
  const whiteKeys = whites.map(whiteKey).join("");
  const blackKeys = whites
    .slice(0, -1)
    .map((midi, i) => (isBlack(midi + 1) ? blackKey(midi + 1, i, whiteWidth) : ""))
    .join("");
  return whiteKeys + blackKeys;
}

/**
 * Builds a keyboard from `low` to `high` inside `element`.
 * `onKey(midi)` is called for every key press. `toy` is the instrument to draw.
 *
 * @returns {{hint: Function, flash: Function, hold: Function, no: Function}}
 *   hint(midi) marks the key to play (0 clears), flash(midi, ms) shows it pressed,
 *   hold(midi, ms) shows it pressed and draining for as long as it should be held (0 lets go),
 *   no(midi) shakes a wrong key.
 */
export function keyboard(element, low, high, onKey, toy = instrument) {
  const whites = leftToRight(toy).filter((midi) => midi >= low && midi <= high);
  element.className = `keys ${toy.id}`;
  element.setAttribute("role", "group");
  element.setAttribute("aria-label", `${toy.title} keys`);
  element.innerHTML = keysHTML(whites, toy);

  const keyFor = (midi) => element.querySelector(`[data-m="${midi}"]`);
  const held = new Map(); // pointer id -> midi
  let draining = null; // the light in the key that is being held

  // Looked up by position, so that a finger can slide from key to key.
  const keyUnder = (event) => {
    const under = document.elementFromPoint(event.clientX, event.clientY);
    return Number(under?.closest?.("[data-m]")?.dataset.m || 0);
  };

  const lift = (pointer) => {
    const midi = held.get(pointer);
    held.delete(pointer);
    const stillHeld = [...held.values()].includes(midi);
    if (midi && !stillHeld) keyFor(midi)?.classList.remove("down");
  };

  const press = (pointer, midi) => {
    if (held.get(pointer) === midi) return;
    lift(pointer);
    if (!midi) return;
    held.set(pointer, midi);
    keyFor(midi)?.classList.add("down");
    navigator.vibrate?.(8);
    onKey(midi);
  };

  element.onpointerdown = (event) => {
    event.preventDefault();
    if (event.target.hasPointerCapture?.(event.pointerId)) {
      event.target.releasePointerCapture(event.pointerId);
    }
    press(event.pointerId, keyUnder(event));
  };
  element.onpointermove = (event) => {
    if (held.has(event.pointerId)) press(event.pointerId, keyUnder(event));
  };
  element.onpointerup = element.onpointercancel = element.onpointerleave = (event) => lift(event.pointerId);
  // A click with no pointer behind it comes from the keyboard or a screen reader.
  element.onclick = (event) => {
    if (event.detail !== 0) return;
    const midi = Number(event.target.closest("[data-m]")?.dataset.m);
    if (midi) onKey(midi);
  };

  return {
    hint(midi) {
      element.querySelectorAll(".hint").forEach((key) => key.classList.remove("hint"));
      if (midi) keyFor(midi)?.classList.add("hint");
    },
    flash(midi, ms = 200) {
      const key = keyFor(midi);
      if (!key) return;
      key.classList.add("down");
      setTimeout(() => key.classList.remove("down"), ms);
    },
    hold(midi, ms) {
      draining?.parentElement?.classList.remove("down");
      draining?.remove();
      draining = null;
      const key = midi && keyFor(midi);
      if (!key) return;
      const light = document.createElement("i");
      light.className = "drain";
      key.append(light);
      key.classList.add("down");
      draining = light;
      light.animate([{ height: "100%" }, { height: "0%" }], ms).onfinish = () => {
        if (draining === light) this.hold(0);
      };
    },
    no(midi) {
      const key = keyFor(midi);
      if (!key) return;
      key.classList.remove("no");
      void key.offsetWidth; // forces a reflow so the animation starts again
      key.classList.add("no");
    },
  };
}
