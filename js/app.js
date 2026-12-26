{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const view = $('#view'), over = $('#over'), KEY = 'rainbowkeys:v1';
const S = window.S = { prog: {}, cards: {}, mine: [], tempo: {}, tune: 0, paste: '', last: '' };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('This browser is not keeping progress.'); } };
const I = { back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', play: '<svg viewBox="0 0 24 24"><path d="M7 4.500v15l12-7.500Z"/></svg>', stop: '<svg viewBox="0 0 24 24"><path d="M6 6h12v12H6Z"/></svg>', hand: '<svg viewBox="-12 -12 24 24"><path d="' + STAR + '"/></svg>', mic: '<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Zm-6 8a6 6 0 0 0 12 0m-6 6v4"/></svg>' };
let toastT; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 1800 + t.length * 45); };
const allSongs = () => [...SONGS, ...S.mine], songBy = id => allSongs().find(s => s.id === id);
const actId = (st, i) => st.id + '-' + i, got = id => S.prog[id] || 0;
const award = (id, k) => { if (id) { S.prog[id] = Math.max(got(id), k); save(); } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---- celebration ---- */
let party = 0;
function confetti() {
  if (calm) return; const me = ++party; const c = $('#confetti'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; const cols = Object.values(COL);
  const p = Array.from({ length: 90 }, (_, i) => ({ x: c.width / 2, y: c.height * .45, a: Math.random() * 6.3, v: 3 + Math.random() * 11, r: 5 + Math.random() * 9, c: cols[i % 7], s: Math.random() * .3 - .15 })), path = new Path2D(STAR); let f = 0;
  (function go() { x.clearRect(0, 0, c.width, c.height); if (f++ > 110 || me !== party) return; for (const q of p) { q.x += Math.cos(q.a) * q.v; q.y += Math.sin(q.a) * q.v + f * .09; q.v *= .97; x.save(); x.translate(q.x, q.y); x.rotate(f * q.s); x.scale(q.r / 10, q.r / 10); x.globalAlpha = Math.min(1, (112 - f) / 30); x.fillStyle = q.c; x.fill(path); x.restore(); } requestAnimationFrame(go); })();
}

/* ---- input: screen keys, computer keys and microphone all arrive here ---- */
let onNote = null, hear = null;
const same = (a, b, mic) => mic ? (a - b) % 12 === 0 : a === b;
async function toggleMic(btn) {
  if (Sound.mic) { Sound.mic.stop(); btn.setAttribute('aria-pressed', false); return; }
  try { await Sound.listen((m, raw) => { hear?.(raw); onNote?.(m, true); }); btn.setAttribute('aria-pressed', true); toast('Listening. Use the piano sound on the toy, with the phone close by.'); }
  catch { toast('The microphone is blocked. Allow it in the browser settings for this site.'); }
}
const micBtn = () => Sound.canListen() ? `<button class="pill" id="mic" aria-pressed="${!!Sound.mic}">Hear my piano</button>` : '';

/* ---- learning order ---- */
const nextAct = () => { for (const st of STAGES) for (let i = 0; i < st.acts.length; i++) if (got(actId(st, i)) < 2) return { st, i }; return null; };
const actName = a => a[0] === 'song' ? songBy(a[1]).title : a[1];
const DAY = 864e5, WAIT = [0, 1, 2, 4, 8, 16];
const due = () => Object.entries(S.cards).filter(([, c]) => c.at <= Date.now()).map(([k]) => k);
function mark(m, show, ok) { const k = m + ':' + show, c = S.cards[k] ||= { b: 0, at: 0 }; if (ok && c.at > Date.now()) return; c.b = ok ? Math.min(5, c.b + 1) : 0; c.at = Date.now() + WAIT[c.b] * DAY; }

/* ---- tabs ---- */
let tab = 'play', open = null;
const tabs = {
  play() {
    const nx = nextAct();
    view.innerHTML = `<div class="home"><header><h1>Rainbow Keys</h1>${micBtn()}</header><div class="toy">${lidSVG()}<div class="body"><div class="sounds" role="group" aria-label="Sound">${Sound.voices.map(v => `<button data-v="${v}" aria-pressed="${v === Sound.voice}">${v}</button>`).join('')}</div><div id="hk"></div></div></div>
    <div class="next">${nx ? `<div><span class="soft sm">Up next: ${nx.st.t}</span><b>${esc(actName(nx.st.acts[nx.i]))}</b></div><button class="btn go" id="goNext">${I.play}Start</button>` : `<div><span class="soft sm">Every stage finished</span><b>Pick any song</b></div><button class="btn go" id="goSongs">Songs</button>`}</div></div>`;
    const root = $('.home'), kb = keyboard($('#hk'), LOW, HIGH, m => { Sound.note(m); lightLid(root, m); });
    onNote = (m, mic) => { if (mic) { while (m < LOW) m += 12; while (m > HIGH) m -= 12; } else Sound.note(m); lightLid(root, m); kb.flash(m); };
    $('.sounds').onclick = e => { const b = e.target.closest('button'); if (!b) return; Sound.voice = b.dataset.v; $$('.sounds button').forEach(x => x.setAttribute('aria-pressed', x === b)); Sound.note(72); };
    $('#mic')?.addEventListener('click', e => toggleMic(e.currentTarget));
    $('#goNext')?.addEventListener('click', () => runAct(nx.st, nx.i)); $('#goSongs')?.addEventListener('click', () => go('songs'));
    if (!calm) [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84].forEach((m, i) => setTimeout(() => root.isConnected && lightLid(root, m), 250 + i * 55));
  },
  learn() {
    onNote = null; const nx = nextAct(), d = due(); open ??= nx?.st.id;
    const total = STAGES.reduce((a, s) => a + s.acts.reduce((b, _, i) => b + got(actId(s, i)), 0), 0);
    view.innerHTML = `<div class="head"><div class="wrap"><h1>Learn</h1><p>Five minutes is plenty. Stop while it is still fun.</p><div class="rowf">${nx ? `<button class="btn go" id="cont">${I.play}${esc(actName(nx.st.acts[nx.i]))}</button>` : ''}${d.length >= 3 ? `<button class="btn" id="warm">Warm-up: ${Math.min(8, d.length)} notes</button>` : ''}<b class="f">${total} ${total === 1 ? 'star' : 'stars'} so far</b></div></div></div>
    <div class="wrap path">${STAGES.map(st => {
      const k = st.acts.filter((_, i) => got(actId(st, i)) >= 2).length, o = open === st.id, m = st.set[st.id === 's6' ? 2 : 0];
      return `<section class="stage"><button data-st="${st.id}" id="b-${st.id}" aria-expanded="${o}"><span class="key" style="${cv(m)}">${nameOf(m)}</span><span><h3>${st.t}</h3><span class="soft">${st.sub}</span></span><span class="f">${k}/${st.acts.length}</span></button>${o ? `<div class="in"><p>${st.why}</p><div class="acts">${st.acts.map((a, i) => `<button class="tile" data-a="${st.id}:${i}"><span>${esc(actName(a))}</span>${starRow(got(actId(st, i)))}</button>`).join('')}</div></div>` : ''}</section>`; }).join('')}</div>`;
    $('#cont')?.addEventListener('click', () => runAct(nx.st, nx.i));
    $('#warm')?.addEventListener('click', () => findGame({ title: 'Warm-up', cards: shuffle(d).slice(0, 8).map(k => { const [m, s] = k.split(':'); return [+m, s]; }) }));
    $('.path').onclick = e => { const a = e.target.closest('[data-a]'), s = e.target.closest('[data-st]'); if (a) { const [id, i] = a.dataset.a.split(':'); runAct(STAGES.find(x => x.id === id), +i); } else if (s) { const y = view.scrollTop; open = open === s.dataset.st ? '' : s.dataset.st; tabs.learn(); view.scrollTop = y; $('#b-' + s.dataset.st).focus({ preventScroll: true }); } };
  },
  songs() {
    onNote = null; const LV = ['', 'First tunes', 'Five fingers and a stretch', 'Moving around', 'Longer melodies', 'Black keys join in'];
    view.innerHTML = `<div class="head"><div class="wrap"><h1>Songs</h1><div class="rowf"><button class="btn go" id="add">Add music</button><input id="find" type="search" placeholder="Search songs" aria-label="Search songs" style="flex:1;min-width:160px;border-radius:25px"></div></div></div><div class="wrap" id="list"></div>`;
    const row = s => { const ns = s.notes.slice(0, 40), ms = ns.filter(n => n.m).map(n => n.m), lo = Math.min(...ms); return `<button class="song" data-id="${esc(s.id)}"><h3>${esc(s.title)}</h3>${starRow(got('song-' + s.id))}<small>${esc(s.credit || 'Added by you')}${ON_TOY[s.id] ? '. Also on the toy' : ''}</small><span class="tune" aria-hidden="true">${ns.map(n => `<i style="flex:${n.d};height:${n.m ? 9 + (n.m - lo) * .8 : 0}px;--c:${n.m ? colOf(n.m) : 'none'}"></i>`).join('')}</span></button>`; };
    const list = q => { const f = s => (s.title + ' ' + s.credit).toLowerCase().includes(q); let h = ''; const mine = S.mine.filter(f); if (mine.length) h += `<h2 style="margin-top:14px">Your music</h2>` + mine.map(row).join(''); for (let l = 1; l < 6; l++) { const a = SONGS.filter(s => s.lv === l && f(s)); if (a.length) h += `<h2 style="margin-top:24px">${LV[l]}</h2>` + a.map(row).join(''); } $('#list').innerHTML = h || '<p>No song by that name yet. You can add it with a music file.</p>'; };
    list(''); $('#find').oninput = e => list(e.target.value.trim().toLowerCase()); $('#add').onclick = importer;
    $('#list').onclick = e => { const b = e.target.closest('[data-id]'); if (b) player(songBy(b.dataset.id)); };
  },
  guide() {
    onNote = null; const m = [64, 62, 60];
    const eg = (c, l) => staffSVG({ time: [3, 4] }, m.map(x => ({ m: x, d: 1 })), 0, { width: 200, scale: 1.5, colour: c, letters: l, only: true });
    view.innerHTML = `<div class="head"><div class="wrap"><h1>For grown-ups</h1><p>How the app teaches, how to use it beside the real piano, and where to find more music.</p></div></div><div class="wrap guide">
    <section><h2>From colours to real reading</h2><p>Colour gets a child playing on day one. It can also become the only thing they look at, so the help fades in four steps. In any song you can switch Colours and Letters on or off yourself.</p><div class="ladder"><figure><div class="rowf" style="gap:4px;justify-content:center;padding:26px 0">${m.map(x => `<span class="bl" style="${cv(x)};width:34px;height:52px;font-size:20px">${nameOf(x)}</span>`).join('')}</div>Colour blocks</figure><figure>${eg(1, 1)}Colours and letters</figure><figure>${eg(1, 0)}Colours only</figure><figure>${eg(0, 0)}Plain notation</figure></div></section>
    <section><h2>All the notation</h2><p>Every symbol the app uses, drawn exactly as it appears in the songs.</p><div><button class="btn" id="chart">See the notation chart</button></div></section>
    <section><h2>Beside the toy piano</h2><ul><li>Stand the phone behind the keys. In Stars view, each stripe on the screen matches a stripe on the piano lid.</li><li>In My turn, the app waits for each note for as long as it takes. When he plays it on the real piano, tap <b>Got it</b> to move on, or tap the key on the screen.</li><li>${Sound.canListen() ? 'Turn on <b>Hear my piano</b> and the app listens through the microphone and moves on by itself. Set the toy to one note (Play Music) and its piano sound. Animal and singing sounds will confuse it.' : 'The microphone is not available in this version of the app. Once it is installed on your phone from its own web address, it can listen to the real piano and move on by itself.'}</li></ul>${Sound.canListen() ? '<div><button class="btn" id="tune">Match the app to your piano</button></div>' : ''}</section>
    <section><h2>What the toy does by itself</h2><ul><li><b>One note, Play Music:</b> free play with ten sounds. Use this setting with the app.</li><li><b>Two notes, Duet Time:</b> press a coloured key to choose a tune, then any keys to play along.</li><li><b>Star, lid up, Follow the Lights:</b> press a coloured key to choose one of 15 tunes, easiest on the left, then follow the stars. Songs marked "Also on the toy" have an <b>On the toy</b> button that says which key. The toy may play the tune from a different starting note.</li><li><b>Star, lid flat, Jam Session:</b> every key makes rock, classical or jazz.</li><li>The blue buttons set a metronome with five speeds. The toy switches itself off after about two minutes without a key press.</li></ul></section>
    <section><h2>The ideas behind the path</h2><ul><li><b>Ear before eye.</b> He hears and copies a pattern before he sees it written. This is common ground between the Kodály, Suzuki and Gordon approaches.</li><li><b>One new thing at a time.</b> When real notation first appears, the tune, keys and colours are already familiar.</li><li><b>Rhythm in the body.</b> Ta and ti-ti are spoken and tapped before they are read.</li><li><b>Small chunks.</b> Songs split into phrases. Get one phrase easy, then join it to the next.</li><li><b>Remember, then rest, then remember again.</b> Notes come back for a warm-up after 1, 2, 4, 8 and then 16 days. Missed ones come back sooner.</li><li><b>No buzzers.</b> A wrong key simply sounds and wiggles. Two or three stars means ready to move on, and nothing is ever locked.</li></ul></section>
    <section><h2>Good practice for little ones</h2><ul><li>Let him press everything first. Free play is real learning.</li><li>Sing the song together before opening it.</li><li>Name what he did: "You found every G by yourself."</li><li>If he only wants to watch the stars today, that is fine too.</li></ul></section>
    <section><h2>Finding more music</h2><p>The app opens MusicXML (.musicxml, .xml, .mxl), MIDI (.mid) and ABC text, then moves the tune to fit these 25 keys. PDFs and photos of sheet music cannot be read yet.</p><ul><li><a href="https://www.mutopiaproject.org" target="_blank" rel="noopener">Mutopia Project</a>: free classical editions, with MIDI files.</li><li><a href="https://abcnotation.com" target="_blank" rel="noopener">abcnotation.com</a>: a huge collection of folk tunes. Copy the ABC text and paste it in.</li><li><a href="https://musescore.com/openscore" target="_blank" rel="noopener">OpenScore on MuseScore</a>: public-domain scores as MusicXML and MIDI. An account may be needed.</li></ul><div><button class="btn go" id="add2">Add music</button></div></section>
    <p class="soft sm">Rainbow Keys is a home-made companion and is not connected with LeapFrog. Music symbols: Bravura by Steinberg, SIL Open Font License.</p></div>`;
    $('#add2').onclick = importer; $('#chart').onclick = chart; $('#tune')?.addEventListener('click', tuner);
  }
};
function go(t) { tab = t; $$('#tabs button').forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); tabs[t](); view.scrollTop = 0; }
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.tab); };

/* ---- full-screen layer ---- */
let onClose = null, wake = null;
function show(html) { party++; over.classList.remove('full'); $('#toast').classList.remove('on'); onClose?.(); onClose = null; onNote = null; over.innerHTML = html; over.hidden = false; $('#app').inert = true; navigator.wakeLock?.request('screen').then(w => wake = w).catch(() => { }); const b = $('#x'); if (b) { b.onclick = close; b.focus({ preventScroll: true }); } $('#mic')?.addEventListener('click', e => toggleMic(e.currentTarget)); }
function close() { party++; if (history.state === 'o' && window.top === window) history.back(); onClose?.(); onClose = null; over.hidden = true; over.innerHTML = ''; $('#app').inert = false; wake?.release?.().catch?.(() => { }); if (Sound.mic) Sound.mic.stop(); const y = view.scrollTop; tabs[tab](); view.scrollTop = y; }
const bar = (t, extra = '') => `<div class="bar"><button class="ico" id="x" aria-label="Close">${I.back}</button><h2>${esc(t)}</h2>${extra}</div>`;
function finish(id, k, line, again, more) {
  award(id, k); Sound.win(); navigator.vibrate?.([20, 40, 60]); const nx = nextAct();
  show(`<div class="win">${starRow(k)}<h1>${['', 'You did it!', 'Lovely playing!', 'Beautiful!'][k]}</h1><p>${line}</p><div class="rowf" style="justify-content:center"><button class="btn" id="again">Again</button>${more && nx ? `<button class="btn go" id="nx">${I.play}Next</button>` : '<button class="btn go" id="x">Done</button>'}</div>${more && nx ? '<button class="pill" id="x">Finish for today</button>' : ''}</div>`);
  confetti(); $('#again').onclick = again; $('#nx')?.addEventListener('click', () => runAct(nx.st, nx.i)); ($('#nx') || $('#x')).focus({ preventScroll: true });
}
function runAct(st, i) {
  Sound.wake(); const a = st.acts[i], id = actId(st, i), more = true;
  if (a[0] === 'song') return player(songBy(a[1]), { view: a[2], colour: !!a[3], letters: !!a[4], id, more });
  if (a[0] === 'echo') return echoGame({ title: a[1], set: st.set, len: a[2], id, more });
  if (a[0] === 'rhythm') return rhythmGame({ title: a[1], lv: a[2], id, more });
  // new notes first, with two notes from earlier stages mixed in
  const at = STAGES.indexOf(st), old = [...new Set(STAGES.slice(0, at).flatMap(s => s.set))].filter(m => !st.set.includes(m) && !isBlack(m));
  let c = []; while (c.length < 6) c.push(...shuffle(st.set)); c = [...c.slice(0, 6), ...shuffle(old.length ? old : st.set).slice(0, 2)]; c = [c[0], ...shuffle(c.slice(1))];
  for (let k = 1; k < c.length; k++) if (c[k] === c[k - 1]) { const j = c.findIndex((m, q) => q > k && m !== c[k]); if (j > 0) [c[k], c[j]] = [c[j], c[k]]; }
  findGame({ title: a[1], cards: c.map(m => [m, a[2]]), id, more });
}

/* ---- game: find the note ---- */
function findGame(o) {
  let k = 0, miss = 0, clean = 0, lock = false; const lo = Math.min(...o.cards.map(c => c[0])) < 72 ? 60 : 72, hi = Math.max(...o.cards.map(c => c[0])) > 72 ? 84 : 72;
  show(`${bar(o.title, micBtn())}<div></div><div class="game" id="g"></div><div class="kwrap" style="padding-inline:8px"><div id="kb" style="--kh:min(26vh,190px)"></div></div><div class="dock"><div class="rowf" style="justify-content:center"><button class="btn" id="hearit">Hear it</button><button class="btn" id="gotit">Got it</button></div></div>`);
  const kb = keyboard($('#kb'), lo, hi, m => hit(m));
  const draw = () => { const [m, s] = o.cards[k]; miss = 0; lock = false; $('#g').innerHTML = `<div class="dots">${o.cards.map((_, i) => `<i class="${i < k ? 'y' : ''}"></i>`).join('')}</div>` + (/staff/.test(s) ? `<div class="card wide">${oneNote(m, s === 'cstaff', false)}</div>` : `<div class="card" style="${s === 'letter' ? '--c:#fff;--on:#0d3a40' : cv(m)}">${s === 'letter' ? nameOf(m) : ''}</div>`); };
  const hit = (m, mic) => {
    if (!mic) Sound.note(m); if (lock) return; const [w, s] = o.cards[k];
    // a letter or colour names every octave; a written note names exactly one
    if (same(m, w, mic || !/staff/.test(s))) { lock = true; mark(w, s, !miss); if (!miss) clean++; kb.hint(0); if (mic) kb.flash(w); navigator.vibrate?.(18); save(); $('.card').animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.18) rotate(4deg)' }, { transform: 'scale(0)' }], { duration: 480, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => { if (!$('#g')) return; if (++k < o.cards.length) draw(); else { const p = clean / o.cards.length; finish(o.id, p >= .85 ? 3 : p >= .6 ? 2 : 1, `${clean} of ${o.cards.length} found on the first try.`, () => findGame({ ...o, cards: shuffle(o.cards) }), o.more); } }, 520); }
    else if (!mic) { miss++; kb.no(m); if (miss >= 2) kb.hint(w); }
  };
  onNote = hit; $('#hearit').onclick = () => { const m = o.cards[k][0]; Sound.note(m); if (o.cards[k][1] === 'colour') kb.flash(m); }; $('#gotit').onclick = () => hit(o.cards[k][0]); draw();
}

/* ---- game: copy me ---- */
function echoGame(o) {
  const N = 5; let r = 0, seq = [], at = 0, slips = 0, clean = 0, busy = true, ts = []; const hi = Math.max(...o.set) > 72 ? 84 : 72;
  show(`${bar(o.title, micBtn())}<div></div><div class="game"><div class="dots" id="d"></div><h1 id="who"></h1><div class="beats" id="b"></div></div><div class="kwrap" style="padding-inline:8px"><div id="kb" style="--kh:min(26vh,190px)"></div></div><div class="dock"><div class="rowf" style="justify-content:center"><button class="btn" id="rep">Hear it again</button><button class="btn" id="gotit">Got it</button></div></div>`);
  const kb = keyboard($('#kb'), 60, hi, m => hit(m)); onClose = () => ts.forEach(clearTimeout); const later = (f, t) => ts.push(setTimeout(f, t));
  const dots = () => { $('#d').innerHTML = Array.from({ length: N }, (_, i) => `<i class="${i < r ? 'y' : ''}"></i>`).join(''); $('#b').innerHTML = seq.map((_, i) => `<i style="--d:1" class="${!busy && i < at ? 'on' : ''}"></i>`).join(''); };
  const play = () => { busy = true; at = 0; kb.hint(0); $('#who').textContent = 'Listen'; dots(); seq.forEach((m, i) => later(() => { Sound.note(m); if (r < 3) kb.flash(m, 380); $$('#b i')[i]?.classList.add('on'); }, 500 + i * 620)); later(() => { busy = false; $('#who').textContent = 'Your turn'; dots(); }, 700 + seq.length * 620); };
  const next = () => { slips = 0; const len = Math.max(2, o.len - (r < 2 ? 1 : 0)); do seq = Array.from({ length: len }, () => o.set[Math.random() * o.set.length | 0]); while (new Set(seq).size < 2); play(); };
  const hit = (m, mic) => { if (!mic) Sound.note(m); if (busy) return; if (same(m, seq[at], mic)) { at++; kb.hint(0); if (mic) kb.flash(seq[at - 1]); dots(); if (at === seq.length) { done(); } } else if (!mic) { slips++; kb.no(m); if (slips >= 2) kb.hint(seq[at]); } };
  const done = () => { busy = true; if (slips < 2) clean++; r++; dots(); navigator.vibrate?.(20); later(() => r < N ? next() : finish(o.id, clean >= 4 ? 3 : clean >= 3 ? 2 : 1, `${clean} of ${N} patterns copied by ear.`, () => echoGame(o), o.more), 700); };
  onNote = hit; $('#rep').onclick = () => { if (!busy) play(); }; $('#gotit').onclick = () => { if (!busy) { at = seq.length; done(); } }; next();
}

/* ---- game: rhythm ---- */
function rhythmGame(o) {
  const P = { 1: [[1, 1, 1, 1], [1, 1, 2], [2, 1, 1], [2, 2]], 2: [[1, 1, .5, .5, 1], [.5, .5, 1, .5, .5, 1], [.5, .5, .5, .5, 2], [1, .5, .5, 2]] }[o.lv], word = { 1: 'ta', 2: 'ta-a', .5: 'ti' };
  let r = 0, clean = 0, taps = [], busy = true, ts = []; const B = 620;
  show(`${bar(o.title)}<div></div><div class="game"><div class="dots" id="d"></div><h1 id="who"></h1><div class="beats" id="b"></div><button class="pad f" id="pad">Tap</button></div><div></div><div class="dock"><div class="rowf" style="justify-content:center"><button class="btn" id="rep">Hear it again</button></div></div>`);
  onClose = () => ts.forEach(clearTimeout); const later = (f, t) => ts.push(setTimeout(f, t));
  const play = () => { busy = true; taps = []; const p = P[r]; $('#d').innerHTML = P.map((_, i) => `<i class="${i < r ? 'y' : ''}"></i>`).join(''); $('#who').textContent = 'Listen'; $('#b').innerHTML = p.map(d => `<i style="--d:${d}">${word[d]}</i>`).join(''); let t = 600; p.forEach((d, i) => { later(() => { Sound.note(67, d * .5, 1); $$('#b i').forEach((x, j) => x.classList.toggle('on', j === i)); }, t); t += d * B; }); later(() => { busy = false; $('#who').textContent = 'Your turn'; $$('#b i').forEach(x => x.classList.remove('on')); }, t); };
  const check = () => { busy = true; const p = P[r], g = taps.slice(1).map((t, i) => t - taps[i]), e = p.slice(0, -1), u = g.reduce((a, b) => a + b, 0) / e.reduce((a, b) => a + b, 0), ok = g.every((x, i) => Math.abs(x / u - e[i]) < .38 * Math.max(.7, e[i])); if (ok) clean++; $('#who').textContent = ok ? 'That matched!' : 'Good try. Listen once more.'; navigator.vibrate?.(ok ? 25 : 8); if (ok || play.tried) { play.tried = false; r++; } else play.tried = true; later(() => r < P.length ? play() : finish(o.id, clean >= 4 ? 3 : clean >= 2 ? 2 : 1, `${clean} of ${P.length} rhythms matched.`, () => rhythmGame(o), o.more), 1100); };
  $('#pad').onpointerdown = e => { e.preventDefault(); tap(); }; $('#pad').onclick = e => { if (e.detail === 0) tap(); };
  const tap = () => { Sound.note(67); navigator.vibrate?.(10); if (busy) return; taps.push(performance.now()); $$('#b i').forEach((x, j) => x.classList.toggle('on', j === taps.length - 1)); if (taps.length === P[r].length) check(); };
  $('#rep').onclick = () => { if (!busy) play(); }; play();
}

/* ---- song player ---- */
function player(song, o = {}) {
  const st = { view: o.view || S.view || 'blocks', colour: o.colour ?? true, letters: o.letters ?? true, mode: 'turn', i: 0, pos: 0, from: 0, to: song.notes.length, tempo: S.tempo[song.id] || 100, miss: 0, slips: 0, hits: 0 };
  let t = -(song.pick || 0); const all = song.notes.map((n, i) => { const x = { ...n, i, t }; t += n.d; return x; }), ph = all.filter(n => n.p).map(n => n.i);
  const ms = all.filter(n => n.m !== null).map(n => n.m), fits = Math.max(...ms) <= 72 ? [60, 72] : Math.min(...ms) >= 72 ? [72, 84] : null; let whole = true, kb, layer, raf = 0, last = 0, beatAt = null;
  const endT = i => i < all.length ? all[i].t : t, compound = song.time[1] === 8 && song.time[0] % 3 === 0 ? 1.5 : 4 / song.time[1], barL = 4 * song.time[0] / song.time[1];
  show(`${bar(song.title, S.mine.some(x => x.id === song.id) ? '<button class="pill" id="del">Remove</button>' : '')}
  <div class="opts scroll"><span class="seg" role="group" aria-label="View">${[['stars', 'Stars'], ['blocks', 'Blocks'], ['staff', 'Notes']].map(([v, l]) => `<button data-view="${v}">${l}</button>`).join('')}</span><button class="pill" id="col">Colours</button><button class="pill" id="let">Letters</button><button class="pill" id="full" aria-pressed="false">Full page</button>${ON_TOY[song.id] ? '<button class="pill" id="toy">On the toy</button>' : ''}${fits ? '<button class="pill" id="zoom" aria-pressed="false">Big keys</button>' : ''}${micBtn()}</div>
  <div id="stage"></div><div class="kwrap"><div id="kb" style="--kh:min(20vh,150px)"></div></div>
  <div class="dock"><div class="big"><button class="btn" id="listen"></button><button class="btn" id="with"></button><button class="btn go" id="gotit">${I.hand}Got it</button></div><div class="scroll"><span class="tempo"><button id="slow" aria-label="Slower">−</button><span id="tp"></span><button id="fast" aria-label="Faster">+</button></span>${ph.length > 1 ? `<button class="pill" data-ph="all">Whole song</button>${ph.map((_, i) => `<button class="pill" data-ph="${i}">Part ${i + 1}</button>`).join('')}` : ''}</div></div>`);
  const stage = $('#stage'), W = () => stage.clientWidth;
  const buildKeys = () => { const [a, b] = whole || !fits ? [LOW, HIGH] : fits; kb = keyboard($('#kb'), a, b, m => hit(m)); st.lo = a; st.hi = b; };
  const PPS = () => Math.max(46, stage.clientHeight / (4.6 * Math.max(1, song.bpm / 100)));
  function render() {
    stage.className = st.view === 'stars' ? 'lane' : ''; layer = null; stage.scrollTop = 0; const sl = all.slice(st.from, st.to);
    if (st.view === 'stars') {
      const w = WHITES.filter(m => m >= st.lo && m <= st.hi), cw = 100 / w.length, p = PPS();
      stage.innerHTML = w.map(m => `<div class="col" style="--c:${COL[nameOf(m)]}"></div>`).join('') + `<div class="layer">${sl.filter(n => n.m !== null).map(n => { const b = isBlack(n.m), x = b ? w.indexOf(n.m - 1) + .5 : w.indexOf(n.m); return `<div class="nt ${b ? 'b' : ''}" data-i="${n.i}" style="left:${x * cw}%;width:${cw}%;bottom:${n.t * p}px;height:${Math.max(26, n.d * p - 8)}px"><svg viewBox="-12 -12 24 24"><path d="${STAR}" fill="${b ? '#16191a' : '#fff36b'}" stroke="${b ? '#fff' : '#0d3a40'}" stroke-width="1.500" stroke-linejoin="round"/></svg></div>`; }).join('')}</div>`; layer = $('.layer', stage);
    } else if (st.view === 'blocks') {
      const bars = layoutBars(song, sl, sl[0].t), u = Math.min(74, Math.max(38, (Math.min(W(), 980) - 42) / Math.max(4, Math.min(8, barL * 2)))); let h = '', lastI = -1;
      for (const b of bars) { if (b.p[0].i !== st.from && all[b.p[0].i].p && b.p[0].i !== lastI) h += '<span class="br"></span>'; const g = {}; b.p.forEach(p => { if (g[p.i]) g[p.i].d += p.d; else g[p.i] = { ...p }; });
        h += `<div class="meas">${Object.values(g).sort((x, y) => x.t - y.t).map(p => p.m === null ? `<button class="bl rest" data-i="${p.i}" style="--d:${p.d};--u:${u}px" aria-label="Rest"></button>` : `<button class="bl ${p.m >= 84 ? 'hh' : ''}" data-i="${p.i}" style="${st.colour ? cv(p.m) : '--c:#fff;--on:#0d3a40;border:3px solid #0d3a40'};--d:${p.d};--u:${u}px" aria-label="${nameOf(p.m, song.flats)}">${p.m >= 72 ? '<em></em>' : ''}${p.tied && lastI === p.i ? '' : st.letters ? nameOf(p.m, song.flats) : ''}</button>`).join('')}</div>`; lastI = b.p[b.p.length - 1].i; }
      stage.innerHTML = `<div class="blocks">${h}</div>`;
    } else stage.innerHTML = `<div class="score">${staffSVG(song, sl, sl[0].t, { width: Math.min(W(), 1100) - 20, colour: st.colour, letters: st.letters, meter: true, scale: W() > 700 ? 2.1 : 1.4 })}</div>`;
    mark2(true);
  }
  function mark2(jump) {
    $$('[data-i]', stage).forEach(e => { const i = +e.dataset.i; e.classList.toggle('done', i < st.i); e.classList.toggle('on', i === st.i); });
    kb.hint(st.mode === 'turn' && st.i < st.to ? all[st.i].m : 0);
    if (st.view !== 'stars') { const e = $('.on[data-i]', stage); if (e) { const a = e.getBoundingClientRect(), b = stage.getBoundingClientRect(), y = stage.scrollTop + a.top - b.top - b.height * .3; if (jump || a.bottom > b.bottom - 20 || a.top < b.top) stage.scrollTo({ top: y, behavior: jump || calm ? 'auto' : 'smooth' }); } }
    if (jump && st.mode === 'turn') { st.pos = endT(st.i); place(); }
  }
  const place = () => { if (layer) layer.style.transform = `translateY(${st.pos * PPS()}px)`; };
  const ui = () => { $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === st.view)); $('#col').hidden = $('#let').hidden = st.view === 'stars'; $('#col').setAttribute('aria-pressed', st.colour); $('#let').setAttribute('aria-pressed', st.letters); $('#tp').textContent = st.tempo + '%'; $('#listen').innerHTML = st.mode === 'listen' ? I.stop + 'Stop' : I.play + 'Listen'; $('#with').innerHTML = st.mode === 'with' ? I.stop + 'Stop' : 'Together'; $('#gotit').disabled = st.mode !== 'turn'; $$('[data-ph]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ph === (st.part ?? 'all'))); };
  const skip = () => { while (st.i < st.to && all[st.i].m === null) st.i++; };
  const reset = () => { st.i = st.from; st.miss = st.slips = st.hits = 0; skip(); mark2(true); };
  function turn() { st.mode = 'turn'; $('.count', over)?.remove(); reset(); ui(); }
  function hit(m, mic, sure) {
    if (!mic && !sure) Sound.note(m); if (st.mode !== 'turn' || st.i >= st.to) return; const n = all[st.i];
    if (sure || same(m, n.m, mic)) { if (mic || sure) kb.flash(n.m); if (!st.miss) st.hits++; st.miss = 0; st.i++; skip(); mark2(); if (st.i >= st.to) setTimeout(() => { if (st.i >= st.to && stage.isConnected) done(); }, 600); }
    else if (!mic) { st.miss++; st.slips++; kb.no(m); }
  }
  function done() {
    const tot = all.slice(st.from, st.to).filter(n => n.m !== null).length, q = st.hits / tot, k = q >= .9 ? 3 : q >= .7 ? 2 : 1, part = st.part !== undefined && st.part !== 'all', again = () => player(song, { ...o, view: st.view, colour: st.colour, letters: st.letters });
    if (part) { Sound.win(); confetti(); const nx = +st.part + 1; toast(nx < ph.length ? 'That part is ready. Here is the next one.' : 'Every part done. Now the whole song.'); return pick(nx < ph.length ? String(nx) : 'all'); }
    S.prog['song-' + song.id] = Math.max(got('song-' + song.id), k); S.last = song.id; finish(o.id, k, `You played all of ${esc(song.title)}.`, again, o.more);
  }
  function run(mode) {
    if (st.mode === mode) return turn(); st.mode = mode; st.i = st.from; Sound.wake(); st.pos = endT(st.from) - (mode === 'with' ? barL : .5); beatAt = null; if (mode === 'with') { const c = document.createElement('div'); c.className = 'count'; stage.appendChild(c); } mark2(true); ui(); last = performance.now();
  }
  function tick(now) {
    raf = requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (st.mode === 'turn') { const to = endT(Math.min(st.i, st.to)), d = to - st.pos; if (Math.abs(d) > .002) { st.pos += d * Math.min(1, dt * 11); place(); } return; }
    st.pos += dt * song.bpm / 60 * st.tempo / 100;
    if (st.mode === 'with') { const b = Math.floor(st.pos / compound + 1e-6); if (b !== beatAt) { beatAt = b; const st0 = endT(st.from), left = Math.ceil((st0 - st.pos) / compound - 1e-6); if (st.pos < endT(st.to)) Sound.click(((b * compound) % barL + barL) % barL < .01); const c = $('.count', over); if (c) { if (left > 0) c.textContent = left; else c.remove(); } } }
    let moved = false;
    while (st.i < st.to && all[st.i].t <= st.pos) {
      const n = all[st.i];
      if (!n.hit) { n.hit = moved = true; if (n.m !== null) { if (st.mode === 'listen') Sound.note(n.m, n.d * 60 / song.bpm); kb.flash(n.m, Math.max(130, n.d * 60000 / song.bpm / (st.tempo / 100) - 70)); } }
      if (st.pos < endT(st.i + 1)) break;
      n.hit = false; st.i++;
    }
    if (moved) mark2();
    if (st.pos >= endT(st.to)) { all.forEach(n => n.hit = false); turn(); }
    place();
  }
  function pick(p) { st.part = p; const k = +p; [st.from, st.to] = p === 'all' ? [0, all.length] : [ph[k], ph[k + 1] ?? all.length]; all.forEach(n => n.hit = false); $('.count', over)?.remove(); st.mode = 'turn'; st.i = st.from; skip(); render(); reset(); ui(); }
  $('.opts').onclick = e => { const v = e.target.closest('[data-view]')?.dataset.view; if (v) { st.view = v; S.view = v; save(); render(); ui(); } };
  $('#col').onclick = () => { st.colour = !st.colour; render(); ui(); }; $('#let').onclick = () => { st.letters = !st.letters; render(); ui(); };
  $('#zoom')?.addEventListener('click', e => { whole = !whole; e.currentTarget.setAttribute('aria-pressed', !whole); buildKeys(); render(); });
  $('#full').onclick = e => { const f = over.classList.toggle('full'); e.currentTarget.setAttribute('aria-pressed', f); };
  $('#toy')?.addEventListener('click', () => { const m = toyKey(song.id); toast(`Toy: slide to the star, lift the lid, then press the ${m >= 84 ? 'last' : m >= 72 ? 'higher' : 'lower'} ${nameOf(m)}. Its stars will show this tune.`); });
  $('#listen').onclick = () => { all.forEach(n => n.hit = false); run('listen'); }; $('#with').onclick = () => { all.forEach(n => n.hit = false); $('.count', over)?.remove(); run('with'); };
  $('#gotit').onclick = () => { if (st.i < st.to) { Sound.mic || Sound.note(all[st.i].m, 0, .5); hit(0, false, true); } };
  const sp = d => { st.tempo = Math.min(150, Math.max(40, st.tempo + d)); S.tempo[song.id] = st.tempo; save(); ui(); }; $('#slow').onclick = () => sp(-10); $('#fast').onclick = () => sp(10);
  $('.dock').addEventListener('click', e => { const p = e.target.closest('[data-ph]')?.dataset.ph; if (p) pick(p); });
  stage.onclick = e => { const i = e.target.closest('[data-i]')?.dataset.i; if (i && st.mode === 'turn') { st.i = +i; skip(); if (all[st.i]?.m) Sound.note(all[st.i].m); mark2(); } };
  $('#del')?.addEventListener('click', () => { const at = S.mine.findIndex(x => x.id === song.id), gone = S.mine.splice(at, 1)[0]; save(); close(); undo = gone; toastUndo(gone); });
  const ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(() => stage.isConnected && render(), 120); }); let w0 = false;
  buildKeys(); skip(); render(); ui(); onNote = hit; raf = requestAnimationFrame(t0 => { last = t0; tick(t0); }); ro.observe(stage);
  onClose = () => { cancelAnimationFrame(raf); ro.disconnect(); };
}
let undo = null;
function toastUndo(s) { const e = $('#toast'); e.innerHTML = ''; e.append('Removed. '); const b = document.createElement('button'); b.textContent = 'Undo'; b.style.cssText = 'text-decoration:underline;pointer-events:auto;min-height:32px'; b.onclick = () => { S.mine.unshift(s); save(); e.classList.remove('on'); tabs[tab](); }; e.append(b); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 6000); }

/* ---- add music ---- */
function importer() {
  show(`<div class="sheet">${bar('Add music')}<div class="wrap"><label class="drop" id="drop"><h2>Choose a music file</h2><span class="soft">MusicXML, MXL, MIDI or ABC</span><input type="file" id="file" style="max-width:290px"></label><label>Or paste ABC text<textarea id="abc" rows="6" spellcheck="false" placeholder="T:My tune&#10;M:4/4&#10;L:1/4&#10;K:C&#10;C C G G | A A G2 |">${esc(S.paste)}</textarea></label><div><button class="btn go" id="read">Read this tune</button></div><div id="res" aria-live="polite" style="display:grid;gap:16px"></div></div></div>`);
  const fail = e => $('#res').innerHTML = `<p class="err">${esc(e.message || 'That file could not be read.')}</p>`;
  $('#abc').oninput = e => { S.paste = e.target.value; save(); };
  $('#read').onclick = () => { try { chosen([parseABC($('#abc').value)]); } catch (e) { fail(e); } };
  const take = f => f && readMusicFile(f).then(chosen).catch(fail); $('#file').onchange = e => take(e.target.files[0]);
  const d = $('#drop'); d.ondragover = e => e.preventDefault(); d.ondrop = e => { e.preventDefault(); take(e.dataTransfer.files[0]); };
  function chosen(parts) {
    let p = 0; const title = parts[0].title === 'Untitled' ? 'My tune' : parts[0].title;
    $('#res').innerHTML = `<label>Name<input id="nm" value="${esc(title)}"></label>${parts.length > 1 ? `<label>Which line is the tune?<select id="pt">${parts.map((x, i) => `<option value="${i}">${esc(x.part)} (${x.notes.filter(n => n.m !== null).length} notes)</option>`).join('')}</select></label>` : ''}<p id="fit"></p><div style="background:#fff;border-radius:20px;padding:10px;overflow:hidden" id="pv"></div><div class="rowf"><button class="btn go" id="keep">Save and play</button></div>`;
    let s; const up = () => { s = fitToPiano(parts[p]); const f = s.fit, a = Math.abs(f.shift); $('#fit').textContent = (f.shift ? `Moved ${a} ${a === 1 ? 'key' : 'keys'} ${f.shift > 0 ? 'up' : 'down'} to suit this piano. ` : 'It already fits this piano. ') + (f.black ? `It uses black keys ${f.black} ${f.black === 1 ? 'time' : 'times'}. ` : 'It uses only the coloured keys. ') + (f.folded ? `${f.folded} notes were too far away and moved by an octave.` : ''); $('#pv').innerHTML = staffSVG(s, s.notes.slice(0, 16), -(s.pick || 0), { width: $('#pv').clientWidth - 20, colour: 1, letters: 1, meter: 1, scale: 1.6 }); };
    up(); $('#pt')?.addEventListener('change', e => { p = +e.target.value; up(); });
    $('#keep').onclick = () => { const x = { ...s, id: 'my' + Date.now().toString(36), title: $('#nm').value.trim() || 'My tune', bpm: s.bpm || 96 }; delete x.fit; delete x.part; S.mine.unshift(x); S.paste = ''; save(); player(x); };
    $('#res').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/* ---- every symbol in one place ---- */
function chart() {
  const one = (ns, o = {}) => staffSVG({ time: o.time || [4, 4], flats: o.flats }, ns.map(([m, d]) => ({ m, d })), 0, { width: o.wide ? 330 : 190, scale: o.wide ? 1.5 : 1.7, colour: true, letters: true, only: !o.bars, meter: o.meter });
  const fig = (svg, name, say) => `<figure>${svg}<figcaption><b>${name}</b>${say}</figcaption></figure>`, sec = (t, p, a, w = '') => `<section><h2>${t}</h2>${p ? `<p>${p}</p>` : ''}<div class="sym ${w}">${a.join('')}</div></section>`;
  const row = (ms, fl) => `<div class="paper">${staffSVG({ time: [ms.length, 4], flats: fl }, ms.map(m => ({ m, d: 1 })), 0, { width: Math.min(innerWidth, 980) - 62, scale: Math.min(2.2, (Math.min(innerWidth, 980) - 62) / 250), colour: true, letters: true, only: true })}</div>`;
  const up = WHITES.slice(0, 8), hi = WHITES.slice(7), bl = Array.from({ length: 25 }, (_, i) => LOW + i).filter(isBlack);
  show(`<div class="sheet">${bar('All the notation')}<div class="wrap guide" style="max-width:980px;gap:30px">
  ${sec('How long a note lasts', 'A solid oval is short. An open oval is long. The stem and tail do the rest.', [fig(one([[67, 4]]), 'Whole note', '4 beats. Open, no stem'), fig(one([[67, 3]]), 'Dotted half note', '3 beats'), fig(one([[67, 2]]), 'Half note', '2 beats: ta-a. Open, with a stem'), fig(one([[67, 1.5]]), 'Dotted quarter note', '1½ beats'), fig(one([[67, 1]]), 'Quarter note', '1 beat: ta. Solid, with a stem'), fig(one([[67, .5]]), 'Eighth note', '½ beat. One tail'), fig(one([[67, .5], [67, .5]]), 'Two eighth notes', '1 beat: ti-ti. Tails join into a beam'), fig(one([[67, .25], [67, .25], [67, .25], [67, .25]]), 'Four sixteenth notes', '1 beat. Two beams')])}
  ${sec('Silence', 'A rest means wait, and keep counting.', [fig(one([[null, 4]]), 'Whole rest', '4 beats. Hangs from the line'), fig(one([[null, 2]]), 'Half rest', '2 beats. Sits on the line'), fig(one([[null, 1]]), 'Quarter rest', '1 beat'), fig(one([[null, .5]]), 'Eighth rest', '½ beat'), fig(one([[null, .25]]), 'Sixteenth rest', '¼ beat')])}
  <section><h2>Where each coloured key is written</h2><p>The left half of the piano comes first. Its lowest C is middle C in written music, on its own short line. Then the right half, up to the last C. Each step along the keys is one step up: line, space, line, space.</p>${row(up)}${row(hi)}</section>
  <section><h2>The black keys</h2><p>Each one has two names. A sharp (♯) is just to the right of its white key. A flat (♭) is just to the left.</p>${row(bl.slice(0, 5))}${row(bl.slice(0, 5), true)}</section>
  ${sec('Signs around the notes', '', [fig(one([[66, 1], [65, 1]], { wide: 1 }), 'Sharp, then natural', 'Up to the black key, then back to the white one'), fig(one([[64, 1], [67, 1], [72, 2], [67, 4]], { bars: 1, wide: 1 }), 'Bar lines', 'Thin lines group the beats. The thick one is the end'), fig(one([[72, 1], [67, 2], [72, 1]], { bars: 1, wide: 1, time: [2, 4] }), 'Tie', 'A curve joins two notes into one long one'), fig(one([[67, 1], [67, 1], [67, 2]], { meter: 1, wide: 1 }), 'Clef and time signature', 'The curl circles the G line. The top number is beats in a bar')], 'w')}
  </div></div>`);
}

/* ---- match the microphone to the toy's tuning ---- */
function tuner() {
  show(`${bar('Match your piano')}<div></div><div class="game"><div class="card" style="${cv(60)}">C</div><h2 id="msg">Set the toy to its piano sound, then press any red C three times</h2></div><div></div><div class="dock"><button class="btn" id="zero">Use standard tuning</button></div>`);
  const got = []; hear = raw => { let d = ((raw % 12) + 18) % 12 - 6; got.push(d); if (got.length >= 3) { const m = got.slice(-3).sort((a, b) => a - b); if (m[2] - m[0] < .5) { S.tune = +m[1].toFixed(2); save(); hear = null; Sound.win(); close(); toast('Matched. The app now knows your piano.'); } } };
  S.tune = 0; Sound.mic?.stop(); Sound.listen((m, raw) => hear?.(raw)).catch(() => { $('#msg').textContent = 'The microphone is blocked. Allow it in the browser settings for this site.'; }); onClose = () => { hear = null; };
  $('#zero').onclick = () => { S.tune = 0; save(); close(); };
}

/* ---- computer keyboard, back button, start ---- */
const PC = 'awsedftgyhujkolp;';
addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.repeat || e.metaKey || e.ctrlKey) return; if (e.key === 'Escape' && !over.hidden) return close(); const i = PC.indexOf(e.key.toLowerCase()); if (i >= 0) onNote?.(60 + i); });
if (window.top === window) { new MutationObserver(() => { if (!over.hidden && history.state !== 'o') history.pushState('o', ''); }).observe(over, { attributes: true, childList: true }); addEventListener('popstate', () => { if (!over.hidden) close(); }); }
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ tab })); const boot = d => go(tabs[d?.tab] ? d.tab : 'play'); hot?.ready ? hot.ready(boot) : boot(hot?.data);
if ('serviceWorker' in navigator && /github\.io$|localhost/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { });
}
