// Pitch detection for the microphone (YIN). Returns a frequency in Hz or 0.
export function detectPitch(b, rate) {
  const W = b.length >> 1,
    lo = Math.floor(rate / 2300),
    hi = Math.min(W - 1, Math.floor(rate / 110)),
    d = new Float32Array(hi + 1);
  let sum = 0;
  for (let t = 1; t <= hi; t++) {
    let s = 0;
    for (let i = 0; i < W; i++) {
      const x = b[i] - b[i + t];
      s += x * x;
    }
    sum += s;
    d[t] = sum ? (s * t) / sum : 1;
  }
  for (let t = Math.max(2, lo); t < hi; t++)
    if (d[t] < 0.15) {
      while (t + 1 < hi && d[t + 1] < d[t]) t++;
      const a = d[t - 1],
        c = d[t + 1],
        k = a + c - 2 * d[t];
      return rate / (t + (k ? (a - c) / (2 * k) : 0));
    }
  return 0;
}
