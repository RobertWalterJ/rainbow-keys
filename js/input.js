/** Notes from the screen, the computer keyboard and the microphone all arrive at input.onNote. */
import { Sound } from "./audio/sound.js";
import { toast } from "./ui.js";

export const input = { onNote: null, hear: null };
export const same = (a, b, mic) => (mic ? (a - b) % 12 === 0 : a === b);
export async function toggleMic(btn) {
  if (Sound.mic) {
    Sound.mic.stop();
    btn.setAttribute("aria-pressed", false);
    return;
  }
  try {
    await Sound.listen((m, raw) => {
      input.hear?.(raw);
      input.onNote?.(m, true);
    });
    btn.setAttribute("aria-pressed", true);
    toast("Listening. Use the piano sound on the toy, with the phone close by.");
  } catch {
    toast("The microphone is blocked. Allow it in the browser settings for this site.");
  }
}
export const micBtn = () =>
  Sound.canListen()
    ? `<button class="pill" id="mic" aria-pressed="${!!Sound.mic}">Hear my piano</button>`
    : "";

const PC = "awsedftgyhujkolp;";
export const computerKey = (key) => {
  const i = PC.indexOf(key.toLowerCase());
  if (i >= 0) input.onNote?.(60 + i);
};
