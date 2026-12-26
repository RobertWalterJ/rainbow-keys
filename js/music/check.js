/** Finds bars that do not add up, so that a scanned or hand-written tune can be put right. */

/** Splits notes into bars: at scanned bar lines (`bar: true`) if there are any, or else by counting beats. */
export function splitBars(song) {
  const full = (4 * song.time[0]) / song.time[1];
  const scanned = song.notes.some((note) => note.bar);
  const bars = [];
  let filled = 0;
  song.notes.forEach((note, index) => {
    const startsBar = scanned ? note.bar : filled >= full - 0.01;
    if (!bars.length || (startsBar && index)) {
      bars.push({ from: index, length: 0 });
      filled = !scanned && bars.length === 1 && song.pick ? full - song.pick : 0;
    }
    bars[bars.length - 1].length += note.d;
    filled += note.d;
  });
  return bars;
}

/**
 * Bars that are too long or too short. A short first bar (a pickup) and a short last bar are fine.
 *
 * @returns {{number: number, from: number, extra: number}[]} bar number, its first note, and beats over (or under)
 */
export function barProblems(song) {
  const full = (4 * song.time[0]) / song.time[1];
  const bars = splitBars(song);
  const hasPickup = bars.length > 1 && bars[0].length < full - 0.01;
  const problems = [];
  bars.forEach((bar, index) => {
    const extra = bar.length - full;
    const edge = index === 0 || index === bars.length - 1;
    if (Math.abs(extra) < 0.01 || (edge && extra < 0)) return;
    problems.push({ number: index + (hasPickup ? 0 : 1), from: bar.from, extra });
  });
  return problems;
}

/** Works out the pickup and the phrase marks again after editing. */
export function tidySong(song) {
  const full = (4 * song.time[0]) / song.time[1];
  const bars = splitBars(song);
  const pick = song.notes.some((note) => note.bar)
    ? bars.length > 1 && bars[0].length < full - 0.01
      ? bars[0].length
      : 0
    : song.pick || 0;
  if (!song.notes.some((note) => note.p)) {
    bars.forEach((bar, index) => {
      if (index % 4 === (pick ? 1 : 0)) song.notes[bar.from].p = true;
    });
  }
  if (song.notes.length) song.notes[0].p = true;
  return { ...song, pick };
}

const SMALLEST_GAP = 7; // pixels between staff lines; below this, heads and accidentals blur together

/**
 * Whether a scan is good enough to print names on the page. Wrong names are worse than none, so this is strict:
 * the picture must be large enough, and most bars must hold the same number of beats.
 */
export function canTrust({ bars, gap }) {
  if (gap < SMALLEST_GAP) return false;
  if (bars.length < 4) return true;
  const count = new Map();
  for (const bar of bars) {
    const beats = Math.round(bar.reduce((sum, note) => sum + note.d, 0) * 4);
    count.set(beats, (count.get(beats) || 0) + 1);
  }
  return Math.max(...count.values()) / bars.length >= 0.5;
}
