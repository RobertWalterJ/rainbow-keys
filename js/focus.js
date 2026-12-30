/**
 * One place to look at a time.
 *
 * Every full-screen page says where the eyes belong, and the app behaves to match:
 *
 * - "screen":   reading or choosing. The microphone is off, and the phone may go to sleep as usual.
 * - "toy":      hands on the real keys. The phone stays awake. Once the app is listening, everything but the
 *               music tucks away, so that the screen is a page of music and not a second toy.
 * - "together": the grown-up and the child. The screen is a prompt to read once and put down. No sound, no
 *               movement, no messages, and the phone may go to sleep.
 *
 * A page that does not say is a mistake, so it stops with an error.
 */
const PLACES = ["screen", "toy", "together"];

let wake = null; // the promise of the lock that keeps the phone awake
let place = "screen";

export const focus = () => place;

function release() {
  wake?.then((lock) => lock?.release()).catch(() => {});
  wake = null;
}

function hold() {
  release();
  wake = navigator.wakeLock?.request("screen").catch(() => null) ?? null;
}

/** Moves the attention to one place. */
export function focusOn(next, page) {
  if (!PLACES.includes(next)) throw Error(`Say where the eyes belong on this page: ${PLACES.join(", ")}.`);
  place = next;
  page.dataset.focus = next;
  if (next === "toy") hold();
  else release();
}

// The browser lets go of the lock whenever the app is out of sight.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && place === "toy") hold();
});
