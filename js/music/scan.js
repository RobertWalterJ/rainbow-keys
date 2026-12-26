/**
 * Reads printed sheet music from a picture. Everything happens on the device.
 *
 * It is built for one melody line on clean printed music. The steps are:
 *   1. straighten the page and turn it into pure black and white
 *   2. measure the gap between staff lines, which sets the scale for everything else
 *   3. follow each staff across the page, then erase its lines
 *   4. find stems, bar lines, note heads, beams, dots, rests and accidentals by shape and size
 *   5. put them in reading order and turn them into notes
 *
 * All sizes below are in "gaps": 1 gap is the distance between two staff lines.
 * A picture is { data: Uint8Array of grey values (0 black to 255 white), w, h }.
 */

const GAP = 16; // pictures are resized until one gap is this many pixels

/**
 * @param {{data: Uint8Array, w: number, h: number}} picture
 * @param {object} [options] key (sharps above 0, flats below; read from the page if left out),
 *   clef ("treble" or "bass"), staves ("all" or "top" of each pair; worked out if left out),
 *   hasTime (false when the first line has no time signature)
 * @returns {{bars: {m: number|null, d: number}[][], marks: object[], key: number, staves: number, paired: boolean}}
 *   `marks` is every note head on the page, for drawing on top of the original picture: m (pitch), x and y,
 *   size (one staff gap) and below (just under the staff). All but m are in pixels of the original picture.
 */
export function scanPicture(picture, options = {}) {
  let measured = measureGap(toBlackAndWhite(picture));
  const smooth = soften(picture);
  const smoothed = measureGap(toBlackAndWhite(smooth));
  // grain in a photo breaks thin lines into specks; if smoothing finds many more lines, use it
  if (smoothed && (!measured || smoothed.strength > measured.strength * 1.3)) {
    measured = smoothed;
    picture = smooth;
  }
  if (!measured)
    throw Error("No staff lines found. Try a flat, well-lit photo that fills the frame with music.");
  const scale = GAP / measured.gap;
  const { page, angle } = straighten(resize(picture, scale));
  const ink = toBlackAndWhite(page, GAP * 3.5);
  const gap = measureGap(ink)?.gap || GAP;
  const thick = Math.max(1, measureGap(ink)?.thick || 2);
  const staves = findStaves(ink, gap, thick);
  if (!staves.length)
    throw Error("No staff lines found. Try a flat, well-lit photo that fills the frame with music.");
  const clean = eraseStaffLines(ink, staves, gap, thick);
  const strokes = findUprights(clean, gap);
  const paired = arePaired(staves, strokes, gap);
  const wanted =
    (options.staves ?? (paired ? "top" : "all")) === "top" ? staves.filter((_, i) => i % 2 === 0) : staves;
  const blobs = findBlobs(clean);
  const key = options.key ?? readKeySignature({ staff: wanted[0], blobs, clean, gap });
  options = { ...options, key };
  const bars = [];
  const marks = [];
  staves.forEach((staff, line) => {
    const isLeftHand = paired && line % 2 === 1;
    const found = readStaff({
      page,
      ink,
      clean,
      staff,
      strokes,
      blobs,
      gap,
      thick,
      first: line === 0 || (paired && line === 1),
      options: isLeftHand ? { ...options, clef: options.staves === "all" ? options.clef : "bass" } : options,
    });
    if (wanted.includes(staff)) bars.push(...found.bars);
    marks.push(...found.marks);
  });
  if (!bars.some((bar) => bar.some((n) => n.m !== null)))
    throw Error("Staff lines found, but no notes. A sharper or larger picture may help.");
  const toOriginal = (x, y) => {
    const dx = x - page.w / 2;
    const dy = y - page.h / 2;
    return {
      x: (page.w / 2 + dx * Math.cos(angle) - dy * Math.sin(angle)) / scale,
      y: (page.h / 2 + dx * Math.sin(angle) + dy * Math.cos(angle)) / scale,
    };
  };
  return {
    bars,
    marks: marks.map(({ m, x, y, below }) => ({
      m,
      ...toOriginal(x, y),
      below: toOriginal(x, below).y,
      size: gap / scale,
    })),
    key,
    staves: wanted.length,
    paired,
    gap: measured.gap,
  };
}

/** Joins scanned bars into a song. Notes that start a bar keep `bar: true`, so the editor can check each one. */
export function barsToSong(bars, { title = "Scanned tune", time = [4, 4], bpm = 96, flats = false } = {}) {
  const full = (4 * time[0]) / time[1];
  const length = (bar) => bar.reduce((sum, n) => sum + n.d, 0);
  const pick = length(bars[0]) < full - 0.01 && bars.length > 1 ? length(bars[0]) : 0;
  const notes = [];
  bars.forEach((bar, i) => {
    bar.forEach((n, k) =>
      notes.push({ m: n.m, d: n.d, p: k === 0 && i % 4 === (pick ? 1 : 0), bar: k === 0 }),
    );
  });
  if (notes.length) notes[0].p = true;
  return { title, credit: "", time, pick, bpm, flats, notes };
}

/** The time signature that most bars agree on. */
export function guessTime(bars) {
  const votes = new Map();
  bars.forEach((bar) => {
    const total = Math.round(bar.reduce((sum, n) => sum + n.d, 0) * 4) / 4;
    votes.set(total, (votes.get(total) || 0) + 1);
  });
  const [best] = [...votes].sort((a, b) => b[1] - a[1])[0];
  if (best === 3) {
    // three quarter-note beats, or two dotted ones?
    const compound = bars.filter(
      (bar) => bar.some((n) => n.d === 1.5) || bar.filter((n) => n.d === 0.5).length >= 3,
    ).length;
    return compound > bars.length / 2 ? [6, 8] : [3, 4];
  }
  return (
    { 2: [2, 4], 4: [4, 4], 1.5: [3, 8], 4.5: [9, 8], 6: [12, 8], 5: [5, 4], 3.5: [7, 8] }[best] || [4, 4]
  );
}

/* ---- pictures ---- */

function resize({ data, w, h }, scale) {
  if (Math.abs(scale - 1) < 0.03) return { data, w, h };
  const W = Math.round(w * scale);
  const H = Math.round(h * scale);
  const out = new Uint8Array(W * H);
  const reach = Math.max(1, Math.round(1 / scale)); // average several pixels when shrinking
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let sum = 0;
      for (let j = 0; j < reach; j++) {
        for (let i = 0; i < reach; i++)
          sum += sample(
            data,
            w,
            h,
            (x + (i + 0.5) / reach) / scale - 0.5,
            (y + (j + 0.5) / reach) / scale - 0.5,
          );
      }
      out[y * W + x] = sum / (reach * reach);
    }
  }
  return { data: out, w: W, h: H };
}

/** Averages each pixel with its neighbours to calm camera grain. */
function soften({ data, w, h }) {
  const out = new Uint8Array(data);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const near = data[i - 1] + data[i + 1] + data[i - w] + data[i + w];
      const far = data[i - w - 1] + data[i - w + 1] + data[i + w - 1] + data[i + w + 1];
      out[i] = (data[i] * 4 + near * 2 + far) / 16;
    }
  }
  return { data: out, w, h };
}

function sample(data, w, h, x, y) {
  x = Math.min(w - 1.001, Math.max(0, x));
  y = Math.min(h - 1.001, Math.max(0, y));
  const x0 = x | 0;
  const y0 = y | 0;
  const fx = x - x0;
  const fy = y - y0;
  const i = y0 * w + x0;
  return (
    (data[i] * (1 - fx) + data[i + 1] * fx) * (1 - fy) + (data[i + w] * (1 - fx) + data[i + w + 1] * fx) * fy
  );
}

/** Compares each pixel with its surroundings, so shadows across the page do not matter. */
function toBlackAndWhite({ data, w, h }, reach) {
  const sums = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += data[y * w + x];
      sums[(y + 1) * (w + 1) + x + 1] = sums[y * (w + 1) + x + 1] + row;
    }
  }
  const r = Math.round(reach || Math.max(12, w / 24));
  const bits = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r);
    const y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(w, x + r + 1);
      const total =
        sums[y1 * (w + 1) + x1] - sums[y0 * (w + 1) + x1] - sums[y1 * (w + 1) + x0] + sums[y0 * (w + 1) + x0];
      const mean = total / ((x1 - x0) * (y1 - y0));
      bits[y * w + x] = data[y * w + x] < mean * 0.86 - 2 ? 1 : 0;
    }
  }
  return { bits, w, h };
}

/** The most common "black run then white run" going down the page is line thickness plus space. */
function measureGap({ bits, w, h }) {
  const pairs = new Float64Array(200);
  const blacks = new Map();
  for (let x = 2; x < w; x += 3) {
    let black = 0;
    let white = 0;
    for (let y = 0; y < h; y++) {
      if (bits[y * w + x]) {
        if (white) {
          const pitch = black + white;
          if (black && pitch >= 5 && pitch < 199 && black < white) {
            pairs[pitch]++;
            blacks.set(pitch, [...(blacks.get(pitch) || []).slice(-400), black]);
          }
          black = 0;
          white = 0;
        }
        black++;
      } else if (black) white++;
    }
  }
  let best = 0;
  let peak = 0;
  for (let p = 5; p < 198; p++) {
    const score = pairs[p - 1] + pairs[p] + pairs[p + 1];
    if (score > peak) [peak, best] = [score, p];
  }
  if (peak < w / 6) return null;
  const near = pairs[best - 1] + pairs[best] + pairs[best + 1];
  const gap = ((best - 1) * pairs[best - 1] + best * pairs[best] + (best + 1) * pairs[best + 1]) / near;
  const list = (blacks.get(best) || [2]).sort((a, b) => a - b);
  return { gap, thick: list[list.length >> 1], strength: peak };
}

/** Tries small rotations and keeps the one where staff lines pile up into the sharpest rows. */
function straighten(page) {
  const { bits, w, h } = toBlackAndWhite(page);
  const points = [];
  for (let y = 0; y < h; y += 1)
    for (let x = (y * 7) % 5; x < w; x += 5) if (bits[y * w + x]) points.push(x, y);
  const score = (degrees) => {
    const t = Math.tan((degrees * Math.PI) / 180);
    const rows = new Float64Array(h * 2);
    for (let i = 0; i < points.length; i += 2) {
      const r = Math.round(points[i + 1] - (points[i] - w / 2) * t) + (h >> 1);
      if (r >= 0 && r < rows.length) rows[r]++;
    }
    return rows.reduce((a, b) => a + b * b, 0);
  };
  let best = 0;
  let top = score(0) * 1.02;
  for (let a = -8; a <= 8; a += 0.25) {
    const s = score(a);
    if (s > top) [top, best] = [s, a];
  }
  if (!best) return { page, angle: 0 };
  const rad = (best * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const out = new Uint8Array(w * h).fill(255);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - w / 2;
      const dy = y - h / 2;
      const sx = w / 2 + dx * cos - dy * sin;
      const sy = h / 2 + dx * sin + dy * cos;
      if (sx >= 0 && sy >= 0 && sx < w - 1 && sy < h - 1) out[y * w + x] = sample(page.data, w, h, sx, sy);
    }
  }
  return { page: { data: out, w, h }, angle: rad };
}

/* ---- staves ---- */

/** Looks for five evenly spaced lines in narrow strips, then links the strips, so gently curved pages still work. */
function findStaves({ bits, w, h }, gap) {
  const strip = Math.round(gap * 2.5);
  const count = Math.floor(w / strip);
  const chains = [];
  for (let s = 0; s < count; s++) {
    const rows = new Float32Array(h);
    for (let y = 0; y < h; y++) {
      let n = 0;
      for (let x = s * strip; x < (s + 1) * strip; x++) n += bits[y * w + x];
      rows[y] = n / strip;
    }
    const lineAt = (y) => {
      const r = Math.round(y);
      return Math.max(rows[r - 1] || 0, rows[r] || 0, rows[r + 1] || 0);
    };
    const found = [];
    for (let y = 1; y < h - gap * 4 - 2; y++) {
      const lines = [0, 1, 2, 3, 4].map((k) => lineAt(y + k * gap));
      const centre = [0, 1, 2, 3, 4].reduce((a, k) => a + (rows[Math.round(y + k * gap)] || 0), 0);
      if (Math.min(...lines) > 0.6) found.push({ y, score: centre });
    }
    // keep the best of each cluster
    const peaks = [];
    found
      .sort((a, b) => b.score - a.score)
      .forEach((f) => {
        if (!peaks.some((p) => Math.abs(p.y - f.y) < gap * 2)) peaks.push(f);
      });
    for (const p of peaks) {
      const chain = chains.find((c) => {
        const last = c[c.length - 1];
        return s - last.s <= 8 && s > last.s && Math.abs(last.y - p.y) < gap * 0.45;
      });
      if (chain) chain.push({ s, y: p.y });
      else chains.push([{ s, y: p.y }]);
    }
  }
  return chains
    .filter((c) => (c[c.length - 1].s - c[0].s) * strip > gap * 9 && c.length > 3)
    .map((c) => {
      const first = c[0];
      const last = c[c.length - 1];
      let left = first.s * strip;
      let right = (last.s + 1) * strip;
      // walk outwards to the true ends of the lines
      const onLines = (x, top) =>
        [0, 1, 2, 3, 4].filter((k) => [-1, 0, 1].some((d) => bits[(Math.round(top + k * gap) + d) * w + x]))
          .length >= 4;
      while (left > 0 && onLines(left - 1, first.y)) left--;
      while (right < w - 1 && onLines(right, last.y)) right++;
      const top = (x) => {
        const s = (x - strip / 2) / strip;
        if (s <= first.s) return first.y;
        if (s >= last.s) return last.y;
        const i = c.findIndex((p) => p.s > s);
        const a = c[i - 1];
        const b = c[i];
        return a.y + ((b.y - a.y) * (s - a.s)) / (b.s - a.s);
      };
      return { left, right, top, y: (first.y + last.y) / 2 };
    })
    .sort((a, b) => a.y - b.y);
}

function eraseStaffLines({ bits, w, h }, staves, gap, thick) {
  const out = bits.slice();
  const limit = Math.max(3, Math.round(thick * 1.3 + 0.6));
  for (const staff of staves) {
    for (let x = staff.left; x < staff.right; x++) {
      const top = staff.top(x);
      // -3 to 7 also covers the short ledger lines above and below
      for (let k = -3; k < 8; k++) {
        const centre = Math.round(top + k * gap);
        const y = [0, -1, 1, -2, 2].map((d) => centre + d).find((yy) => bits[yy * w + x]);
        if (y === undefined) continue;
        let a = y;
        let b = y;
        while (a > 0 && bits[(a - 1) * w + x]) a--;
        while (b < h - 1 && bits[(b + 1) * w + x]) b++;
        if (b - a + 1 <= limit) for (let yy = a; yy <= b; yy++) out[yy * w + x] = 0;
      }
    }
  }
  return { bits: out, w, h };
}

/* ---- shapes ---- */

/** Stems and bar lines: thin, tall black strokes. */
function findUprights({ bits, w, h }, gap) {
  const runs = [];
  for (let x = 0; x < w; x++) {
    let start = -1;
    let miss = 0;
    for (let y = 0; y <= h; y++) {
      if (y < h && bits[y * w + x]) {
        if (start < 0) start = y;
        miss = 0;
      } else if (start >= 0 && (++miss > 2 || y === h)) {
        const end = y - miss;
        if (end - start > gap * 2.1) runs.push({ x, y0: start, y1: end });
        start = -1;
        miss = 0;
      }
    }
  }
  const strokes = [];
  for (const r of runs) {
    const s = strokes.find((q) => r.x - q.x1 <= 2 && Math.min(q.y1, r.y1) - Math.max(q.y0, r.y0) > gap * 1.5);
    if (s) {
      s.x1 = r.x;
      s.y0 = Math.min(s.y0, r.y0);
      s.y1 = Math.max(s.y1, r.y1);
    } else strokes.push({ x0: r.x, x1: r.x, y0: r.y0, y1: r.y1 });
  }
  return strokes.map((s) => ({ ...s, x: (s.x0 + s.x1) / 2 }));
}

/** Piano music joins two staves with long bar lines. */
function arePaired(staves, strokes, gap) {
  if (staves.length < 2 || staves.length % 2) return false;
  for (let i = 0; i < staves.length; i += 2) {
    const [a, b] = [staves[i], staves[i + 1]];
    if (!strokes.some((s) => s.y0 < a.top(s.x) + gap && s.y1 > b.top(s.x) + gap * 3)) return false;
  }
  return true;
}

/** Connected patches of ink, with their size and position. */
function findBlobs({ bits, w, h }) {
  const seen = new Uint8Array(w * h);
  const blobs = [];
  const stack = [];
  for (let i = 0; i < w * h; i++) {
    if (!bits[i] || seen[i]) continue;
    const b = { x0: w, x1: 0, y0: h, y1: 0, area: 0 };
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const j = stack.pop();
      const x = j % w;
      const y = (j / w) | 0;
      b.area++;
      if (x < b.x0) b.x0 = x;
      if (x > b.x1) b.x1 = x;
      if (y < b.y0) b.y0 = y;
      if (y > b.y1) b.y1 = y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const k = yy * w + xx;
          if (bits[k] && !seen[k]) {
            seen[k] = 1;
            stack.push(k);
          }
        }
      }
    }
    b.w = b.x1 - b.x0 + 1;
    b.h = b.y1 - b.y0 + 1;
    b.x = (b.x0 + b.x1) / 2;
    b.y = (b.y0 + b.y1) / 2;
    blobs.push(b);
  }
  return blobs;
}

/** Points inside a tilted oval, or around its rim. */
function ovalPoints(rx, ry, rim = false, degrees = -22) {
  const tilt = (degrees * Math.PI) / 180;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const pts = [];
  if (rim) {
    for (let a = 0; a < 32; a++) {
      const t = (a / 32) * 2 * Math.PI;
      const u = rx * Math.cos(t);
      const v = ry * Math.sin(t);
      pts.push([Math.round(u * cos - v * sin), Math.round(u * sin + v * cos), Math.abs(Math.cos(t)) > 0.72]);
    }
    return pts;
  }
  const r = Math.ceil(Math.max(rx, ry));
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const u = x * cos + y * sin;
      const v = -x * sin + y * cos;
      if ((u / rx) ** 2 + (v / ry) ** 2 <= 1) pts.push([x, y]);
    }
  }
  return pts;
}

/** Erasing a staff line can cut a whole note into a left and a right half: puts those pairs back together. */
function splitOvals(blobs, gap) {
  const halves = blobs.filter(
    (b) => b.h > gap * 0.55 && b.h < gap * 1.4 && b.w > gap * 0.3 && b.w < gap * 1.1,
  );
  const pairs = [];
  for (const left of halves) {
    const right = halves.find(
      (b) => b.x0 > left.x1 && b.x0 - left.x1 < gap * 0.8 && Math.abs(b.y - left.y) < gap * 0.25,
    );
    if (!right) continue;
    const pair = {
      x0: left.x0,
      x1: right.x1,
      y0: Math.min(left.y0, right.y0),
      y1: Math.max(left.y1, right.y1),
      area: left.area + right.area,
    };
    pair.w = pair.x1 - pair.x0 + 1;
    pair.h = pair.y1 - pair.y0 + 1;
    pair.x = (pair.x0 + pair.x1) / 2;
    pair.y = (pair.y0 + pair.y1) / 2;
    pairs.push(pair);
  }
  return pairs;
}

/** Finds solid and open note heads by testing every line and space along the staff. */
function findHeads(ctx, from) {
  const { page, ink, clean, staff, gap, blobs } = ctx;
  const { w, h } = clean;
  const black = (img, x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : img.bits[y * w + x]);
  const share = (img, pts, x, y) =>
    pts.reduce((n, [dx, dy]) => n + black(img, x + dx, y + dy), 0) / pts.length;
  const body = ovalPoints(gap * 0.56, gap * 0.38);
  const halo = ovalPoints(gap * 1.02, gap * 0.78, true);
  const halfHole = ovalPoints(gap * 0.3, gap * 0.12);
  const shapes = [
    { rim: ovalPoints(gap * 0.5, gap * 0.36, true), hole: halfHole },
    { rim: ovalPoints(gap * 0.6, gap * 0.36, true), hole: halfHole },
  ];
  const runAt = (x, y) => {
    let a = x;
    let b = x;
    while (a > 0 && black(clean, a - 1, y)) a--;
    while (b < w - 1 && black(clean, b + 1, y)) b++;
    return black(clean, x, y) ? b - a + 1 : 0;
  };
  /** How light the middle of a head is: 0 as dark as its darkest ink, 1 as light as the paper. */
  const grey = (pts, x, y) =>
    pts.map(([dx, dy]) => page.data[(y + dy) * w + x + dx] ?? 255).sort((a, b) => a - b);
  const middleLight = (x, y) => {
    const all = grey(body, x, y);
    const dark = all[Math.floor(all.length * 0.1)];
    const paper = grey(halo, x, y)[Math.floor(halo.length * 0.8)];
    const mid = grey(halfHole, x, y);
    return (mid[Math.floor(mid.length * 0.75)] - dark) / Math.max(20, paper - dark);
  };
  const hits = [];
  for (let step = -6; step <= 14; step++) {
    for (let x = Math.round(from); x < staff.right - gap * 0.4; x++) {
      const y0 = Math.round(staff.top(x) + gap * 4 - (step * gap) / 2);
      for (const shift of [0, -1, 1, -2, 2]) {
        const y = y0 + shift;
        const fill = share(clean, body, x, y);
        const around = share(clean, halo, x, y);
        if (fill > 0.86 && around < 0.42) {
          const d = Math.round(gap * 0.2);
          if (Math.min(runAt(x, y - d), runAt(x, y + d)) < gap * 1.75)
            hits.push({
              x,
              y,
              step,
              open: middleLight(x, y) > 0.3,
              score: fill - around * 0.6 - Math.abs(shift) * 0.02,
            });
          continue;
        }
        if (fill > 0.86 || fill < 0.1 || around > 0.42) continue;
        for (const { rim, hole } of shapes) {
          if (share(clean, hole, x, y) > 0.3 && middleLight(x, y) < 0.35) continue;
          const ends = rim.filter((p) => p[2]);
          const sides = rim.filter((p) => !p[2]);
          const near = (img, [dx, dy]) =>
            black(img, x + dx, y + dy) ||
            black(img, x + dx + Math.sign(dx), y + dy) ||
            black(img, x + dx, y + dy + Math.sign(dy));
          const e = ends.filter((p) => near(clean, p)).length / ends.length;
          const s = sides.filter((p) => near(ink, p)).length / sides.length;
          if (e > 0.8 && s > 0.8)
            hits.push({
              x,
              y,
              step,
              open: true,
              score: (e + s) / 2 - around * 0.6 - 0.1 - Math.abs(shift) * 0.02,
            });
        }
      }
    }
  }
  // whole notes have no stem, so they stand alone as an oval patch with a light middle
  for (const b of [...blobs, ...splitOvals(blobs, gap)]) {
    if (
      b.x0 < from ||
      b.x1 > staff.right ||
      b.w < gap * 1.25 ||
      b.w > gap * 2.1 ||
      b.h < gap * 0.7 ||
      b.h > gap * 1.4
    )
      continue;
    const x = Math.round(b.x);
    const y = Math.round(b.y);
    const exact = ((staff.top(x) + gap * 4 - b.y) * 2) / gap;
    const step = Math.round(exact);
    const solid = b.area / (b.w * b.h);
    if (step < -6 || step > 14 || Math.abs(exact - step) > 0.45 || solid > 0.75 || solid < 0.35) continue;
    if (middleLight(x, y) > 0.3) hits.push({ x, y, step, open: true, wide: true, score: 2 });
  }
  hits.sort((a, b) => b.score - a.score);
  const heads = [];
  for (const hit of hits)
    if (!heads.some((q) => Math.abs(q.x - hit.x) < gap * 0.95 && Math.abs(q.y - hit.y) < gap * 0.75))
      heads.push(hit);
  return heads;
}

/** Counts beams or flags beside the free end of a stem. */
function countTails({ clean, gap }, head, stem, up) {
  const { bits, w } = clean;
  const tip = up ? stem.y0 : stem.y1;
  const toward = up ? 1 : -1;
  const reach = Math.min(gap * 2.4, Math.abs(head.y - tip) - gap * 0.8);
  const scan = (x) => {
    let runs = 0;
    let run = 0;
    for (let i = -Math.round(gap * 0.3); i <= reach; i++) {
      const y = Math.round(tip + toward * i);
      if (bits[y * w + Math.round(x)]) run++;
      else {
        if (run >= gap * 0.2) runs++;
        run = 0;
      }
    }
    if (run >= gap * 0.2) runs++;
    return runs;
  };
  const beside = (side) => {
    const edge = side > 0 ? stem.x1 : stem.x0;
    return Math.max(Math.min(scan(edge + side * gap * 0.3), scan(edge + side * gap * 0.4)), 0);
  };
  return Math.min(3, Math.max(beside(1), beside(-1)));
}

/* ---- one staff ---- */

function readStaff(ctx) {
  const { staff, strokes, blobs, gap, first, options } = ctx;
  const signs = Math.min(7, Math.abs(options.key || 0));
  const start =
    staff.left +
    gap * (3.3 + (signs ? 1.2 + signs * 1.1 : 0) + (first && options.hasTime !== false ? 2.6 : 0));
  const heads = findHeads(ctx, start);
  const notes = [];
  for (const head of heads) {
    let stem = null;
    let up = false;
    for (const s of strokes) {
      const dx = s.x - head.x;
      if (
        dx > gap * 0.3 &&
        dx < gap * 0.95 &&
        s.y0 < head.y - gap * 1.7 &&
        s.y1 < head.y + gap * 0.9 &&
        s.y1 > head.y - gap * 0.9
      )
        [stem, up] = [s, true];
      else if (
        dx < -gap * 0.3 &&
        dx > -gap * 0.95 &&
        s.y1 > head.y + gap * 1.7 &&
        s.y0 > head.y - gap * 0.9 &&
        s.y0 < head.y + gap * 0.9
      )
        [stem, up] = [s, false];
      if (stem) break;
    }
    // a chord note sits in the middle of a stem shared with another head
    if (!stem) {
      const s = strokes.find(
        (q) =>
          Math.abs(Math.abs(q.x - head.x) - gap * 0.6) < gap * 0.3 &&
          q.y0 < head.y - gap * 0.3 &&
          q.y1 > head.y + gap * 0.3 &&
          !isBarLine(q, staff, gap),
      );
      if (s && heads.some((o) => o !== head && Math.abs(o.x - head.x) < gap * 0.6 && o.score > 0.6))
        [stem, up] = [s, s.x > head.x];
    }
    if (!stem && (!head.open || !head.wide)) continue;
    // sharps and naturals have an upright on both sides; a note only has one
    if (
      head.open &&
      [-1, 1].every((side) =>
        strokes.some(
          (q) =>
            (q.x - head.x) * side > 0 && (q.x - head.x) * side < gap * 0.95 && q.y0 < head.y && q.y1 > head.y,
        ),
      )
    )
      continue;
    notes.push({ ...head, stem, up });
  }
  const bars = strokes
    .filter((s) => s.x > start - gap && isBarLine(s, staff, gap) && !notes.some((n) => n.stem === s))
    .map((s) => s.x);
  const events = [];
  notes.sort((a, b) => a.x - b.x || a.y - b.y);
  for (const n of notes) {
    const same = events.find((e) => (n.stem && e.stem === n.stem) || Math.abs(e.x - n.x) < gap * 0.5);
    if (same) {
      // the end of a beam can look like a head at the wrong end of the stem: keep the clearer one
      if (n.open !== same.open || (n.stem && same.stem === n.stem && n.up !== same.up)) {
        const clearer = n.open === same.open ? n.score > same.score : same.open;
        if (clearer) Object.assign(same, n, { d: noteLength(ctx, n), sign: signBefore(ctx, n), chord: [n] });
      } else {
        same.chord.push(n);
        if (n.step > same.step) Object.assign(same, { step: n.step, y: n.y }); // of a chord, keep the top note
      }
      continue;
    }
    events.push({ ...n, d: noteLength(ctx, n), sign: signBefore(ctx, n), chord: [n] });
  }
  for (const b of blobs) {
    const rest = restLength(b, ctx, start);
    if (rest && !events.some((e) => e.x > b.x0 - gap * 0.6 && e.x < b.x1 + gap * 0.6))
      events.push({ x: b.x, rest: true, d: rest });
  }
  events.sort((a, b) => a.x - b.x);

  // split at the bar lines and turn staff steps into pitches
  const out = [];
  const marks = [];
  const edges = [...bars.sort((a, b) => a - b), Infinity];
  let i = 0;
  for (const edge of edges) {
    const bar = [];
    const local = {};
    while (i < events.length && events[i].x < edge) {
      const e = events[i++];
      if (e.rest) {
        bar.push({ m: null, d: e.d });
        continue;
      }
      if (e.sign !== null) local[e.step] = e.sign;
      bar.push({ m: stepToPitch(e.step, options, local[e.step]), d: e.d });
      const below = staff.top(e.x) + gap * 4;
      for (const head of e.chord)
        marks.push({ m: stepToPitch(head.step, options, local[head.step]), x: head.x, y: head.y, below });
    }
    if (bar.length) out.push(bar);
  }
  return { bars: out, marks };
}

function noteLength(ctx, n) {
  const { blobs, gap } = ctx;
  const plain = !n.stem ? 4 : n.open ? 2 : 1 / 2 ** countTails(ctx, n, n.stem, n.up);
  const isDot = (b) =>
    b.w >= gap * 0.18 &&
    b.w <= gap * 0.6 &&
    b.h >= gap * 0.18 &&
    b.h <= gap * 0.6 &&
    b.area > b.w * b.h * 0.5 &&
    b.x > n.x + gap * 0.8 &&
    b.x < n.x + gap * 1.9 &&
    b.y > n.y - gap * 0.8 &&
    b.y < n.y + gap * 0.4;
  return blobs.some(isDot) ? plain * 1.5 : plain;
}

function isBarLine(s, staff, gap) {
  const top = staff.top(s.x);
  return (
    s.y0 < top + gap * 0.6 &&
    s.y1 > top + gap * 3.4 &&
    s.x1 - s.x0 < gap * 0.9 &&
    (s.y0 > top - gap * 0.7 || s.y1 > top + gap * 5)
  );
}

/** A sharp, flat or natural standing just left of a note: 1, -1, 0, or null for none. */
function signBefore(ctx, note) {
  const { blobs, gap } = ctx;
  const parts = blobs.filter(
    (b) =>
      b.x1 < note.x - gap * 0.5 &&
      b.x1 > note.x - gap * 1.5 &&
      b.x0 > note.x - gap * 2.6 &&
      b.y1 > note.y - gap * 0.9 &&
      b.y0 < note.y + gap * 0.9 &&
      b.h > gap * 1.5 &&
      b.h < gap * 3.5 &&
      b.w < gap * 1.5 &&
      b.w > gap * 0.4,
  );
  const b = parts.sort((p, q) => q.x - p.x)[0];
  return b ? signKind(ctx, b) : null;
}

/** Tells signs apart by where their ink sits: 1 sharp, -1 flat, 0 natural. */
function signKind({ clean, gap }, b) {
  const inkIn = (y0, y1) => {
    let lo = b.x1;
    let hi = b.x0;
    for (let y = Math.round(y0); y < y1; y++)
      for (let x = b.x0; x <= b.x1; x++)
        if (clean.bits[y * clean.w + x]) [lo, hi] = [Math.min(lo, x), Math.max(hi, x)];
    return hi - lo + 1;
  };
  const upper = inkIn(b.y0, b.y0 + b.h * 0.35);
  const lower = inkIn(b.y0 + b.h * 0.65, b.y1 + 1);
  const centre = (y0, y1) => {
    let sum = 0;
    let n = 0;
    for (let y = Math.round(y0); y < y1; y++)
      for (let x = b.x0; x <= b.x1; x++) if (clean.bits[y * clean.w + x]) [sum, n] = [sum + x, n + 1];
    return (sum / n - b.x0) / b.w;
  };
  // a natural starts at the top left and ends at the bottom right; flats and sharps do not
  if (centre(b.y0 + b.h * 0.88, b.y1 + 1) - centre(b.y0, b.y0 + b.h * 0.12) > 0.35) return 0;
  return upper < gap * 0.35 && lower > gap * 0.5 ? -1 : 1;
}

/**
 * Counts the sharps or flats beside the clef: 2 for two sharps, -1 for one flat.
 * They stand in a row, close together, before the time signature or the first note.
 */
function readKeySignature(ctx) {
  const { staff, blobs, gap } = ctx;
  const signs = blobs
    .filter((b) => {
      const top = staff.top(b.x);
      const inPlace = b.x0 > staff.left + gap * 2.6 && b.x0 < staff.left + gap * 11;
      const onStaff = b.y0 > top - gap * 2 && b.y1 < top + gap * 5.5;
      return inPlace && onStaff && b.h > gap * 1.9 && b.h < gap * 3.5 && b.w > gap * 0.45 && b.w < gap * 1.3;
    })
    .sort((p, q) => p.x - q.x);
  let count = 0;
  let edge = staff.left + gap * 5.2; // the first sign follows the clef closely
  let kind = 0;
  for (const sign of signs) {
    const now = signKind(ctx, sign);
    if (sign.x0 > edge || !now || (kind && now !== kind)) break;
    kind = now;
    count++;
    edge = sign.x1 + gap * 0.6;
  }
  return kind * Math.min(6, count);
}

function restLength(b, { staff, gap, strokes, clean }, start) {
  if (b.x0 < start || b.x1 > staff.right) return 0;
  const top = staff.top(b.x);
  const middle = (b.y - top) / gap;
  const [w, h] = [b.w / gap, b.h / gap];
  if (w > 0.85 && w < 1.6 && h > 0.28 && h < 0.75 && b.area > b.w * b.h * 0.8) {
    if (middle > 1 && middle < 1.55) return 4;
    if (middle > 1.5 && middle < 2.1) return 2;
  }
  if (middle < 1.4 || middle > 2.7) return 0;
  if (
    w < 0.9 &&
    strokes.some(
      (s) => s.x >= b.x0 - 1 && s.x <= b.x1 + 1 && s.x1 - s.x0 < gap * 0.3 && s.y1 - s.y0 > gap * 2.5,
    )
  )
    return 0;
  if (h < 1.3 || h > 3.4 || w < 0.6 || w > 1.7) return 0;
  // eighth and sixteenth rests end in one thin leg; a quarter rest is thick near the bottom
  let widest = 0;
  for (let y = Math.round(b.y0 + b.h * 0.72); y <= b.y1; y++) {
    let n = 0;
    for (let x = b.x0; x <= b.x1; x++) n += clean.bits[y * clean.w + x];
    widest = Math.max(widest, n);
  }
  if (h > 2.2 && widest > gap * 0.42) return 1;
  return h < 2.2 ? 0.5 : 0.25;
}

function stepToPitch(step, options, sign) {
  const NAMES = "CDEFGAB";
  const base = options.clef === "bass" ? 18 : 30; // diatonic number of the bottom line: G2 or E4
  const n = base + step;
  const letter = NAMES[((n % 7) + 7) % 7];
  const octave = Math.floor(n / 7);
  const key = options.key || 0;
  const signed = key > 0 ? "FCGDAEB".slice(0, key) : "BEADGCF".slice(0, -key);
  const change = sign ?? (signed.includes(letter) ? Math.sign(key) : 0);
  return 12 * (octave + 1) + [0, 2, 4, 5, 7, 9, 11][NAMES.indexOf(letter)] + change;
}
