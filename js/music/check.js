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
