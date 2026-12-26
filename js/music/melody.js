/** Helpers shared by the MusicXML and MIDI readers. */
// Turn overlapping events into a single line: the highest note wins, as melody usually sits on top.
export function skyline(ev) {
  ev = ev.filter((e) => e.d > 0).sort((a, b) => a.t - b.t || b.m - a.m);
  const out = [];
  let end = 0;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i],
      prev = out[out.length - 1];
    if (prev && Math.abs(e.t - prev.t) < 0.02) continue;
    if (prev && e.t < prev.t + prev.d - 0.02) {
      if (e.m < prev.m) continue;
      prev.d = e.t - prev.t;
    }
    end = prev ? prev.t + prev.d : 0;
    if (e.t - end > 0.1) out.push({ m: null, t: end, d: e.t - end });
    else if (prev && e.t > end) prev.d = e.t - prev.t;
    out.push({ ...e });
  }
  return out.map(({ m, d }) => ({ m, d }));
}
export function markPhrases(song) {
  const bar = (4 * song.time[0]) / song.time[1];
  let t = -(song.pick || 0),
    next = 0;
  song.notes.forEach((n, i) => {
    n.p = i === 0 || t >= next - 0.01;
    if (n.p) next = (Math.floor(Math.max(0, t) / (4 * bar) + 0.01) + 1) * 4 * bar;
    t += n.d;
  });
  return song;
}
