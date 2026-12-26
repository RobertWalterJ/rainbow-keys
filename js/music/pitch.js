/**
 * Notes, names and colours.
 * Pitches are MIDI note numbers. The lowest key is written as middle C (60) and the highest as 84.
 */
import { INSTRUMENTS } from "../data/instruments.js";

export const LOW = 60;
export const HIGH = 84;
export const isBlack = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
export const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
export const nameOf = (m, fl) => (fl ? FLAT : SHARP)[((m % 12) + 12) % 12];

/** The toy being played. Colours follow it; LOW, HIGH and WHITES are always the piano's. */
export let instrument = INSTRUMENTS.piano;
export function useInstrument(id) {
  instrument = INSTRUMENTS[id] || INSTRUMENTS.piano;
}

function paint(m) {
  const { colours } = instrument;
  return (m >= 72 && colours[nameOf(m) + "'"]) || colours[nameOf(m)];
}
export const colOf = (m) => (isBlack(m) ? "#1b1f20" : paint(m)[0]);
export const onOf = (m) => (isBlack(m) ? "#fff" : paint(m)[1]);
/** The colour of a key as a word to say. */
export const colourWord = (m) => (isBlack(m) ? "black" : paint(m)[2]);
export const cv = (m) => `--c:${colOf(m)};--on:${onOf(m)}`;
export const WHITES = Array.from({ length: 25 }, (_, i) => LOW + i).filter((m) => !isBlack(m));
