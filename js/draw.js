// Everything drawn: key colours, the piano lid, keyboards, and coloured music notation.
const COL = { C: '#d8323f', D: '#f2894a', E: '#fbcb1d', F: '#5aa23a', G: '#49b1e6', A: '#7c55b3', B: '#e066b3' };
const ONC = { C: '#fff', D: '#2b1204', E: '#2b2204', F: '#071c00', G: '#04202f', A: '#fff', B: '#2d0420' };
const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const nameOf = (m, fl) => (fl ? FLAT : SHARP)[((m % 12) + 12) % 12];
const colOf = m => isBlack(m) ? '#1b1f20' : COL[nameOf(m)], onOf = m => isBlack(m) ? '#fff' : ONC[nameOf(m)];
const cv = m => `--c:${colOf(m)};--on:${onOf(m)}`;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const WHITES = Array.from({ length: 25 }, (_, i) => LOW + i).filter(m => !isBlack(m));
const STAR = 'M0-10 2.900-3.600 9.800-2.900 4.700 1.800 6.100 8.600 0 5.100-6.100 8.600-4.700 1.800-9.800-2.900-2.900-3.600Z';
const starRow = (k, of = 3) => `<span class="stars" role="img" aria-label="${k} of ${of} stars">${Array.from({ length: of }, (_, i) => `<svg viewBox="-12 -12 24 24" class="${i < k ? 'y' : ''}"><path d="${STAR}"/></svg>`).join('')}</span>`;

function lidSVG() {
  let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const shape = 'M14 560V250C20 90 190 16 430 14C680 12 820 92 1010 128C1120 150 1230 142 1330 146C1440 152 1484 200 1486 300V560Z';
  let s = `<svg class="lid" viewBox="0 0 1500 566" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><clipPath id="lc"><path d="${shape}"/></clipPath><g clip-path="url(#lc)">`;
  WHITES.forEach((m, i) => s += `<rect x="${i * 100}" width="101" height="566" fill="${COL[nameOf(m)]}"/>`);
  for (let i = 0; i < 90; i++) { const x = R() * 1500, y = R() * 560, a = 40 + R() * 70; s += `<path d="M${x | 0} ${y | 0}l${a | 0} ${(R() * 60 - 30) | 0}l${(-a * R()) | 0} ${a | 0}Z" fill="${R() > .5 ? '#fff' : '#000'}" opacity="${(.05 + R() * .07).toFixed(2)}"/>`; }
  for (let i = 0; i < 70; i++) s += `<circle cx="${R() * 1500 | 0}" cy="${R() * 560 | 0}" r="${(2 + R() * 4).toFixed(1)}" fill="#fff" opacity=".8"/>`;
  [[120, 480, 46], [600, 90, 36], [760, 300, 30], [1130, 420, 26], [1370, 330, 42], [330, 250, 24]].forEach(([x, y, r]) => s += `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}" fill="#fff"/>`);
  WHITES.forEach((m, i) => { s += `<g class="st" data-s="${m}">`; [225, 312, 399, 486].forEach(y => s += `<path transform="translate(${i * 100 + 50} ${y}) scale(4.200)" d="${STAR}" fill="#fff36b" stroke="#ffb400" stroke-width="1.200"/>`); s += '</g>'; });
  return s + `</g><path d="${shape}" fill="none" stroke="#fff" stroke-width="22"/></svg>`;
}
// A black key lights the stripes on both sides of it.
function lightLid(root, m) { (isBlack(m) ? [m - 1, m + 1] : [m]).forEach(x => { const g = root.querySelector(`[data-s="${x}"]`); if (!g) return; g.classList.add('on'); clearTimeout(g._t); g._t = setTimeout(() => g.classList.remove('on'), 420); }); }

function keyboard(el, lo, hi, onKey) {
  const w = WHITES.filter(m => m >= lo && m <= hi), W = 100 / w.length;
  el.className = 'keys'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Piano keys');
  el.innerHTML = w.map(m => `<button class="k" data-m="${m}" style="${cv(m)}" aria-label="${nameOf(m)}"><span>${nameOf(m)}</span></button>`).join('') +
    w.slice(0, -1).map((m, i) => isBlack(m + 1) ? `<button class="bk" data-m="${m + 1}" style="width:${W * .58}%;left:${W * (i + 1) - W * .29}%" aria-label="${nameOf(m + 1)}"><span>${nameOf(m + 1)}</span></button>` : '').join('');
  const down = new Map(), at = m => el.querySelector(`[data-m="${m}"]`);
  const hit = e => +(document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-m]')?.dataset.m || 0);
  const press = (id, m) => { if (down.get(id) === m) return; lift(id); if (!m) return; down.set(id, m); at(m)?.classList.add('down'); navigator.vibrate?.(8); onKey(m); };
  const lift = id => { const m = down.get(id); down.delete(id); if (m && ![...down.values()].includes(m)) at(m)?.classList.remove('down'); };
  el.onpointerdown = e => { e.preventDefault(); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); press(e.pointerId, hit(e)); };
  el.onpointermove = e => { if (down.has(e.pointerId)) press(e.pointerId, hit(e)); };
  el.onpointerup = el.onpointercancel = el.onpointerleave = e => lift(e.pointerId);
  el.onclick = e => { if (e.detail === 0) { const m = +e.target.closest('[data-m]')?.dataset.m; if (m) onKey(m); } };
  return {
    hint(m) { el.querySelectorAll('.hint').forEach(k => k.classList.remove('hint')); if (m) at(m)?.classList.add('hint'); },
    flash(m, ms = 200) { const k = at(m); if (!k) return; k.classList.add('down'); setTimeout(() => k.classList.remove('down'), ms); },
    no(m) { const k = at(m); if (!k) return; k.classList.remove('no'); void k.offsetWidth; k.classList.add('no'); }
  };
}

/* ---- notation ---- */
const STD = [4, 3, 2, 1.5, 1, .75, .5, .25];
function split(d) { const o = []; for (const t of [2 / 3, 1 / 3, 1 / 6]) if (Math.abs(d - t) < .02) return [t]; while (d > .06) { const s = STD.find(x => x <= d + .02) || d; o.push(s); d -= s; } return o; }
const stepOf = (m, fl) => { const nm = nameOf(m, fl); return 7 * (Math.floor(m / 12) - 1) + 'CDEFGAB'.indexOf(nm[0]) - 30; };   // 0 = bottom line (E)

// Engraved note heads: a tilted oval, solid for short notes, open for half notes, wide and open for whole notes.
function head(x, y, kind, c, edge) {
  const e = (rx, ry, r, f, w) => `<ellipse transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r})" rx="${rx}" ry="${ry}" fill="${f}"${w ? ` stroke="${edge}" stroke-width="${w}"` : ''}/>`;
  if (kind === 'full') return e(6.6, 4.7, -22, c, .9);
  if (kind === 'half') return e(6.6, 4.8, -22, c, .9) + e(5.2, 2.7, -32, '#fff', edge === c ? 0 : .6);
  return e(8.6, 5, 0, c, .9) + e(3, 4.1, -28, '#fff', edge === c ? 0 : .6);
}

function layoutBars(song, notes, t0) {
  const L = 4 * song.time[0] / song.time[1], bars = []; let t = t0;
  notes.forEach((nt, k) => { let d = nt.d, first = true; while (d > .02) {
    const b = Math.floor(t / L + 1e-4), room = (b + 1) * L - t, take = Math.min(d, room);
    let bar = bars[bars.length - 1]; if (!bar || bar.b !== b) bars.push(bar = { b, p: [] });
    for (const x of split(take)) { bar.p.push({ i: nt.i ?? k, m: nt.m, d: x, t, at: t - b * L, tied: !first && nt.m !== null }); first = false; t += x; }
    d -= take; } });
  return bars;
}
// o: {width, colour, letters, scale, meter, only}
function staffSVG(song, notes, t0, o) {
  const S = o.scale || 1.7, W = Math.max(150, o.width / S), fl = song.flats, INK = '#11373c', L = 4 * song.time[0] / song.time[1], beat = song.time[1] === 8 && song.time[0] % 3 === 0 ? 1.5 : 1;
  const use = (g, x, y, f = INK, s = 1) => `<path d="${GLYPH[g][0]}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${s !== 1 ? ` scale(${s})` : ''}" fill="${f}"/>`;
  const bars = layoutBars(song, notes, t0);
  bars.forEach(b => { const acc = {}; b.w = 14; b.p.forEach(p => { if (p.m !== null) { p.s = stepOf(p.m, fl); const a = nameOf(p.m, fl)[1] || '', was = acc[p.s] || ''; p.acc = !p.tied && a !== was ? (a === '♯' ? 'sharp' : a === '♭' ? 'flat' : 'nat') : ''; acc[p.s] = a; } p.w = 12 + 10 * Math.sqrt(p.d) + (p.acc ? 11 : 0); b.w += p.w; }); });
  const lead = first => 40 + (first && o.meter ? 22 : 0), sys = []; let cur = null;
  for (const b of bars) { if (!cur || cur.w + b.w > W - 4) sys.push(cur = { b: [], w: lead(!sys.length) }); cur.b.push(b); cur.w += b.w; }
  const steps = notes.filter(n => n.m !== null).map(n => stepOf(n.m, fl)), top = Math.max(26, Math.max(...steps) * 5 - 40 + 26), low = 40 + Math.max(22, -Math.min(...steps) * 5 + 14), H = top + low + (o.letters ? 26 : 12);
  let s = '', tieFrom = null;
  sys.forEach((y0s, k) => {
    const Y = k * H + top, last = k === sys.length - 1, free = W - 4 - y0s.w, body = y0s.w - lead(!k), g = last && free > body * .6 ? 1.15 : 1 + free / body, end = last && g === 1.15 ? lead(!k) + body * g : W - 4;
    for (let i = 0; i < 5; i++) s += `<path d="M2 ${Y + i * 10}H${end}" stroke="${INK}" stroke-width="1" opacity=".75"/>`;
    s += use('gClef', 6, Y + 30);
    if (!k && o.meter) { const mid = q => [...String(q)].reduce((a, c, i) => a + use('t' + c, 36 + i * 17, 0), ''); s += `<g transform="translate(0 ${Y + 10})">${mid(song.time[0])}</g><g transform="translate(0 ${Y + 30})">${mid(song.time[1])}</g>`; }
    let x = lead(!k);
    for (const b of y0s.b) {
      let cx = x + 8 * g; const gr = [];
      for (const p of b.p) { p.x = cx + (p.acc ? 11 : 0) + 8; cx += p.w * g; if (p.m !== null) p.y = Y + 40 - p.s * 5; }
      // beam groups: quick notes inside one beat
      const ps = b.p; for (let i = 0; i < ps.length; i++) { if (ps[i].m === null || ps[i].d >= 1) continue; const a = [ps[i]], bt = Math.floor((ps[i].at + 1e-3) / beat); while (ps[i + 1] && ps[i + 1].m !== null && ps[i + 1].d < 1 && Math.floor((ps[i + 1].at + 1e-3) / beat) === bt) a.push(ps[++i]); if (a.length > 1) gr.push(a); }
      const rx = 6.5;
      for (const p of ps) p.up = p.m !== null && p.s < 4;
      let over = '';
      for (const a of gr) {
        const up = a.reduce((q, p) => q + p.s, 0) / a.length < 4, by = up ? Math.min(...a.map(p => p.y)) - 31 : Math.max(...a.map(p => p.y)) + 31, sx = p => p.x + (up ? rx - .6 : -rx + .6), h = up ? 5 : -5;
        a.forEach(p => { p.up = up; p.end = by; });
        over += `<path d="M${sx(a[0]) - .6} ${by}H${sx(a[a.length - 1]) + .6}v${h}H${sx(a[0]) - .6}Z" fill="${INK}"/>`;
        a.forEach((p, i) => { if (p.d > .4) return; const nx = a[i + 1], pv = a[i - 1], q = by + (up ? 7.500 : -7.500); const to = nx && nx.d <= .4 ? sx(nx) : pv && pv.d <= .4 ? null : sx(p) + (pv ? -8 : 8); if (to !== null) over += `<path d="M${sx(p)} ${q}H${to}v${h}H${sx(p)}Z" fill="${INK}"/>`; });
      }
      for (const p of ps) {
        let q = '';
        if (p.m === null) { const r = p.d >= 4 || (p.d >= L - .02) ? 'r1' : p.d >= 2 ? 'r2' : p.d >= .9 ? 'r4' : p.d >= .32 ? 'r8' : 'r16'; q = use(r, p.x - 5, Y + (r === 'r1' ? 10 : 20)); if ([3, 1.5, .75].includes(p.d) && p.d < L) q += `<circle cx="${p.x + 9}" cy="${Y + 15}" r="1.900" fill="${INK}"/>`; }
        else {
          const bk = isBlack(p.m), c = o.colour ? colOf(p.m) : INK, open = p.d >= 1.99, nm = nameOf(p.m, fl);
          for (let l = -2; l >= p.s; l -= 2) q += `<path d="M${p.x - rx - 4} ${Y + 40 - l * 5}H${p.x + rx + 4}" stroke="${INK}" stroke-width="1.300"/>`;
          for (let l = 10; l <= p.s; l += 2) q += `<path d="M${p.x - rx - 4} ${Y + 40 - l * 5}H${p.x + rx + 4}" stroke="${INK}" stroke-width="1.300"/>`;
          if (p.d < 3.9) { const x2 = p.x + (p.up ? rx - .6 : -rx + .6), e = p.end ?? p.y + (p.up ? -33 : 33); q += `<path d="M${x2} ${p.y + (p.up ? -1.500 : 1.500)}V${e}" stroke="${INK}" stroke-width="1.300"/>`; if (p.end === undefined && p.d < .9) q += use((p.d < .32 ? 'flag16' : 'flag') + (p.up ? 'U' : 'D'), x2 - .6, e); }
          q += head(p.x, p.y, p.d >= 3.9 ? 'whole' : open ? 'half' : 'full', c, o.colour && !bk ? INK : c);
          if (o.letters && !p.tied) q += `<rect x="${p.x - (nm[1] ? 9 : 7.5)}" y="${Y + low}" width="${nm[1] ? 18 : 15}" height="15" rx="5" fill="${o.colour ? c : '#fff'}"/><text x="${p.x}" y="${Y + low + 11.4}" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="600" font-size="${nm[1] ? 10 : 12}" fill="${o.colour ? onOf(p.m) : INK}">${nm}</text>`;
          if (p.acc) q += use(p.acc, p.x - rx - 11, p.y);
          if ([3, 1.5, .75].includes(p.d)) q += `<circle cx="${p.x + rx + 5}" cy="${p.y - (p.s % 2 ? 0 : 4)}" r="1.900" fill="${INK}"/>`;
          if (p.tied && tieFrom) { const v = p.up ? 1 : -1, arc = (a, b, y) => `<path d="M${a} ${y + 9 * v}Q${(a + b) / 2} ${y + 17 * v} ${b} ${y + 9 * v}Q${(a + b) / 2} ${y + 14 * v} ${a} ${y + 9 * v}" fill="${INK}"/>`; if (tieFrom.k === k) s += arc(tieFrom.x + 3, p.x - 3, p.y); else s += arc(tieFrom.x + 3, W - 5, tieFrom.y) + arc(p.x - 24, p.x - 3, p.y); }
          tieFrom = { x: p.x, y: p.y, k };
        }
        s += `<g class="g" data-i="${p.i}"><rect class="halo" x="${p.x - 14}" y="${Y - top + 6}" width="28" height="${H - 12}" rx="12" fill="#8adfdc" opacity="0" style="mix-blend-mode:multiply"/><rect x="${p.x - 13}" y="${Y - top}" width="26" height="${H}" fill="#0000"/>${q}</g>`;
      }
      s += over; x += b.w * g;
      if (!o.only) s += `<path d="M${x.toFixed(1)} ${Y}V${Y + 40}" stroke="${INK}" stroke-width="1.300"/>`;
    }
    if (last && !o.only) s += `<path d="M${x - 5} ${Y}V${Y + 40}" stroke="${INK}" stroke-width="1"/><path d="M${x - 1} ${Y}V${Y + 40}" stroke="${INK}" stroke-width="4"/>`;
  });
  return `<svg viewBox="0 0 ${W} ${sys.length * H}" role="img" aria-label="Sheet music">${s}</svg>`;
}
const oneNote = (m, colour, letters, scale = 3) => staffSVG({ time: [4, 4] }, [{ m, d: 1 }], 0, { width: 105 * scale, scale, colour, letters, only: true }).replace(/viewBox="0 0 [\d.]+/, 'viewBox="0 0 92');
