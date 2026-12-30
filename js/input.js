/** Notes from the screen, the computer keyboard and the microphone all arrive at input.onNote. */
import { Sound } from "./audio/sound.js";
import { toast } from "./ui.js";
import { state, save } from "./state.js";
import { instrument } from "./music/pitch.js";
import { focus } from "./focus.js";
import { expected, nearestNote, nearestBar } from "./audio/hearing.js";

export const input = { onNote: null, hear: null };

/** What the app was taught about this toy (see screens/tuner.js), unless it cannot be right for it. */
function taught() {
  const pitches = state.taught?.[instrument.id];
  const [low, high] = instrument.range || [];
  return pitches?.every((pitch) => pitch > low && pitch < high) ? pitches : null;
}

/** How each bar or key sounds: as it was taught, or as it should. Null for the piano. */
const barPitches = () => (instrument.range ? taught() || expected(instrument) : null);

/** Whether two notes match. On the piano, the microphone is only sure of the note's name, not its octave. */
export const same = (a, b, mic) => (mic && !barPitches() ? (a - b) % 12 === 0 : a === b);

const hearing = {
  nearest(pitch) {
    const bars = barPitches();
    return bars ? nearestBar(pitch, bars, instrument.keys) : nearestNote(pitch, state.tune);
  },
  range: () => instrument.range,
  softest: () => instrument.softest,
};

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
  }, hearing);
}

/** The Hear me button. */
export async function toggleMic() {
  if (Sound.starting) return; // a double tap must not ask twice
  if (Sound.mic) {
    Sound.stopListening();
    remember(false);
    return;
  }
  try {
    await startListening();
    remember(true);
    const untaught = instrument.range && !taught();
    toast(
      untaught
        ? `Listening. If it mishears, teach it how your ${instrument.name} sounds: Today, then Help.`
        : instrument.listening,
    );
  } catch (error) {
    if (error.name === "AbortError") return; // the page was closed first
    toast(
      "The app may not use the microphone yet. Allow it for this site in your browser settings, then try again.",
    );
  }
}

// The button always tells the truth, whatever turned the microphone on or off.
addEventListener("rainbowkeys:listening", () =>
  document.querySelector("#mic")?.setAttribute("aria-pressed", Boolean(Sound.mic)),
);
addEventListener("rainbowkeys:lost", () => toast("The microphone was disconnected. Tap Hear me to go on."));

// Nothing is heard or hummed while the app is out of sight.
let pausedListening = false;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pausedListening = Boolean(Sound.mic);
    Sound.stopListening();
    if (Sound.humming) Sound.hum(0);
  } else if (pausedListening) {
    pausedListening = false;
    if (focus() === "toy" && state.listening) startListening().catch(() => {});
  }
});

const MIC =
  '<svg class="pic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Zm-6 8a6 6 0 0 0 12 0m-6 6v4"/></svg>';

/** The button that turns the microphone on, so that the app hears the real toy. */
export const micBtn = () =>
  Sound.canListen()
    ? `<button class="pill" id="mic" aria-pressed="${!!Sound.mic}" title="Hear my ${instrument.name}">${MIC}<span class="off">Hear me</span><span class="on">Hearing</span></button>`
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
