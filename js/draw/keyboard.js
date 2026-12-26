/** The on-screen piano keyboard: touch, mouse and screen-reader presses. */
import { WHITES, cv, nameOf, isBlack } from "../music/pitch.js";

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

function keysHTML(whites) {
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
 * `onKey(midi)` is called for every key press.
 *
 * @returns {{hint: Function, flash: Function, no: Function}}
 *   hint(midi) marks the key to play (0 clears), flash(midi, ms) shows it pressed,
 *   no(midi) shakes a wrong key.
 */
export function keyboard(element, low, high, onKey) {
  const whites = WHITES.filter((midi) => midi >= low && midi <= high);
  element.className = "keys";
  element.setAttribute("role", "group");
  element.setAttribute("aria-label", "Piano keys");
  element.innerHTML = keysHTML(whites);

  const keyFor = (midi) => element.querySelector(`[data-m="${midi}"]`);
  const held = new Map(); // pointer id -> midi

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
    no(midi) {
      const key = keyFor(midi);
      if (!key) return;
      key.classList.remove("no");
      void key.offsetWidth; // forces a reflow so the animation starts again
      key.classList.add("no");
    },
  };
}
