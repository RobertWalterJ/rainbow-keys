/**
 * Notes, names and colours for the 25-key piano.
 * Pitches are MIDI note numbers. The lowest key is written as middle C (60) and the highest as 84.
 */
export const LOW = 60;
export const HIGH = 84;
export const isBlack = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
export const COL = {
  C: "#d8323f",
  D: "#f2894a",
  E: "#fbcb1d",
  F: "#5aa23a",
  G: "#49b1e6",
  A: "#7c55b3",
  B: "#e066b3",
};
export const ONC = {
  C: "#fff",
  D: "#2b1204",
  E: "#2b2204",
  F: "#071c00",
  G: "#04202f",
  A: "#fff",
  B: "#2d0420",
};
export const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
export const nameOf = (m, fl) => (fl ? FLAT : SHARP)[((m % 12) + 12) % 12];
export const colOf = (m) => (isBlack(m) ? "#1b1f20" : COL[nameOf(m)]);
export const onOf = (m) => (isBlack(m) ? "#fff" : ONC[nameOf(m)]);
export const cv = (m) => `--c:${colOf(m)};--on:${onOf(m)}`;
export const WHITES = Array.from({ length: 25 }, (_, i) => LOW + i).filter((m) => !isBlack(m));
