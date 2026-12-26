/** Reads standard MIDI files. */
import { skyline, markPhrases } from "./melody.js";
export function parseMIDI(buf) {
  const v = new DataView(buf);
  let p = 0;
  const str = (n) => {
    let s = "";
    while (n--) s += String.fromCharCode(v.getUint8(p++));
    return s;
  };
  if (str(4) !== "MThd") throw Error("This is not a MIDI file.");
  p += 4 + 2;
  const nt = v.getUint16(p),
    div = v.getUint16(p + 2);
  p += 4;
  if (div & 0x8000) throw Error("This MIDI file uses film timing, which is not supported.");
  let time = [4, 4],
    bpm = 0,
    flats = false,
    gotT = false;
  const parts = [];
  for (let k = 0; k < nt && p < buf.byteLength - 8; k++) {
    const id = str(4),
      len = v.getUint32(p);
    p += 4;
    const end = p + len;
    if (id !== "MTrk") {
      p = end;
      continue;
    }
    let t = 0,
      st = 0,
      name = "";
    const on = {},
      chans = {};
    const vl = () => {
      let x = 0,
        b;
      do {
        b = v.getUint8(p++);
        x = (x << 7) | (b & 127);
      } while (b & 128);
      return x;
    };
    while (p < end) {
      t += vl();
      let b = v.getUint8(p);
      if (b & 128) {
        st = b;
        p++;
      }
      if (st === 0xff) {
        const ty = v.getUint8(p++),
          n = vl(),
          at = p;
        if (ty === 3) name = str(n);
        else if (ty === 0x51 && !bpm) bpm = Math.round(6e7 / (v.getUint32(at - 1) & 0xffffff));
        else if (ty === 0x58 && !gotT) {
          time = [v.getUint8(at), 2 ** v.getUint8(at + 1)];
          gotT = true;
        } else if (ty === 0x59) flats = v.getInt8(at) < 0;
        p = at + n;
      } else if (st >= 0xf0) {
        const n = vl();
        p += n;
      } else {
        const c = st & 15,
          type = st >> 4,
          a = v.getUint8(p++),
          vel = type === 12 || type === 13 ? 0 : v.getUint8(p++),
          key = c + ":" + a;
        if (type === 9 && vel) on[key] = t;
        else if ((type === 8 || type === 9) && on[key] !== undefined) {
          if (c !== 9) (chans[c] ??= []).push({ t: on[key], e: t, m: a });
          delete on[key];
        }
      }
    }
    p = end;
    const g = (x) => {
      const q = x / div,
        a = Math.round(q * 4) / 4,
        b = Math.round(q * 3) / 3;
      return Math.abs(q - a) <= Math.abs(q - b) + 0.02 ? a : b;
    };
    for (const c in chans)
      parts.push({
        name: name.trim(),
        ev: chans[c].map((n) => ({ m: n.m, t: g(n.t), d: Math.max(0.25, g(n.e) - g(n.t)) })),
      });
  }
  if (!parts.length) throw Error("No notes found in that MIDI file.");
  const avg = (p) => p.ev.reduce((a, n) => a + n.m, 0) / p.ev.length;
  const order = parts
    .map((x, i) => ({ x, i }))
    .sort((a, b) => (b.x.ev.length > 7) - (a.x.ev.length > 7) || avg(b.x) - avg(a.x));
  return order.map(({ x, i }) =>
    markPhrases({
      title: "Untitled",
      credit: "",
      time,
      pick: 0,
      bpm,
      flats,
      part: x.name || "Part " + (i + 1),
      notes: skyline(x.ev),
    }),
  );
}
