/** Shared interface pieces: icons, messages, confetti and the full-screen layer. */
import { COL } from "./music/pitch.js";
import { STAR } from "./draw/stars.js";
import { Sound } from "./audio/sound.js";
import { input, toggleMic } from "./input.js";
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
let party = 0;
export function confetti() {
  if (calm) return;
  const me = ++party;
  const c = $("#confetti"),
    x = c.getContext("2d");
  c.width = innerWidth;
  c.height = innerHeight;
  const cols = Object.values(COL);
  const p = Array.from({ length: 90 }, (_, i) => ({
      x: c.width / 2,
      y: c.height * 0.45,
      a: Math.random() * 6.3,
      v: 3 + Math.random() * 11,
      r: 5 + Math.random() * 9,
      c: cols[i % 7],
      s: Math.random() * 0.3 - 0.15,
    })),
    path = new Path2D(STAR);
  let f = 0;
  (function go() {
    x.clearRect(0, 0, c.width, c.height);
    if (f++ > 110 || me !== party) return;
    for (const q of p) {
      q.x += Math.cos(q.a) * q.v;
      q.y += Math.sin(q.a) * q.v + f * 0.09;
      q.v *= 0.97;
      x.save();
      x.translate(q.x, q.y);
      x.rotate(f * q.s);
      x.scale(q.r / 10, q.r / 10);
      x.globalAlpha = Math.min(1, (112 - f) / 30);
      x.fillStyle = q.c;
      x.fill(path);
      x.restore();
    }
    requestAnimationFrame(go);
  })();
}

/* ---- full-screen layer ---- */
let wake = null;
let onClose = null;
export const whenClosed = (fn) => {
  onClose = fn;
};
export function show(html) {
  party++;
  over.classList.remove("full");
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
  $("#mic")?.addEventListener("click", (e) => toggleMic(e.currentTarget));
}
export function close() {
  party++;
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
