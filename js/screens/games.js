/** Short activities: find the note, copy me, and rhythm. */
import { save } from "../state.js";
import { $, $$, I, shuffle, confetti, show, bar, whenClosed } from "../ui.js";
import { input, same, micBtn } from "../input.js";
import { actId, award, nextAct, mark } from "../progress.js";
import { songBy } from "../library.js";
import { Sound } from "../audio/sound.js";
import { STAGES } from "../data/stages.js";
import { isBlack, nameOf, cv } from "../music/pitch.js";
import { starRow } from "../draw/stars.js";
import { keyboard } from "../draw/keyboard.js";
import { oneNote } from "../draw/notation.js";
import { player } from "./player.js";

export function finish(id, k, line, again, more) {
  award(id, k);
  Sound.win();
  navigator.vibrate?.([20, 40, 60]);
  const nx = nextAct();
  show(
    `<div class="win">${starRow(k)}<h1>${["", "You did it!", "Lovely playing!", "Beautiful!"][k]}</h1><p>${line}</p><div class="rowf" style="justify-content:center"><button class="btn" id="again">Again</button>${more && nx ? `<button class="btn go" id="nx">${I.play}Next</button>` : '<button class="btn go" id="x">Done</button>'}</div>${more && nx ? '<button class="pill" id="x">Finish for today</button>' : ""}</div>`,
  );
  confetti();
  $("#again").onclick = again;
  $("#nx")?.addEventListener("click", () => runAct(nx.st, nx.i));
  ($("#nx") || $("#x")).focus({ preventScroll: true });
}
export function runAct(st, i) {
  Sound.wake();
  const a = st.acts[i],
    id = actId(st, i),
    more = true;
  if (a[0] === "song") return player(songBy(a[1]), { view: a[2], colour: !!a[3], letters: !!a[4], id, more });
  if (a[0] === "echo") return echoGame({ title: a[1], set: st.set, len: a[2], id, more });
  if (a[0] === "rhythm") return rhythmGame({ title: a[1], lv: a[2], id, more });
  // new notes first, with two notes from earlier stages mixed in
  const at = STAGES.indexOf(st),
    old = [...new Set(STAGES.slice(0, at).flatMap((s) => s.set))].filter(
      (m) => !st.set.includes(m) && !isBlack(m),
    );
  let c = [];
  while (c.length < 6) c.push(...shuffle(st.set));
  c = [...c.slice(0, 6), ...shuffle(old.length ? old : st.set).slice(0, 2)];
  c = [c[0], ...shuffle(c.slice(1))];
  for (let k = 1; k < c.length; k++)
    if (c[k] === c[k - 1]) {
      const j = c.findIndex((m, q) => q > k && m !== c[k]);
      if (j > 0) [c[k], c[j]] = [c[j], c[k]];
    }
  findGame({ title: a[1], cards: c.map((m) => [m, a[2]]), id, more });
}

/* ---- game: find the note ---- */
export function findGame(o) {
  let k = 0,
    miss = 0,
    clean = 0,
    lock = false;
  const lo = Math.min(...o.cards.map((c) => c[0])) < 72 ? 60 : 72,
    hi = Math.max(...o.cards.map((c) => c[0])) > 72 ? 84 : 72;
  show(
    `${bar(o.title, micBtn())}<div></div><div class="game" id="g"></div><div class="kwrap" style="padding-inline:8px"><div id="kb" style="--kh:min(26vh,190px)"></div></div><div class="dock"><div class="rowf" style="justify-content:center"><button class="btn" id="hearit">Hear it</button><button class="btn" id="gotit">Got it</button></div></div>`,
  );
  const kb = keyboard($("#kb"), lo, hi, (m) => hit(m));
  const draw = () => {
    const [m, s] = o.cards[k];
    miss = 0;
    lock = false;
    $("#g").innerHTML =
      `<div class="dots">${o.cards.map((_, i) => `<i class="${i < k ? "y" : ""}"></i>`).join("")}</div>` +
      (/staff/.test(s)
        ? `<div class="card wide">${oneNote(m, s === "cstaff", false)}</div>`
        : `<div class="card" style="${s === "letter" ? "--c:#fff;--on:#0d3a40" : cv(m)}">${s === "letter" ? nameOf(m) : ""}</div>`);
  };
  const hit = (m, mic) => {
    if (!mic) Sound.note(m);
    if (lock) return;
    const [w, s] = o.cards[k];
    // a letter or colour names every octave; a written note names exactly one
    if (same(m, w, mic || !/staff/.test(s))) {
      lock = true;
      mark(w, s, !miss);
      if (!miss) clean++;
      kb.hint(0);
      if (mic) kb.flash(w);
      navigator.vibrate?.(18);
      save();
      $(".card").animate?.(
        [{ transform: "scale(1)" }, { transform: "scale(1.18) rotate(4deg)" }, { transform: "scale(0)" }],
        { duration: 480, easing: "ease-in", fill: "forwards" },
      );
      setTimeout(() => {
        if (!$("#g")) return;
        if (++k < o.cards.length) draw();
        else {
          const p = clean / o.cards.length;
          finish(
            o.id,
            p >= 0.85 ? 3 : p >= 0.6 ? 2 : 1,
            `${clean} of ${o.cards.length} found on the first try.`,
            () => findGame({ ...o, cards: shuffle(o.cards) }),
            o.more,
          );
        }
      }, 520);
    } else if (!mic) {
      miss++;
      kb.no(m);
      if (miss >= 2) kb.hint(w);
    }
  };
  input.onNote = hit;
  $("#hearit").onclick = () => {
    const m = o.cards[k][0];
    Sound.note(m);
    if (o.cards[k][1] === "colour") kb.flash(m);
  };
  $("#gotit").onclick = () => hit(o.cards[k][0]);
  draw();
}

/* ---- game: copy me ---- */
export function echoGame(o) {
  const N = 5;
  let r = 0,
    seq = [],
    at = 0,
    slips = 0,
    clean = 0,
    busy = true,
    ts = [];
  const hi = Math.max(...o.set) > 72 ? 84 : 72;
  show(
    `${bar(o.title, micBtn())}<div></div><div class="game"><div class="dots" id="d"></div><h1 id="who"></h1><div class="beats" id="b"></div></div><div class="kwrap" style="padding-inline:8px"><div id="kb" style="--kh:min(26vh,190px)"></div></div><div class="dock"><div class="rowf" style="justify-content:center"><button class="btn" id="rep">Hear it again</button><button class="btn" id="gotit">Got it</button></div></div>`,
  );
  const kb = keyboard($("#kb"), 60, hi, (m) => hit(m));
  whenClosed(() => ts.forEach(clearTimeout));
  const later = (f, t) => ts.push(setTimeout(f, t));
  const dots = () => {
    $("#d").innerHTML = Array.from({ length: N }, (_, i) => `<i class="${i < r ? "y" : ""}"></i>`).join("");
    $("#b").innerHTML = seq
      .map((_, i) => `<i style="--d:1" class="${!busy && i < at ? "on" : ""}"></i>`)
      .join("");
  };
  const play = () => {
    busy = true;
    at = 0;
    kb.hint(0);
    $("#who").textContent = "Listen";
    dots();
    seq.forEach((m, i) =>
      later(
        () => {
          Sound.note(m);
          if (r < 3) kb.flash(m, 380);
          $$("#b i")[i]?.classList.add("on");
        },
        500 + i * 620,
      ),
    );
    later(
      () => {
        busy = false;
        $("#who").textContent = "Your turn";
        dots();
      },
      700 + seq.length * 620,
    );
  };
  const next = () => {
    slips = 0;
    const len = Math.max(2, o.len - (r < 2 ? 1 : 0));
    do seq = Array.from({ length: len }, () => o.set[(Math.random() * o.set.length) | 0]);
    while (new Set(seq).size < 2);
    play();
  };
  const hit = (m, mic) => {
    if (!mic) Sound.note(m);
    if (busy) return;
    if (same(m, seq[at], mic)) {
      at++;
      kb.hint(0);
      if (mic) kb.flash(seq[at - 1]);
      dots();
      if (at === seq.length) {
        done();
      }
    } else if (!mic) {
      slips++;
      kb.no(m);
      if (slips >= 2) kb.hint(seq[at]);
    }
  };
  const done = () => {
    busy = true;
    if (slips < 2) clean++;
    r++;
    dots();
    navigator.vibrate?.(20);
    later(
      () =>
        r < N
          ? next()
          : finish(
              o.id,
              clean >= 4 ? 3 : clean >= 3 ? 2 : 1,
              `${clean} of ${N} patterns copied by ear.`,
              () => echoGame(o),
              o.more,
            ),
      700,
    );
  };
  input.onNote = hit;
  $("#rep").onclick = () => {
    if (!busy) play();
  };
  $("#gotit").onclick = () => {
    if (!busy) {
      at = seq.length;
      done();
    }
  };
  next();
}

/* ---- game: rhythm ---- */
export function rhythmGame(o) {
  const P = {
      1: [
        [1, 1, 1, 1],
        [1, 1, 2],
        [2, 1, 1],
        [2, 2],
      ],
      2: [
        [1, 1, 0.5, 0.5, 1],
        [0.5, 0.5, 1, 0.5, 0.5, 1],
        [0.5, 0.5, 0.5, 0.5, 2],
        [1, 0.5, 0.5, 2],
      ],
    }[o.lv],
    word = { 1: "ta", 2: "ta-a", 0.5: "ti" };
  let r = 0,
    clean = 0,
    taps = [],
    busy = true,
    ts = [];
  const B = 620;
  show(
    `${bar(o.title)}<div></div><div class="game"><div class="dots" id="d"></div><h1 id="who"></h1><div class="beats" id="b"></div><button class="pad f" id="pad">Tap</button></div><div></div><div class="dock"><div class="rowf" style="justify-content:center"><button class="btn" id="rep">Hear it again</button></div></div>`,
  );
  whenClosed(() => ts.forEach(clearTimeout));
  const later = (f, t) => ts.push(setTimeout(f, t));
  const play = () => {
    busy = true;
    taps = [];
    const p = P[r];
    $("#d").innerHTML = P.map((_, i) => `<i class="${i < r ? "y" : ""}"></i>`).join("");
    $("#who").textContent = "Listen";
    $("#b").innerHTML = p.map((d) => `<i style="--d:${d}">${word[d]}</i>`).join("");
    let t = 600;
    p.forEach((d, i) => {
      later(() => {
        Sound.note(67, d * 0.5, 1);
        $$("#b i").forEach((x, j) => x.classList.toggle("on", j === i));
      }, t);
      t += d * B;
    });
    later(() => {
      busy = false;
      $("#who").textContent = "Your turn";
      $$("#b i").forEach((x) => x.classList.remove("on"));
    }, t);
  };
  const check = () => {
    busy = true;
    const p = P[r],
      g = taps.slice(1).map((t, i) => t - taps[i]),
      e = p.slice(0, -1),
      u = g.reduce((a, b) => a + b, 0) / e.reduce((a, b) => a + b, 0),
      ok = g.every((x, i) => Math.abs(x / u - e[i]) < 0.38 * Math.max(0.7, e[i]));
    if (ok) clean++;
    $("#who").textContent = ok ? "That matched!" : "Good try. Listen once more.";
    navigator.vibrate?.(ok ? 25 : 8);
    if (ok || play.tried) {
      play.tried = false;
      r++;
    } else play.tried = true;
    later(
      () =>
        r < P.length
          ? play()
          : finish(
              o.id,
              clean >= 4 ? 3 : clean >= 2 ? 2 : 1,
              `${clean} of ${P.length} rhythms matched.`,
              () => rhythmGame(o),
              o.more,
            ),
      1100,
    );
  };
  $("#pad").onpointerdown = (e) => {
    e.preventDefault();
    tap();
  };
  $("#pad").onclick = (e) => {
    if (e.detail === 0) tap();
  };
  const tap = () => {
    Sound.note(67);
    navigator.vibrate?.(10);
    if (busy) return;
    taps.push(performance.now());
    $$("#b i").forEach((x, j) => x.classList.toggle("on", j === taps.length - 1));
    if (taps.length === P[r].length) check();
  };
  $("#rep").onclick = () => {
    if (!busy) play();
  };
  play();
}
