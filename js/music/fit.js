import { LOW, HIGH, isBlack } from "./pitch.js";
// Move a tune to the best spot on 25 keys: in range first, then few black keys, then the lower octave.
export function fitToPiano(song) {
  const ms = song.notes.filter((n) => n.m !== null).map((n) => n.m);
  let best = null;
  for (let s = -60; s <= 60; s++) {
    let c = s % 12 ? 0.02 * ms.length + 0.5 : 0,
      out = 0,
      bl = 0;
    for (const m of ms) {
      const x = m + s;
      if (x < LOW || x > HIGH) {
        c += 8;
        out++;
      }
      if (isBlack(x)) {
        c += 1;
        bl++;
      }
      c += Math.max(0, x - 72) * 0.012;
    }
    if (!best || c < best.c - 1e-9) best = { c, s, out, bl };
  }
  const fold = (m) => {
    while (m < LOW) m += 12;
    while (m > HIGH) m -= 12;
    return m;
  };
  return {
    ...song,
    notes: song.notes.map((n) => ({ ...n, m: n.m === null ? null : fold(n.m + best.s) })),
    fit: { shift: best.s, folded: best.out, black: best.bl },
  };
}
