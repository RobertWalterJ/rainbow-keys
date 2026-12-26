/** The song player: stars, blocks or notes, with listen, wait-for-me and play-together modes. */
import { refresh } from "../tabs.js";
import { state as S, save } from "../state.js";
import { $, $$, esc, over, I, toast, calm, confetti, show, close, bar, whenClosed } from "../ui.js";
import { input, same, micBtn } from "../input.js";
import { got } from "../progress.js";
import { Sound } from "../audio/sound.js";
import { ON_TOY, toyKey } from "../data/songs.js";
import { LOW, HIGH, isBlack, COL, nameOf, cv, WHITES } from "../music/pitch.js";
import { STAR } from "../draw/stars.js";
import { keyboard } from "../draw/keyboard.js";
import { staffSVG, layoutBars } from "../draw/notation.js";
import { finish } from "./games.js";

export function player(song, o = {}) {
  const st = {
    view: o.view || S.view || "blocks",
    colour: o.colour ?? true,
    letters: o.letters ?? true,
    mode: "turn",
    i: 0,
    pos: 0,
    from: 0,
    to: song.notes.length,
    tempo: S.tempo[song.id] || 100,
    miss: 0,
    slips: 0,
    hits: 0,
  };
  let t = -(song.pick || 0);
  const all = song.notes.map((n, i) => {
      const x = { ...n, i, t };
      t += n.d;
      return x;
    }),
    ph = all.filter((n) => n.p).map((n) => n.i);
  const ms = all.filter((n) => n.m !== null).map((n) => n.m),
    fits = Math.max(...ms) <= 72 ? [60, 72] : Math.min(...ms) >= 72 ? [72, 84] : null;
  let whole = true,
    kb,
    layer,
    raf = 0,
    last = 0,
    beatAt = null;
  const endT = (i) => (i < all.length ? all[i].t : t),
    compound = song.time[1] === 8 && song.time[0] % 3 === 0 ? 1.5 : 4 / song.time[1],
    barL = (4 * song.time[0]) / song.time[1];
  show(`${bar(song.title, S.mine.some((x) => x.id === song.id) ? '<button class="pill" id="del">Remove</button>' : "")}
  <div class="opts scroll"><span class="seg" role="group" aria-label="View">${[
    ["stars", "Stars"],
    ["blocks", "Blocks"],
    ["staff", "Notes"],
  ]
    .map(([v, l]) => `<button data-view="${v}">${l}</button>`)
    .join(
      "",
    )}</span><button class="pill" id="col">Colours</button><button class="pill" id="let">Letters</button><button class="pill" id="full" aria-pressed="false">Full page</button>${ON_TOY[song.id] ? '<button class="pill" id="toy">On the toy</button>' : ""}${fits ? '<button class="pill" id="zoom" aria-pressed="false">Big keys</button>' : ""}${micBtn()}</div>
  <div id="stage"></div><div class="kwrap"><div id="kb" style="--kh:min(20vh,150px)"></div></div>
  <div class="dock"><div class="big"><button class="btn" id="listen"></button><button class="btn" id="with"></button><button class="btn go" id="gotit">${I.hand}Got it</button></div><div class="scroll"><span class="tempo"><button id="slow" aria-label="Slower">−</button><span id="tp"></span><button id="fast" aria-label="Faster">+</button></span>${ph.length > 1 ? `<button class="pill" data-ph="all">Whole song</button>${ph.map((_, i) => `<button class="pill" data-ph="${i}">Part ${i + 1}</button>`).join("")}` : ""}</div></div>`);
  const stage = $("#stage"),
    W = () => stage.clientWidth;
  const buildKeys = () => {
    const [a, b] = whole || !fits ? [LOW, HIGH] : fits;
    kb = keyboard($("#kb"), a, b, (m) => hit(m));
    st.lo = a;
    st.hi = b;
  };
  const PPS = () => Math.max(46, stage.clientHeight / (4.6 * Math.max(1, song.bpm / 100)));
  function render() {
    stage.className = st.view === "stars" ? "lane" : "";
    layer = null;
    stage.scrollTop = 0;
    const sl = all.slice(st.from, st.to);
    if (st.view === "stars") {
      const w = WHITES.filter((m) => m >= st.lo && m <= st.hi),
        cw = 100 / w.length,
        p = PPS();
      stage.innerHTML =
        w.map((m) => `<div class="col" style="--c:${COL[nameOf(m)]}"></div>`).join("") +
        `<div class="layer">${sl
          .filter((n) => n.m !== null)
          .map((n) => {
            const b = isBlack(n.m),
              x = b ? w.indexOf(n.m - 1) + 0.5 : w.indexOf(n.m);
            return `<div class="nt ${b ? "b" : ""}" data-i="${n.i}" style="left:${x * cw}%;width:${cw}%;bottom:${n.t * p}px;height:${Math.max(26, n.d * p - 8)}px"><svg viewBox="-12 -12 24 24"><path d="${STAR}" fill="${b ? "#16191a" : "#fff36b"}" stroke="${b ? "#fff" : "#0d3a40"}" stroke-width="1.500" stroke-linejoin="round"/></svg></div>`;
          })
          .join("")}</div>`;
      layer = $(".layer", stage);
    } else if (st.view === "blocks") {
      const bars = layoutBars(song, sl, sl[0].t),
        u = Math.min(74, Math.max(38, (Math.min(W(), 980) - 42) / Math.max(4, Math.min(8, barL * 2))));
      let h = "",
        lastI = -1;
      for (const b of bars) {
        if (b.p[0].i !== st.from && all[b.p[0].i].p && b.p[0].i !== lastI) h += '<span class="br"></span>';
        const g = {};
        b.p.forEach((p) => {
          if (g[p.i]) g[p.i].d += p.d;
          else g[p.i] = { ...p };
        });
        h += `<div class="meas">${Object.values(g)
          .sort((x, y) => x.t - y.t)
          .map((p) =>
            p.m === null
              ? `<button class="bl rest" data-i="${p.i}" style="--d:${p.d};--u:${u}px" aria-label="Rest"></button>`
              : `<button class="bl ${p.m >= 84 ? "hh" : ""}" data-i="${p.i}" style="${st.colour ? cv(p.m) : "--c:#fff;--on:#0d3a40;border:3px solid #0d3a40"};--d:${p.d};--u:${u}px" aria-label="${nameOf(p.m, song.flats)}">${p.m >= 72 ? "<em></em>" : ""}${p.tied && lastI === p.i ? "" : st.letters ? nameOf(p.m, song.flats) : ""}</button>`,
          )
          .join("")}</div>`;
        lastI = b.p[b.p.length - 1].i;
      }
      stage.innerHTML = `<div class="blocks">${h}</div>`;
    } else
      stage.innerHTML = `<div class="score">${staffSVG(song, sl, sl[0].t, { width: Math.min(W(), 1100) - 20, colour: st.colour, letters: st.letters, meter: true, scale: W() > 700 ? 2.1 : 1.4 })}</div>`;
    mark2(true);
  }
  function mark2(jump) {
    $$("[data-i]", stage).forEach((e) => {
      const i = +e.dataset.i;
      e.classList.toggle("done", i < st.i);
      e.classList.toggle("on", i === st.i);
    });
    kb.hint(st.mode === "turn" && st.i < st.to ? all[st.i].m : 0);
    if (st.view !== "stars") {
      const e = $(".on[data-i]", stage);
      if (e) {
        const a = e.getBoundingClientRect(),
          b = stage.getBoundingClientRect(),
          y = stage.scrollTop + a.top - b.top - b.height * 0.3;
        if (jump || a.bottom > b.bottom - 20 || a.top < b.top)
          stage.scrollTo({ top: y, behavior: jump || calm ? "auto" : "smooth" });
      }
    }
    if (jump && st.mode === "turn") {
      st.pos = endT(st.i);
      place();
    }
  }
  const place = () => {
    if (layer) layer.style.transform = `translateY(${st.pos * PPS()}px)`;
  };
  const ui = () => {
    $$("[data-view]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === st.view));
    $("#col").hidden = $("#let").hidden = st.view === "stars";
    $("#col").setAttribute("aria-pressed", st.colour);
    $("#let").setAttribute("aria-pressed", st.letters);
    $("#tp").textContent = st.tempo + "%";
    $("#listen").innerHTML = st.mode === "listen" ? I.stop + "Stop" : I.play + "Listen";
    $("#with").innerHTML = st.mode === "with" ? I.stop + "Stop" : "Together";
    $("#gotit").disabled = st.mode !== "turn";
    $$("[data-ph]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.ph === (st.part ?? "all")));
  };
  const skip = () => {
    while (st.i < st.to && all[st.i].m === null) st.i++;
  };
  const reset = () => {
    st.i = st.from;
    st.miss = st.slips = st.hits = 0;
    skip();
    mark2(true);
  };
  function turn() {
    st.mode = "turn";
    $(".count", over)?.remove();
    reset();
    ui();
  }
  function hit(m, mic, sure) {
    if (!mic && !sure) Sound.note(m);
    if (st.mode !== "turn" || st.i >= st.to) return;
    const n = all[st.i];
    if (sure || same(m, n.m, mic)) {
      if (mic || sure) kb.flash(n.m);
      if (!st.miss) st.hits++;
      st.miss = 0;
      st.i++;
      skip();
      mark2();
      if (st.i >= st.to)
        setTimeout(() => {
          if (st.i >= st.to && stage.isConnected) done();
        }, 600);
    } else if (!mic) {
      st.miss++;
      st.slips++;
      kb.no(m);
    }
  }
  function done() {
    const tot = all.slice(st.from, st.to).filter((n) => n.m !== null).length,
      q = st.hits / tot,
      k = q >= 0.9 ? 3 : q >= 0.7 ? 2 : 1,
      part = st.part !== undefined && st.part !== "all",
      again = () => player(song, { ...o, view: st.view, colour: st.colour, letters: st.letters });
    if (part) {
      Sound.win();
      confetti();
      const nx = +st.part + 1;
      toast(
        nx < ph.length ? "That part is ready. Here is the next one." : "Every part done. Now the whole song.",
      );
      return pick(nx < ph.length ? String(nx) : "all");
    }
    S.prog["song-" + song.id] = Math.max(got("song-" + song.id), k);
    S.last = song.id;
    finish(o.id, k, `You played all of ${esc(song.title)}.`, again, o.more);
  }
  function run(mode) {
    if (st.mode === mode) return turn();
    st.mode = mode;
    st.i = st.from;
    Sound.wake();
    st.pos = endT(st.from) - (mode === "with" ? barL : 0.5);
    beatAt = null;
    if (mode === "with") {
      const c = document.createElement("div");
      c.className = "count";
      stage.appendChild(c);
    }
    mark2(true);
    ui();
    last = performance.now();
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (st.mode === "turn") {
      const to = endT(Math.min(st.i, st.to)),
        d = to - st.pos;
      if (Math.abs(d) > 0.002) {
        st.pos += d * Math.min(1, dt * 11);
        place();
      }
      return;
    }
    st.pos += (((dt * song.bpm) / 60) * st.tempo) / 100;
    if (st.mode === "with") {
      const b = Math.floor(st.pos / compound + 1e-6);
      if (b !== beatAt) {
        beatAt = b;
        const st0 = endT(st.from),
          left = Math.ceil((st0 - st.pos) / compound - 1e-6);
        if (st.pos < endT(st.to)) Sound.click((((b * compound) % barL) + barL) % barL < 0.01);
        const c = $(".count", over);
        if (c) {
          if (left > 0) c.textContent = left;
          else c.remove();
        }
      }
    }
    let moved = false;
    while (st.i < st.to && all[st.i].t <= st.pos) {
      const n = all[st.i];
      if (!n.hit) {
        n.hit = moved = true;
        if (n.m !== null) {
          if (st.mode === "listen") Sound.note(n.m, (n.d * 60) / song.bpm);
          kb.flash(n.m, Math.max(130, (n.d * 60000) / song.bpm / (st.tempo / 100) - 70));
        }
      }
      if (st.pos < endT(st.i + 1)) break;
      n.hit = false;
      st.i++;
    }
    if (moved) mark2();
    if (st.pos >= endT(st.to)) {
      all.forEach((n) => (n.hit = false));
      turn();
    }
    place();
  }
  function pick(p) {
    st.part = p;
    const k = +p;
    [st.from, st.to] = p === "all" ? [0, all.length] : [ph[k], ph[k + 1] ?? all.length];
    all.forEach((n) => (n.hit = false));
    $(".count", over)?.remove();
    st.mode = "turn";
    st.i = st.from;
    skip();
    render();
    reset();
    ui();
  }
  $(".opts").onclick = (e) => {
    const v = e.target.closest("[data-view]")?.dataset.view;
    if (v) {
      st.view = v;
      S.view = v;
      save();
      render();
      ui();
    }
  };
  $("#col").onclick = () => {
    st.colour = !st.colour;
    render();
    ui();
  };
  $("#let").onclick = () => {
    st.letters = !st.letters;
    render();
    ui();
  };
  $("#zoom")?.addEventListener("click", (e) => {
    whole = !whole;
    e.currentTarget.setAttribute("aria-pressed", !whole);
    buildKeys();
    render();
  });
  $("#full").onclick = (e) => {
    const f = over.classList.toggle("full");
    e.currentTarget.setAttribute("aria-pressed", f);
  };
  $("#toy")?.addEventListener("click", () => {
    const m = toyKey(song.id);
    toast(
      `Toy: slide to the star, lift the lid, then press the ${m >= 84 ? "last" : m >= 72 ? "higher" : "lower"} ${nameOf(m)}. Its stars will show this tune.`,
    );
  });
  $("#listen").onclick = () => {
    all.forEach((n) => (n.hit = false));
    run("listen");
  };
  $("#with").onclick = () => {
    all.forEach((n) => (n.hit = false));
    $(".count", over)?.remove();
    run("with");
  };
  $("#gotit").onclick = () => {
    if (st.i < st.to) {
      Sound.mic || Sound.note(all[st.i].m, 0, 0.5);
      hit(0, false, true);
    }
  };
  const sp = (d) => {
    st.tempo = Math.min(150, Math.max(40, st.tempo + d));
    S.tempo[song.id] = st.tempo;
    save();
    ui();
  };
  $("#slow").onclick = () => sp(-10);
  $("#fast").onclick = () => sp(10);
  $(".dock").addEventListener("click", (e) => {
    const p = e.target.closest("[data-ph]")?.dataset.ph;
    if (p) pick(p);
  });
  stage.onclick = (e) => {
    const i = e.target.closest("[data-i]")?.dataset.i;
    if (i && st.mode === "turn") {
      st.i = +i;
      skip();
      if (all[st.i]?.m) Sound.note(all[st.i].m);
      mark2();
    }
  };
  $("#del")?.addEventListener("click", () => {
    const at = S.mine.findIndex((x) => x.id === song.id),
      gone = S.mine.splice(at, 1)[0];
    save();
    close();
    toastUndo(gone);
  });
  const ro = new ResizeObserver(() => {
    clearTimeout(ro.t);
    ro.t = setTimeout(() => stage.isConnected && render(), 120);
  });
  buildKeys();
  skip();
  render();
  ui();
  input.onNote = hit;
  raf = requestAnimationFrame((t0) => {
    last = t0;
    tick(t0);
  });
  ro.observe(stage);
  whenClosed(() => {
    cancelAnimationFrame(raf);
    ro.disconnect();
  });
}

function toastUndo(s) {
  const e = $("#toast");
  e.innerHTML = "";
  e.append("Removed. ");
  const b = document.createElement("button");
  b.textContent = "Undo";
  b.style.cssText = "text-decoration:underline;pointer-events:auto;min-height:32px";
  b.onclick = () => {
    S.mine.unshift(s);
    save();
    e.classList.remove("on");
    refresh();
  };
  e.append(b);
  e.classList.add("on");
  setTimeout(() => e.classList.remove("on"), 6000);
}
