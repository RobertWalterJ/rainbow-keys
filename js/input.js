/** Notes from the screen, the computer keyboard and the microphone all arrive at input.onNote. */
import { Sound } from "./audio/sound.js";
import { toast } from "./ui.js";
import { state, save } from "./state.js";

export const input = { onNote: null, hear: null };
export const same = (a, b, mic) => (mic ? (a - b) % 12 === 0 : a === b);
/** Keeps the choice, so that the little ones' games can listen again without another button. */
function remember(listening) {
  state.listening = listening;
  save();
}

/** Starts the microphone. Rejects if the browser says no. */
export function startListening() {
  return Sound.listen((midi, exact) => {
    input.hear?.(exact);
    input.onNote?.(midi, true);
  });
}

export async function toggleMic(btn) {
  if (Sound.mic) {
    Sound.mic.stop();
    remember(false);
    btn.setAttribute("aria-pressed", false);
    return;
  }
  try {
    await startListening();
    remember(true);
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

/** True when this browser can take notes from a digital piano (USB or Bluetooth MIDI). */
export const canUseMidi = () => Boolean(navigator.requestMIDIAccess) && window.top === window;

/** Listens to every connected MIDI keyboard. Resolves to how many there are. */
export async function connectMidi() {
  const access = await navigator.requestMIDIAccess();
  const NOTE_ON = 0x90;
  const hearKey = ({ data: [status, midi, strength] }) => {
    if ((status & 0xf0) === NOTE_ON && strength > 0) input.onNote?.(midi, true);
  };
  const connect = () => {
    for (const keyboard of access.inputs.values()) keyboard.onmidimessage = hearKey;
  };
  connect();
  access.onstatechange = connect; // one plugged in later works too
  return access.inputs.size;
}

const PC = "awsedftgyhujkolp;";
export const computerKey = (key) => {
  const i = PC.indexOf(key.toLowerCase());
  if (i >= 0) input.onNote?.(60 + i);
};
