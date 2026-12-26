/** Reads a tune written in ABC notation (https://abcnotation.com). */
export function parseABC(text) {
  const song = { title: "Untitled", credit: "", time: [4, 4], bpm: 0, notes: [], pick: 0 };
  let unit = null,
    key = {},
    voice = null,
    first = null,
    inBody = false,
    qText = "";
  const body = [];
  for (let line of text.replace(/\r/g, "").split("\n")) {
    line = line.replace(/%.*$/, "").trimEnd();
    const h = line.match(/^([A-Za-z]):\s*(.*)$/);
    if (h) {
      const [, k, v] = h;
      if (k === "X" && inBody) break; // only the first tune
      if (k === "T" && song.title === "Untitled") song.title = v.trim();
      else if (k === "C") song.credit = v.trim();
      else if (k === "M") {
        const t =
          v.trim() === "C"
            ? [4, 4]
            : v.trim() === "C|"
              ? [2, 2]
              : (v.match(/(\d+)\/(\d+)/) || []).slice(1).map(Number);
        if (t.length === 2 && !inBody) song.time = t;
      } else if (k === "L") {
        const f = v.match(/(\d+)\/(\d+)/);
        if (f) unit = (4 * f[1]) / f[2];
      } else if (k === "Q") qText = v;
      else if (k === "V") {
        voice = v.split(/\s/)[0];
        first ??= voice;
      } else if (k === "K") {
        if (!inBody) {
          key = keySig(v);
        }
        inBody = true;
      }
      continue;
    }
    if (inBody && line.trim() && (voice === null || voice === first))
      body.push(line.replace(/^\[V:[^\]]*\]/, ""));
  }
  if (!inBody)
    throw Error("This does not look like ABC music. It needs a line starting with K: for the key.");
  unit ??= song.time[0] / song.time[1] < 0.75 ? 0.25 : 0.5;
  const q = qText.match(/(?:(\d+)\/(\d+)\s*=\s*)?(\d+)\s*$/);
  if (q) song.bpm = Math.round(q[3] * (q[1] ? (4 * q[1]) / q[2] : 1));
  song.flats = Object.values(key).includes(-1);

  let acc = {},
    out = [],
    rep = 0,
    end1 = null,
    skipping = false,
    tie = false,
    tup = null,
    broken = 1,
    phrase = true,
    pickSet = false;
  const time = () => out.reduce((a, n) => a + n.d, 0);
  const closeBar = () => {
    if (!pickSet && out.length) {
      pickSet = true;
      const bar = (4 * song.time[0]) / song.time[1],
        t = time();
      if (t < bar - 0.01) song.pick = t;
    }
    acc = {};
  };
  const push = (m, d) => {
    d *= unit * broken;
    broken = 1;
    if (tup) {
      d *= tup.r;
      if (!--tup.n) tup = null;
    }
    const last = out[out.length - 1];
    if (tie && last && last.m === m) last.d += d;
    else {
      out.push({ m, d, p: phrase });
      phrase = false;
    }
    tie = false;
  };
  const len = (s) => {
    if (!s) return 1;
    const x = s.match(/^(\d*)(\/*)(\d*)$/);
    const n = +x[1] || 1;
    return x[2] ? n / (x[3] ? +x[3] : 2 ** x[2].length) : n;
  };
  const pitch = (a, l, o) => {
    const up = l.toUpperCase(),
      oct = (l === up ? 0 : 1) + (o.split("'").length - 1) - (o.split(",").length - 1);
    const id = up + oct;
    if (a) acc[id] = { "^": 1, "^^": 2, _: -1, __: -2, "=": 0 }[a];
    return 60 + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[up] + 12 * oct + (acc[id] ?? key[up] ?? 0);
  };
  const T =
    /"[^"]*"|![^!]*!|\{[^}]*\}|\[[A-Za-z]:[^\]]*\]|\((\d)(?::\d*)*|(\|:|:\||::|\|\]|\|\||\[\||\|)|\[?([12])(?=[^\d\/])|\[([^\]]+)\](\d*\/*\d*)|(\^\^|\^|__|_|=)?([A-Ga-g])([,']*)(\d*\/*\d*)|[zx](\d*\/*\d*)|(-)|([<>])/g;
  for (const line of body) {
    phrase = true;
    let x;
    T.lastIndex = 0;
    while ((x = T.exec(line))) {
      if (x[2]) {
        const b = x[2];
        closeBar();
        if (b === ":|" || b === "::") {
          if (!skipping) {
            const upto = end1 ?? out.length;
            out.push(...out.slice(rep, upto).map((n) => ({ ...n })));
          }
          end1 = null;
          rep = out.length;
        }
        if (b === "|:") rep = out.length;
      } else if (x[3]) {
        if (x[3] === "1") end1 = out.length;
      } else if (x[1]) tup = { n: +x[1], r: { 2: 1.5, 3: 2 / 3, 4: 0.75, 6: 1 / 3 }[x[1]] || 1 };
      else if (x[4]) {
        // chord: keep the top note
        let top = null,
          l = "",
          y;
        const N = /(\^\^|\^|__|_|=)?([A-Ga-g])([,']*)(\d*\/*\d*)/g;
        while ((y = N.exec(x[4]))) {
          const m = pitch(y[1], y[2], y[3]);
          if (top === null || m > top) {
            top = m;
            l = y[4];
          }
        }
        if (top !== null) push(top, len(x[5]) * len(l));
      } else if (x[7]) push(pitch(x[6], x[7], x[8]), len(x[9]));
      else if (/^[zx]/.test(x[0])) push(null, len(x[10]));
      else if (x[11]) tie = true;
      else if (x[12] && out.length) {
        const dot = x[12] === ">";
        out[out.length - 1].d *= dot ? 1.5 : 0.5;
        broken = dot ? 0.5 : 1.5;
      }
    }
  }
  if (!out.some((n) => n.m !== null)) throw Error("No notes found in that ABC text.");
  song.notes = out;
  return song;
}

function keySig(v) {
  const m = v.trim().match(/^([A-G])([#b]?)\s*(m(?!aj|ix)|min|dor|mix|phr|lyd|loc|maj)?/i);
  if (!m) return {};
  const base =
    { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 }[m[1].toUpperCase()] +
    (m[2] === "#" ? 7 : m[2] === "b" ? -7 : 0);
  const n =
    base + ({ m: -3, min: -3, dor: -2, mix: -1, phr: -4, lyd: 1, loc: -5 }[(m[3] || "").toLowerCase()] || 0);
  const o = {};
  [...(n > 0 ? "FCGDAEB" : "BEADGCF")].slice(0, Math.abs(n)).forEach((l) => (o[l] = Math.sign(n)));
  return o;
}
