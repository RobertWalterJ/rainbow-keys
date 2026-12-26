/** Shared interface pieces: icons, messages, confetti and the full-screen layer. */
import confettiLibrary from "../vendor/canvas-confetti/confetti.js";
import { instrument } from "./music/pitch.js";
import { STAR } from "./draw/stars.js";
import { Sound } from "./audio/sound.js";
import { input, toggleMic, startListening } from "./input.js";
import { state } from "./state.js";
import { refresh } from "./tabs.js";

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
export const view = $("#view");
export const over = $("#over");
export const I = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.500v15l12-7.500Z"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><path d="M6 6h12v12H6Z"/></svg>',
  hand: '<svg viewBox="-12 -12 24 24"><path d="' + STAR + '"/></svg>',
  ear: '<svg viewBox="0 0 24 24"><path d="M5 9v6h4l5 4V5L9 9Zm12-1a5 5 0 0 1 0 8"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Zm-6 8a6 6 0 0 0 12 0m-6 6v4"/></svg>',
};
let toastT;
export const toast = (t) => {
  const e = $("#toast");
  e.textContent = t;
  e.classList.add("on");
  clearTimeout(toastT);
  toastT = setTimeout(() => e.classList.remove("on"), 1800 + t.length * 45);
};
export const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
export const shuffle = (a) => {
  a = [...a];
  for (let i = a.length; i > 1;) {
    const j = (Math.random() * i--) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
let starShape;
/** A burst of stars in the key colours. */
export function confetti() {
  if (calm) return;
  starShape ??= confettiLibrary.shapeFromPath({ path: STAR });
  confettiLibrary({
    particleCount: 90,
    spread: 360,
    startVelocity: 30,
    ticks: 110,
    scalar: 1.7,
    origin: { y: 0.45 },
    colors: Object.values(instrument.colours).map(([colour]) => colour),
    shapes: [starShape],
    zIndex: 8,
    disableForReducedMotion: true,
  });
}

/* ---- full-screen layer ---- */
let wake = null;
let onClose = null;
export const whenClosed = (fn) => {
  onClose = fn;
};
export function show(html) {
  confettiLibrary.reset();
  over.classList.remove("full", "tucked");
  $("#toast").classList.remove("on");
  onClose?.();
  onClose = null;
  input.onNote = null;
  over.innerHTML = html;
  over.hidden = false;
  $("#app").inert = true;
  navigator.wakeLock
    ?.request("screen")
    .then((w) => (wake = w))
    .catch(() => {});
  const b = $("#x");
  if (b) {
    b.onclick = close;
    b.focus({ preventScroll: true });
  }
  const micButton = $("#mic");
  micButton?.addEventListener("click", (e) => toggleMic(e.currentTarget));
  // Listening was on last time, so carry on without another tap.
  if (micButton && state.listening && !Sound.mic) {
    startListening().then(
      () =>
        micButton.isConnected
          ? micButton.setAttribute("aria-pressed", true)
          : over.hidden && Sound.mic?.stop(),
      () => {},
    );
  }
}
export function close() {
  confettiLibrary.reset();
  if (history.state === "o" && window.top === window) history.back();
  onClose?.();
  onClose = null;
  over.hidden = true;
  over.innerHTML = "";
  $("#app").inert = false;
  wake?.release?.().catch?.(() => {});
  if (Sound.mic) Sound.mic.stop();
  const y = view.scrollTop;
  refresh();
  view.scrollTop = y;
}
export const bar = (t, extra = "") =>
  `<div class="bar"><button class="ico" id="x" aria-label="Close">${I.back}</button><h2>${esc(t)}</h2>${extra}</div>`;

/** A section that opens with a tap. Those with the same `group` close each other. */
export const fold = (title, body, group) =>
  `<details class="fold" name="${group}"><summary>${title}</summary><div>${body}</div></details>`;
