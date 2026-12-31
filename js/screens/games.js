/** Short activities: find the note, copy me, and rhythm. */
import { save } from "../state.js";
import { $, $$, esc, I, shuffle, confetti, show, bar, whenClosed } from "../ui.js";
import { input, same, micBtn } from "../input.js";
import { actId, actAfter, actName, award, nextAct, mark } from "../progress.js";
import { songBy } from "../library.js";
import { Sound } from "../audio/sound.js";
import { STAGES } from "../data/stages.js";
import { isBlack, nameOf, cv, colOf, colourWord, instrument } from "../music/pitch.js";
import { starRow } from "../draw/stars.js";
import { keyboard } from "../draw/keyboard.js";
import { oneNote } from "../draw/notation.js";
import { say } from "../cues.js";
import { player } from "./player.js";
import { scaleScreen } from "./scale.js";
import { beatScreen, patternScreen } from "./beat.js";
import { earGame } from "./ear.js";
import { drum, playTogether } from "./pulse.js";
import { compareRhythm } from "../music/timing.js";
import { timeline } from "../draw/timeline.js";
import { SCALES, PATTERNS } from "../music/theory.js";

/**
 * Awards the stars and shows the win screen.
 *
 * @param {string} id activity id, if the win counts towards the learning path
 * @param {number} stars 1 to 3
 * @param {string} line what was achieved (HTML)
 * @param {Function} again replays the activity
 * @param {boolean} [more] offer the next activity
 * @param {{label: string, go: Function}} [then] what to do next, away from the screen
 */
export function finish(id, stars, line, again, more, then) {
  award(id, stars);
  Sound.win();
  navigator.vibrate?.([20, 40, 60]);
  const next = more && (actAfter(id) || nextAct());

  const praise = ["", "A good start", "Nearly there", "You have it!"][stars];
  const forward = then
    ? `<button class="btn go" id="then">${esc(then.label)}</button>`
    : next
      ? `<button class="btn go" id="nx">${I.play}Next</button>`
      : '<button class="btn go" id="x">Done</button>';
  // Lessons in different stages can share a name, so a new stage is named too.
  const stage =
    next && !id.startsWith(next.st.id + "-") ? `${{ ...next.st, ...next.st[instrument.id] }.t}: ` : "";
  const coming = next ? `<p class="soft">Next: ${stage}${esc(actName(next.st.acts[next.i]))}</p>` : "";
  const stop =
    next || then ? `<button class="pill" id="x">${then ? "Done" : "Finish for today"}</button>` : "";
  show(
    `<div class="win">${starRow(stars)}<h1>${praise}</h1><p>${line}</p>${coming}<div class="rowf" style="justify-content:center"><button class="btn" id="again">Again</button>${forward}</div>${stop}</div>`,
    "screen",
  );
  confetti();
  $("#again").onclick = again;
  $("#nx")?.addEventListener("click", () => runAct(next.st, next.i));
  $("#then")?.addEventListener("click", then.go);
  ($("#then") || $("#nx") || $("#x")).focus({ preventScroll: true });
}

/** Eight flash cards: the stage's new notes, with two notes from earlier stages mixed in. */
function findCards(stage, style) {
  // the bass clef is only used for the left half of the piano
  const highest = /bstaff/.test(style) ? 72 : 84;
  const earlier = STAGES.slice(0, STAGES.indexOf(stage)).flatMap((s) => s.set);
  const old = [...new Set(earlier)].filter(
    (midi) =>
      instrument.keys.includes(midi) && !stage.set.includes(midi) && !isBlack(midi) && midi <= highest,
  );

  let fresh = [];
  while (fresh.length < 6) fresh.push(...shuffle(stage.set));
  let cards = [...fresh.slice(0, 6), ...shuffle(old.length ? old : stage.set).slice(0, 2)];
  // The first card is always a new note.
  cards = [cards[0], ...shuffle(cards.slice(1))];

  // Avoid the same note twice in a row.
  for (let i = 1; i < cards.length; i++) {
    if (cards[i] !== cards[i - 1]) continue;
    const other = cards.findIndex((midi, j) => j > i && midi !== cards[i]);
    if (other > 0) [cards[i], cards[other]] = [cards[other], cards[i]];
  }
  return cards;
}

/** The octave or two of the piano to show for these notes. The other toys are always shown whole. */
function keyRange(pitches) {
  const { keys } = instrument;
  if (!instrument.hasBlackKeys) return [keys[0], keys.at(-1)];
  return [Math.min(...pitches) < 72 ? 60 : 72, Math.max(...pitches) > 72 ? 84 : 72];
}

/** Starts activity `index` of a stage in the learning path. */
export function runAct(stage, index) {
  Sound.wake();
  const act = stage.acts[index];
  const [kind, title] = act;
  const id = actId(stage, index);
  const more = true;

  if (kind === "song") {
    const [, songId, view, colour, letters, clef] = act;
    player(songBy(songId), { view, colour: !!colour, letters: !!letters, clef, id, more });
  } else if (kind === "echo") {
    echoGame({ title, set: stage.set, len: act[2], id, more });
  } else if (kind === "rhythm") {
    rhythmGame({ title, lv: act[2], id, more });
  } else if (kind === "scale") {
    const scale = SCALES.find((item) => item.id === act[2]);
    scaleScreen({ title, scale, root: act[3], id, more });
  } else if (kind === "beat") {
    beatScreen({ title, time: [act[2], act[3]], id, more });
  } else if (kind === "pattern") {
    const pattern = PATTERNS.find((item) => item.name === act[2]);
    patternScreen({ title, pattern, id, more });
  } else if (kind === "ear") {
    earGame({ title, kind: act[2], id, more });
  } else {
    const style = act[2];
    findGame({ title, cards: findCards(stage, style).map((midi) => [midi, style]), id, more });
  }
}

/* ---- pieces shared by the games ---- */

/** Played it moves on without the app hearing anything, so it earns the first star and no more. */
export const takenOnTrust = (heard) =>
  `${heard ? "The app heard some of it. " : ""}To earn every star, turn on <b>Hear me</b> and let the app listen.`;

/** Progress dots, with the first `done` of them filled. */
const dotsHTML = (total, done) =>
  Array.from({ length: total }, (_, i) => `<i class="${i < done ? "y" : ""}"></i>`).join("");

/** Shows and says whose turn it is, for children who do not read yet. */
function callOut(icon, words) {
  $("#who").innerHTML = icon + words;
  say(words);
}

/** Timers that are cancelled when the screen closes. Call after show(). */
function screenTimers() {
  const timers = [];
  whenClosed(() => timers.forEach(clearTimeout));
  return (action, delay) => timers.push(setTimeout(action, delay));
}

/* ---- game: find the note ---- */

/** The card to find. Styles are "colour", "letter", or a clef from STAFF_CLEFS, with "c" in front for a coloured note. */
const STAFF_CLEFS = { staff: "treble", bstaff: "bass", gstaff: "grand" };

function cardHTML(midi, style) {
  if (/staff/.test(style)) {
    const note = oneNote(midi, style[0] === "c", false, STAFF_CLEFS[style.replace(/^c/, "")]);
    return `<div class="card wide ${/gstaff/.test(style) ? "tall" : ""}">${note}</div>`;
  }
  const look = style === "letter" ? "--c:#fff;--on:#0d3a40" : cv(midi);
  // A colour has a small letter too, because red and green look alike to about one boy in twelve.
  return `<div class="card ${style}" style="${look}">${nameOf(midi)}</div>`;
}

function popCard() {
  $(".card").animate?.(
    [{ transform: "scale(1)" }, { transform: "scale(1.18) rotate(4deg)" }, { transform: "scale(0)" }],
    { duration: 480, easing: "ease-in", fill: "forwards" },
  );
}

/**
 * Shows cards one at a time; play the matching key.
 *
 * @param {object} options title, cards ([midi, style] pairs), id, more
 */
export function findGame(options) {
  const { title, cards } = options;
  let index = 0;
  let misses = 0;
  let clean = 0; // cards found on the first try
  let unheard = 0; // cards passed with Played it, which the app has to take on trust
  let locked = false;

  const pitches = cards.map((card) => card[0]);
  const [low, high] = keyRange(pitches);
  show(
    `${bar(title, micBtn())}<div></div><div class="game" id="g"></div><div class="kwrap" style="padding-inline:8px"><div id="kb" style="--kh:min(26vh,190px)"></div></div><div class="dock"><div class="rowf" style="justify-content:center"><button class="btn" id="hearit">${I.ear}Hear it</button><button class="btn" id="gotit">${I.hand}Played it</button></div></div>`,
    "toy",
  );
  const keys = keyboard($("#kb"), low, high, (midi) => handleNote(midi));

  const draw = () => {
    const [midi, style] = cards[index];
    misses = 0;
    locked = false;
    $("#g").innerHTML = `<div class="dots">${dotsHTML(cards.length, index)}</div>` + cardHTML(midi, style);
    if (style === "colour") say(`Find ${colourWord(midi)}`);
    else if (style === "letter") say(`Find ${nameOf(midi).replace("♯", " sharp")}`);
  };

  const nextCard = () => {
    if (!$("#g")) return; // the screen was closed
    index++;
    if (index < cards.length) {
      draw();
      return;
    }
    const share = clean / cards.length;
    finish(
      options.id,
      share >= 0.85 ? 3 : share >= 0.6 ? 2 : 1,
      unheard ? takenOnTrust(clean) : `${clean} of ${cards.length} found on the first try.`,
      () => findGame({ ...options, cards: shuffle(cards) }),
      options.more,
    );
  };

  const found = (midi, style, fromMic, onTrust) => {
    locked = true;
    if (onTrust) {
      unheard++;
    } else {
      mark(midi, style, !misses);
      if (!misses) clean++;
    }
    keys.hint(0);
    if (fromMic) keys.flash(midi);
    navigator.vibrate?.(18);
    save();
    popCard();
    setTimeout(nextCard, 520);
  };

  const handleNote = (midi, fromMic) => {
    if (!fromMic) Sound.note(midi);
    if (locked) return;
    const [wanted, style] = cards[index];
    // a letter or a colour can be in several places; a written note is in exactly one
    const anyOf = { letter: (midi - wanted) % 12 === 0, colour: colOf(midi) === colOf(wanted) };
    if (anyOf[style] || same(midi, wanted, fromMic)) {
      found(wanted, style, fromMic);
    } else if (!fromMic) {
      misses++;
      keys.no(midi);
      if (misses >= 2) keys.hint(wanted);
    }
  };

  input.onNote = handleNote;
  $("#hearit").onclick = () => {
    const [midi, style] = cards[index];
    Sound.note(midi);
    if (style === "colour") keys.flash(midi);
  };
  $("#gotit").onclick = () => {
    if (!locked) found(...cards[index], false, true);
  };
  draw();
}

/* ---- game: copy me ---- */

const ECHO_ROUNDS = 5;

/**
 * Plays a short pattern; play it back.
 *
 * @param {object} options title, set (MIDI notes to use), len (pattern length), id, more
 */
export function echoGame(options) {
  let round = 0;
  let pattern = [];
  let position = 0; // how many notes of the pattern have been copied
  let slips = 0;
  let clean = 0; // rounds with fewer than two wrong keys
  let unheard = 0; // rounds passed with Played it
  let busy = true;

  const [, high] = keyRange(options.set);
  show(
    `${bar(options.title, micBtn())}<div></div><div class="game"><div class="dots" id="d"></div><h1 id="who"></h1><div class="beats" id="b"></div></div><div class="kwrap" style="padding-inline:8px"><div id="kb" style="--kh:min(26vh,190px)"></div></div><div class="dock"><div class="rowf" style="justify-content:center"><button class="btn" id="rep">${I.ear}Hear it again</button><button class="btn" id="gotit">${I.hand}Played it</button></div></div>`,
    "toy",
  );
  const keys = keyboard($("#kb"), 60, high, (midi) => handleNote(midi));
  const later = screenTimers();

  const drawDots = () => {
    $("#d").innerHTML = dotsHTML(ECHO_ROUNDS, round);
    $("#b").innerHTML = pattern
      .map((_, i) => `<i style="--d:1" class="${!busy && i < position ? "on" : ""}"></i>`)
      .join("");
  };

  const playPattern = () => {
    busy = true;
    position = 0;
    keys.hint(0);
    callOut(I.ear, "Listen");
    drawDots();
    pattern.forEach((midi, i) =>
      later(
        () => {
          Sound.note(midi);
          if (round < 3) keys.flash(midi, 380); // later rounds are by ear alone
          $$("#b i")[i]?.classList.add("on");
        },
        500 + i * 620,
      ),
    );
    later(
      () => {
        busy = false;
        callOut(I.hand, "Your turn");
        drawDots();
      },
      700 + pattern.length * 620,
    );
  };

  const newPattern = () => {
    slips = 0;
    // The first two rounds are one note shorter.
    const length = Math.max(2, options.len - (round < 2 ? 1 : 0));
    const randomNote = () => options.set[(Math.random() * options.set.length) | 0];
    do pattern = Array.from({ length }, randomNote);
    while (new Set(pattern).size < 2);
    playPattern();
  };

  const nextRound = () => {
    if (round < ECHO_ROUNDS) {
      newPattern();
      return;
    }
    finish(
      options.id,
      clean >= 4 ? 3 : clean >= 3 ? 2 : 1,
      unheard ? takenOnTrust(clean) : `${clean} of ${ECHO_ROUNDS} patterns copied by ear.`,
      () => echoGame(options),
      options.more,
    );
  };

  const completeRound = (onTrust = false) => {
    busy = true;
    if (onTrust) unheard++;
    else if (slips < 2) clean++;
    round++;
    drawDots();
    navigator.vibrate?.(20);
    later(nextRound, 700);
  };

  const handleNote = (midi, fromMic) => {
    if (!fromMic) Sound.note(midi);
    if (busy) return;
    if (same(midi, pattern[position], fromMic)) {
      position++;
      keys.hint(0);
      if (fromMic) keys.flash(pattern[position - 1]);
      drawDots();
      if (position === pattern.length) completeRound();
    } else if (!fromMic) {
      slips++;
      keys.no(midi);
      if (slips >= 2) keys.hint(pattern[position]);
    }
  };

  input.onNote = handleNote;
  $("#rep").onclick = () => {
    if (!busy) playPattern();
  };
  $("#gotit").onclick = () => {
    if (busy) return;
    position = pattern.length;
    completeRound(true);
  };
  newPattern();
}

/* ---- game: rhythm ---- */

// Note lengths in beats, by level.
const RHYTHMS = {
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
};
const RHYTHM_WORDS = { 1: "ta", 2: "ta-a", 0.5: "ti" };
const BEAT_MS = 620;

/** Highlights beat number `current` (-1 for none). */
const lightBeat = (current) => $$("#b i").forEach((beat, i) => beat.classList.toggle("on", i === current));

/**
 * Plays a rhythm; tap it back.
 *
 * @param {object} options title, lv (1 or 2), id, more
 */
export function rhythmGame(options) {
  const rhythms = RHYTHMS[options.lv];
  let round = 0;
  let clean = 0;
  let taps = []; // times in ms
  let busy = true;
  let retried = false; // each rhythm gets one second chance

  show(
    `${bar(options.title)}<div></div><div class="game"><div class="dots" id="d"></div><h1 id="who"></h1><div class="beats" id="b"></div><div id="strip"></div><button class="pad f" id="pad">Tap</button></div><div></div><div class="dock"><div class="rowf" style="justify-content:center"><button class="btn" id="rep">${I.ear}Hear it again</button></div></div>`,
    "toy",
  );
  const timers = [];
  const later = (action, delay) => timers.push(setTimeout(action, delay));
  let stopTogether = null;
  whenClosed(() => {
    timers.forEach(clearTimeout);
    stopTogether?.();
  });
  let strip;

  const playRhythm = () => {
    busy = true;
    taps = [];
    const lengths = rhythms[round];
    $("#d").innerHTML = dotsHTML(rhythms.length, round);
    callOut(I.ear, "Listen");
    $("#b").innerHTML = lengths.map((d) => `<i style="--d:${d}">${RHYTHM_WORDS[d]}</i>`).join("");

    let start = 0;
    const beats = lengths.map((d, i) => ({ at: (start += d) - d, strong: i === 0 }));
    strip = timeline($("#strip"), { beats, from: 0, to: start });

    let delay = 600;
    lengths.forEach((d, i) => {
      later(() => {
        Sound.note(67, d * 0.5, 1);
        lightBeat(i);
      }, delay);
      delay += d * BEAT_MS;
    });
    later(() => {
      busy = false;
      callOut(I.hand, "Your turn");
      lightBeat(-1);
    }, delay);
  };

  const nextRhythm = () => {
    if (round < rhythms.length) {
      playRhythm();
      return;
    }
    finish(
      options.id,
      clean >= 4 ? 3 : clean >= 2 ? 2 : 1,
      `${clean} of ${rhythms.length} rhythms matched.`,
      () => rhythmGame(options),
      options.more,
    );
  };

  const goOn = (matched) => {
    if (matched || retried) {
      retried = false;
      round++;
    } else {
      retried = true;
    }
    nextRhythm();
  };

  /** Shows the taps under the rhythm. After a miss, both are heard together, and the tap furthest off is named. */
  const check = () => {
    busy = true;
    const { matched, starts, played, worst } = compareRhythm(taps, rhythms[round], BEAT_MS);
    const near = 0.2; // beats
    played.forEach((at, i) => {
      const off = at - starts[i];
      strip.tap(at, Math.abs(off) <= near ? "with" : off < 0 ? "early" : "late");
    });
    navigator.vibrate?.(matched ? 25 : 8);
    if (matched) {
      clean++;
      $("#who").textContent = "That matched!";
      later(() => goOn(true), 1300);
      return;
    }
    const off = played[worst] - starts[worst];
    const which = `Tap ${worst + 1} came a little ${off < 0 ? "early" : "late"}`;
    $("#who").textContent = Math.abs(off) > near ? which : "Nearly. Try the same speed";
    later(() => {
      stopTogether = playTogether({
        clicks: starts.map((at) => ({ at: (at * BEAT_MS) / 1000, accent: 2 })),
        taps: played.map((at) => (at * BEAT_MS) / 1000),
        length: ((starts.at(-1) + 1) * BEAT_MS) / 1000,
        onFrame: (at) => strip.now(Math.max(0, (at * 1000) / BEAT_MS)),
        onEnd() {
          strip.now(null);
          later(() => goOn(false), 700);
        },
      });
    }, 900);
  };

  const tap = (at = performance.now()) => {
    drum();
    navigator.vibrate?.(10);
    if (busy) return;
    taps.push(at);
    lightBeat(taps.length - 1);
    if (taps.length === rhythms[round].length) check();
  };

  $("#pad").onpointerdown = (event) => {
    event.preventDefault();
    tap(event.timeStamp);
  };
  // A click with no pointer behind it comes from the keyboard or a screen reader.
  $("#pad").onclick = (event) => {
    if (event.detail === 0) tap();
  };
  $("#rep").onclick = () => {
    if (!busy) playRhythm();
  };
  playRhythm();
}
