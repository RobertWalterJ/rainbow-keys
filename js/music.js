// Music engine: reads ABC, MusicXML and MIDI into one simple melody format,
// then fits it to the piano (25 keys, C4 to C6 as numbered here).
// Melody format: {title, credit, time:[n,d], pick, bpm, flats, notes:[{m,d,p}]}
//   m = MIDI number or null for a rest, d = length in quarter notes, p = starts a phrase
const LOW = 60, HIGH = 84;
const isBlack = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);

function parseABC(text) {
  const song = { title: 'Untitled', credit: '', time: [4, 4], bpm: 0, notes: [], pick: 0 };
  let unit = null, key = {}, voice = null, first = null, inBody = false, qText = '', keyName = 'C';
  const body = [];
  for (let line of text.replace(/\r/g, '').split('\n')) {
    line = line.replace(/%.*$/, '').trimEnd();
    const h = line.match(/^([A-Za-z]):\s*(.*)$/);
    if (h) {
      const [, k, v] = h;
      if (k === 'X' && inBody) break;                       // only the first tune
      if (k === 'T' && song.title === 'Untitled') song.title = v.trim();
      else if (k === 'C') song.credit = v.trim();
      else if (k === 'M') { const t = v.trim() === 'C' ? [4, 4] : v.trim() === 'C|' ? [2, 2] : (v.match(/(\d+)\/(\d+)/) || []).slice(1).map(Number); if (t.length === 2 && !inBody) song.time = t; }
      else if (k === 'L') { const f = v.match(/(\d+)\/(\d+)/); if (f) unit = 4 * f[1] / f[2]; }
      else if (k === 'Q') qText = v;
      else if (k === 'V') { voice = v.split(/\s/)[0]; first ??= voice; }
      else if (k === 'K') { if (!inBody) { keyName = v; key = keySig(v); } inBody = true; }
      continue;
    }
    if (inBody && line.trim() && (voice === null || voice === first)) body.push(line.replace(/^\[V:[^\]]*\]/, ''));
  }
  if (!inBody) throw Error('This does not look like ABC music. It needs a line starting with K: for the key.');
  unit ??= song.time[0] / song.time[1] < 0.75 ? 0.25 : 0.5;
  const q = qText.match(/(?:(\d+)\/(\d+)\s*=\s*)?(\d+)\s*$/);
  if (q) song.bpm = Math.round(q[3] * (q[1] ? 4 * q[1] / q[2] : 1));
  song.flats = Object.values(key).includes(-1);

  let acc = {}, out = [], rep = 0, end1 = null, skipping = false, tie = false, tup = null, broken = 1, phrase = true, pickSet = false;
  const time = () => out.reduce((a, n) => a + n.d, 0);
  const closeBar = () => { if (!pickSet && out.length) { pickSet = true; const bar = 4 * song.time[0] / song.time[1], t = time(); if (t < bar - 0.01) song.pick = t; } acc = {}; };
  const push = (m, d) => {
    d *= unit * broken; broken = 1;
    if (tup) { d *= tup.r; if (!--tup.n) tup = null; }
    const last = out[out.length - 1];
    if (tie && last && last.m === m) last.d += d;
    else { out.push({ m, d, p: phrase }); phrase = false; }
    tie = false;
  };
  const len = s => { if (!s) return 1; const x = s.match(/^(\d*)(\/*)(\d*)$/); const n = +x[1] || 1; return x[2] ? n / (x[3] ? +x[3] : 2 ** x[2].length) : n; };
  const pitch = (a, l, o) => {
    const up = l.toUpperCase(), oct = (l === up ? 0 : 1) + (o.split("'").length - 1) - (o.split(',').length - 1);
    const id = up + oct;
    if (a) acc[id] = { '^': 1, '^^': 2, '_': -1, '__': -2, '=': 0 }[a];
    return 60 + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[up] + 12 * oct + (acc[id] ?? key[up] ?? 0);
  };
  const T = /"[^"]*"|![^!]*!|\{[^}]*\}|\[[A-Za-z]:[^\]]*\]|\((\d)(?::\d*)*|(\|:|:\||::|\|\]|\|\||\[\||\|)|\[?([12])(?=[^\d\/])|\[([^\]]+)\](\d*\/*\d*)|(\^\^|\^|__|_|=)?([A-Ga-g])([,']*)(\d*\/*\d*)|[zx](\d*\/*\d*)|(-)|([<>])/g;
  for (const line of body) {
    phrase = true;
    let x; T.lastIndex = 0;
    while ((x = T.exec(line))) {
      if (x[2]) {
        const b = x[2]; closeBar();
        if (b === ':|' || b === '::') { if (!skipping) { const upto = end1 ?? out.length; out.push(...out.slice(rep, upto).map(n => ({ ...n }))); } end1 = null; rep = out.length; }
        if (b === '|:') rep = out.length;
      } else if (x[3]) { if (x[3] === '1') end1 = out.length; }
      else if (x[1]) tup = { n: +x[1], r: { 2: 1.5, 3: 2 / 3, 4: 0.75, 6: 1 / 3 }[x[1]] || 1 };
      else if (x[4]) { // chord: keep the top note
        let top = null, l = '', y; const N = /(\^\^|\^|__|_|=)?([A-Ga-g])([,']*)(\d*\/*\d*)/g;
        while ((y = N.exec(x[4]))) { const m = pitch(y[1], y[2], y[3]); if (top === null || m > top) { top = m; l = y[4]; } }
        if (top !== null) push(top, len(x[5]) * len(l));
      }
      else if (x[7]) push(pitch(x[6], x[7], x[8]), len(x[9]));
      else if (/^[zx]/.test(x[0])) push(null, len(x[10]));
      else if (x[11]) tie = true;
      else if (x[12] && out.length) { const dot = x[12] === '>'; out[out.length - 1].d *= dot ? 1.5 : 0.5; broken = dot ? 0.5 : 1.5; }
    }
  }
  if (!out.some(n => n.m !== null)) throw Error('No notes found in that ABC text.');
  song.notes = out;
  return song;
}

function keySig(v) {
  const m = v.trim().match(/^([A-G])([#b]?)\s*(m(?!aj|ix)|min|dor|mix|phr|lyd|loc|maj)?/i);
  if (!m) return {};
  const base = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 }[m[1].toUpperCase()] + (m[2] === '#' ? 7 : m[2] === 'b' ? -7 : 0);
  const n = base + ({ m: -3, min: -3, dor: -2, mix: -1, phr: -4, lyd: 1, loc: -5 }[(m[3] || '').toLowerCase()] || 0);
  const o = {}; [...(n > 0 ? 'FCGDAEB' : 'BEADGCF')].slice(0, Math.abs(n)).forEach(l => o[l] = Math.sign(n));
  return o;
}

// Turn overlapping events into a single line: the highest note wins, as melody usually sits on top.
function skyline(ev) {
  ev = ev.filter(e => e.d > 0).sort((a, b) => a.t - b.t || b.m - a.m);
  const out = []; let end = 0;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i], prev = out[out.length - 1];
    if (prev && Math.abs(e.t - prev.t) < 0.02) continue;
    if (prev && e.t < prev.t + prev.d - 0.02) { if (e.m < prev.m) continue; prev.d = e.t - prev.t; }
    end = prev ? prev.t + prev.d : 0;
    if (e.t - end > 0.1) out.push({ m: null, t: end, d: e.t - end }); else if (prev && e.t > end) prev.d = e.t - prev.t;
    out.push({ ...e });
  }
  return out.map(({ m, d }) => ({ m, d }));
}
function markPhrases(song) {
  const bar = 4 * song.time[0] / song.time[1]; let t = -(song.pick || 0), next = 0;
  song.notes.forEach((n, i) => { n.p = i === 0 || t >= next - 0.01; if (n.p) next = (Math.floor(Math.max(0, t) / (4 * bar) + 0.01) + 1) * 4 * bar; t += n.d; });
  return song;
}

function parseMusicXML(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror') || !doc.querySelector('part')) throw Error('This MusicXML file could not be read.');
  const tx = (el, s) => el.querySelector(s)?.textContent.trim();
  const names = {}; doc.querySelectorAll('score-part').forEach(p => names[p.id] = tx(p, 'part-name') || p.id);
  const base = { title: tx(doc, 'work-title') || tx(doc, 'movement-title') || 'Untitled', credit: tx(doc, 'creator[type=composer]') || tx(doc, 'creator') || '', bpm: Math.round(+(doc.querySelector('sound[tempo]')?.getAttribute('tempo') || 0)) };
  const parts = [];
  for (const p of doc.querySelectorAll('part')) {
    let div = 1, t = 0, time = [4, 4], gotTime = false, fifths = 0, pick = 0, tr = 0; const staves = {}, open = {};
    [...p.children].filter(x => x.tagName === 'measure').forEach((me, mi) => {
      let now = t, max = t, start = t;
      for (const el of me.children) {
        const dur = () => (+tx(el, 'duration') || 0) / div;
        if (el.tagName === 'attributes') {
          div = +tx(el, 'divisions') || div; fifths = +(tx(el, 'fifths') ?? fifths); tr = +(tx(el, 'transpose > chromatic') ?? tr);
          if (!gotTime && tx(el, 'beats')) { time = [parseInt(tx(el, 'beats')), +tx(el, 'beat-type')]; gotTime = true; }
        } else if (el.tagName === 'backup') now -= dur();
        else if (el.tagName === 'forward') now += dur();
        else if (el.tagName === 'note' && !el.querySelector('grace')) {
          const d = dur(), chord = el.querySelector('chord'), at = chord ? now - d : now;
          const st = tx(el, 'staff') || '1', step = tx(el, 'pitch > step');
          if (step) {
            const m = 12 * (+tx(el, 'octave') + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[step] + Math.round(+(tx(el, 'alter') || 0)) + tr;
            const k = st + ':' + m, ties = [...el.querySelectorAll('tie')].map(x => x.getAttribute('type'));
            if (ties.includes('stop') && open[k]) open[k].d += d; else (staves[st] ??= []).push(open[k] = { t: at, d, m });
            if (!ties.includes('start')) delete open[k];
          }
          if (!chord) now += d;
        }
        max = Math.max(max, now);
      }
      if (mi === 0) { const bar = 4 * time[0] / time[1]; if (max - start < bar - 0.01) pick = max - start; }
      t = max;
    });
    const many = Object.keys(staves).length > 1;
    for (const s of Object.keys(staves).sort()) parts.push({ ...base, time, pick, flats: fifths < 0, part: names[p.id] + (many ? (s === '1' ? ', right hand' : ', left hand') : ''), notes: skyline(staves[s]) });
  }
  if (!parts.length) throw Error('No notes found in that file.');
  return parts.map(markPhrases);
}

async function unzipMXL(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf); let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('This .mxl file could not be opened.');
  let p = v.getUint32(e + 16, true); const files = {};
  for (let i = v.getUint16(e + 10, true); i--;) {
    const nl = v.getUint16(p + 28, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), off = v.getUint32(p + 42, true);
    const s = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    files[name] = { data: u.slice(s, s + v.getUint32(p + 20, true)), method: v.getUint16(p + 10, true) };
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const read = async f => f.method ? new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(f.data);
  const box = files['META-INF/container.xml'], root = box && (await read(box)).match(/full-path="([^"]+)"/)?.[1];
  const f = files[root] || files[Object.keys(files).find(n => /\.(musicxml|xml)$/i.test(n) && !/META-INF/.test(n))];
  if (!f) throw Error('No score found inside that .mxl file.');
  return read(f);
}

function parseMIDI(buf) {
  const v = new DataView(buf); let p = 0;
  const str = n => { let s = ''; while (n--) s += String.fromCharCode(v.getUint8(p++)); return s; };
  if (str(4) !== 'MThd') throw Error('This is not a MIDI file.');
  p += 4 + 2; const nt = v.getUint16(p), div = v.getUint16(p + 2); p += 4;
  if (div & 0x8000) throw Error('This MIDI file uses film timing, which is not supported.');
  let time = [4, 4], bpm = 0, flats = false, gotT = false; const parts = [];
  for (let k = 0; k < nt && p < buf.byteLength - 8; k++) {
    const id = str(4), len = v.getUint32(p); p += 4; const end = p + len;
    if (id !== 'MTrk') { p = end; continue; }
    let t = 0, st = 0, name = ''; const on = {}, chans = {};
    const vl = () => { let x = 0, b; do { b = v.getUint8(p++); x = x << 7 | b & 127; } while (b & 128); return x; };
    while (p < end) {
      t += vl(); let b = v.getUint8(p); if (b & 128) { st = b; p++; }
      if (st === 0xff) {
        const ty = v.getUint8(p++), n = vl(), at = p;
        if (ty === 3) name = str(n); else if (ty === 0x51 && !bpm) bpm = Math.round(6e7 / (v.getUint32(at - 1) & 0xffffff));
        else if (ty === 0x58 && !gotT) { time = [v.getUint8(at), 2 ** v.getUint8(at + 1)]; gotT = true; } else if (ty === 0x59) flats = v.getInt8(at) < 0;
        p = at + n;
      } else if (st >= 0xf0) { const n = vl(); p += n; }
      else {
        const c = st & 15, type = st >> 4, a = v.getUint8(p++), vel = type === 12 || type === 13 ? 0 : v.getUint8(p++), key = c + ':' + a;
        if (type === 9 && vel) on[key] = t;
        else if ((type === 8 || type === 9) && on[key] !== undefined) { if (c !== 9) (chans[c] ??= []).push({ t: on[key], e: t, m: a }); delete on[key]; }
      }
    }
    p = end;
    const g = x => { const q = x / div, a = Math.round(q * 4) / 4, b = Math.round(q * 3) / 3; return Math.abs(q - a) <= Math.abs(q - b) + 0.02 ? a : b; };
    for (const c in chans) parts.push({ name: name.trim(), ev: chans[c].map(n => ({ m: n.m, t: g(n.t), d: Math.max(0.25, g(n.e) - g(n.t)) })) });
  }
  if (!parts.length) throw Error('No notes found in that MIDI file.');
  const avg = p => p.ev.reduce((a, n) => a + n.m, 0) / p.ev.length;
  const order = parts.map((x, i) => ({ x, i })).sort((a, b) => (b.x.ev.length > 7) - (a.x.ev.length > 7) || avg(b.x) - avg(a.x));
  return order.map(({ x, i }) => markPhrases({ title: 'Untitled', credit: '', time, pick: 0, bpm, flats, part: x.name || 'Part ' + (i + 1), notes: skyline(x.ev) }));
}

// Move a tune to the best spot on 25 keys: in range first, then few black keys, then the lower octave.
function fitToPiano(song) {
  const ms = song.notes.filter(n => n.m !== null).map(n => n.m); let best = null;
  for (let s = -60; s <= 60; s++) {
    let c = s % 12 ? 0.02 * ms.length + 0.5 : 0, out = 0, bl = 0;
    for (const m of ms) { const x = m + s; if (x < LOW || x > HIGH) { c += 8; out++; } if (isBlack(x)) { c += 1; bl++; } c += Math.max(0, x - 72) * 0.012; }
    if (!best || c < best.c - 1e-9) best = { c, s, out, bl };
  }
  const fold = m => { while (m < LOW) m += 12; while (m > HIGH) m -= 12; return m; };
  return { ...song, notes: song.notes.map(n => ({ ...n, m: n.m === null ? null : fold(n.m + best.s) })), fit: { shift: best.s, folded: best.out, black: best.bl } };
}

async function readMusicFile(file) {
  const buf = await file.arrayBuffer(), h = new Uint8Array(buf.slice(0, 4)), name = file.name.replace(/\.[^.]+$/, '');
  let parts;
  if (h[0] === 0x4d && h[1] === 0x54) parts = parseMIDI(buf);
  else if (h[0] === 0x50 && h[1] === 0x4b) parts = parseMusicXML(await unzipMXL(buf));
  else if (h[0] === 0x25 && h[1] === 0x50) throw Error('A PDF is a picture of music, which this app cannot read yet. Look for the same piece as MusicXML, MIDI or ABC.');
  else if (/^image\//.test(file.type)) throw Error('Photos of sheet music cannot be read yet. Look for the same piece as MusicXML, MIDI or ABC.');
  else {
    let b = new Uint8Array(buf); const t = new TextDecoder(h[0] === 0xff ? 'utf-16le' : h[0] === 0xfe ? 'utf-16be' : 'utf-8').decode(b);
    parts = /<score-partwise/.test(t) ? parseMusicXML(t) : [parseABC(t)];
  }
  parts.forEach(p => { if (p.title === 'Untitled') p.title = name; });
  return parts;
}

// Pitch detection for the microphone (YIN). Returns a frequency in Hz or 0.
function detectPitch(b, rate) {
  const W = b.length >> 1, lo = Math.floor(rate / 2300), hi = Math.min(W - 1, Math.floor(rate / 110)), d = new Float32Array(hi + 1); let sum = 0;
  for (let t = 1; t <= hi; t++) { let s = 0; for (let i = 0; i < W; i++) { const x = b[i] - b[i + t]; s += x * x; } sum += s; d[t] = sum ? s * t / sum : 1; }
  for (let t = Math.max(2, lo); t < hi; t++) if (d[t] < 0.15) {
    while (t + 1 < hi && d[t + 1] < d[t]) t++;
    const a = d[t - 1], c = d[t + 1], k = a + c - 2 * d[t]; return rate / (t + (k ? (a - c) / (2 * k) : 0));
  }
  return 0;
}
