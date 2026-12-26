/**
 * Little ones: for children of about one and two, with a grown-up.
 *
 * There is nothing to read, no wrong answer and no end. The child touches the real piano; the phone sits
 * behind the keys, listens, and answers with colour and a star with a face. Touching the screen works too.
 */
import { $, bar, calm, show, whenClosed, close, toast } from "../ui.js";
import { input, micBtn } from "../input.js";
import { Sound } from "../audio/sound.js";
import { songBy } from "../library.js";
import { LOW, HIGH, WHITES, colOf, cv, isBlack, nameOf } from "../music/pitch.js";
import { STAR, starFriend } from "../draw/stars.js";
import { keyboard } from "../draw/keyboard.js";

const EASY_SONGS = ["rain", "buns", "mary", "twinkle"];
const HOLD_TO_LEAVE = 900; // milliseconds, so that a small hand does not leave by accident

const GAMES = [
  {
    id: "wake",
    name: "Wake the star",
    mood: "asleep",
    colour: "#fff36b",
    say: "Any note wakes the star. When it is quiet, the star falls asleep.",
    start: wakeGame,
  },
  {
    id: "paint",
    name: "Star shower",
    mood: "awake",
    colour: colOf(67),
    say: "Every note throws a star of its own colour. Low on the left, high on the right.",
    start: paintGame,
  },
  {
    id: "find",
    name: "Find my colour",
    mood: "awake",
    colour: colOf(60),
    say: "One big colour at a time. Say it, point to it, and let your child press it.",
    start: findGame,
  },
  {
    id: "song",
    name: "Star song",
    mood: "awake",
    colour: colOf(69),
    say: "Any key plays the next note of a real song.",
    start: songGame,
  },
];

/** The choice of games, written for the grown-up. */
export function littleOnes() {
  const tiles = GAMES.map(
    (game) =>
      `<button class="lgame" data-game="${game.id}">${starFriend(game.mood, game.colour)}<b>${game.name}</b><span>${game.say}</span></button>`,
  ).join("");
  show(`<div class="sheet">${bar("Little ones", micBtn())}<div class="wrap little">
    <p>For about one to three years old, together with you. Stand the phone behind the piano and let your child play the <b>real keys</b>. ${Sound.canListen() ? "Turn on <b>Hear my piano</b> first, with the toy on its piano sound." : "This version cannot hear the piano, so tap the screen as they play."}</p>
    <div class="lgames">${tiles}</div>
    <p class="soft sm">A few minutes is plenty. Before about two, singing, bouncing and banging on real keys teach more than any screen, so treat this as a light show for your playing. Hold the arrow to leave a game.</p>
  </div></div>`);
  $(".lgames").onclick = (event) => {
    const id = event.target.closest("[data-game]")?.dataset.game;
    GAMES.find((game) => game.id === id)?.start();
  };
}

/** A full screen with nothing on it but the game and a back arrow that must be held. */
function openGame(name, content, withKeys = false) {
  Sound.wake();
  show(
    `<div class="lstage" aria-label="${name}">${content}<button class="ico lhold" id="leave" aria-label="Hold to leave"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button></div>${withKeys ? '<div class="kwrap lkeys"><div id="kb"></div></div>' : ""}`,
  );
  const leave = $("#leave");
  let timer;
  leave.onpointerdown = () => {
    leave.classList.add("holding");
    timer = setTimeout(littleOnes, HOLD_TO_LEAVE);
  };
  leave.onpointerup = leave.onpointerleave = () => {
    if (leave.classList.contains("holding") && $("#leave")) toast("Hold the arrow to leave.");
    leave.classList.remove("holding");
    clearTimeout(timer);
  };
  // from a keyboard or a screen reader there is no pointer to hold
  leave.onclick = (event) => event.detail === 0 && close();
  return $(".lstage");
}

/** Moves a heard note onto the 25 keys: the microphone is only sure of the note's name. */
function onPiano(midi) {
  while (midi < LOW) midi += 12;
  while (midi > HIGH) midi -= 12;
  return midi;
}

/** Sends every note to `play(midi)`: from the piano, the computer keyboard, or a finger anywhere on the stage. */
function listenEverywhere(stage, play) {
  input.onNote = (midi, heard) => {
    if (!heard) Sound.note(midi);
    play(onPiano(midi));
  };
  stage.addEventListener("pointerdown", (event) => {
    if (event.target.closest("#leave")) return;
    const column = Math.floor((event.clientX / innerWidth) * WHITES.length);
    const midi = WHITES[Math.min(WHITES.length - 1, column)];
    Sound.note(midi);
    navigator.vibrate?.(8);
    play(midi);
  });
}

function hop(element, height = 40) {
  if (calm) return;
  element.animate(
    [
      { transform: "none" },
      { transform: `translateY(-${height}px) scale(1.12) rotate(5deg)`, offset: 0.35 },
      { transform: "translateY(0) scale(1.08,.9)", offset: 0.7 },
      { transform: "none" },
    ],
    { duration: 520, easing: "ease-out" },
  );
}

/** A small burst of stars that clears itself away. */
function burst(stage, x, y, colour, count = 7) {
  if (calm) count = 1;
  for (let i = 0; i < count; i++) {
    const star = document.createElement("div");
    star.className = "lbit";
    star.style.cssText = `left:${x}px;top:${y}px`;
    star.innerHTML = `<svg viewBox="-12 -12 24 24"><path d="${STAR}" fill="${colour}" stroke="#fff" stroke-width="1.200"/></svg>`;
    stage.append(star);
    const angle = (i / count) * Math.PI * 2 + Math.random();
    const far = calm ? 0 : 90 + Math.random() * 130;
    star
      .animate(
        [
          { transform: "translate(-50%,-50%) scale(.3)", opacity: 1 },
          {
            transform: `translate(calc(-50% + ${Math.cos(angle) * far}px),calc(-50% + ${Math.sin(angle) * far}px)) scale(1) rotate(140deg)`,
            opacity: 0,
          },
        ],
        { duration: 1100, easing: "cubic-bezier(.1,.7,.3,1)" },
      )
      .finished.finally(() => star.remove());
  }
}

/* ---- wake the star: sound and silence ---- */

function wakeGame() {
  const stage = openGame(
    "Wake the star",
    `<div class="lhero" id="hero">${starFriend("asleep", "#cfdcf2")}</div>`,
  );
  stage.classList.add("night");
  const hero = $("#hero");
  let sleepTimer;

  const sleep = () => {
    hero.innerHTML = starFriend("asleep", "#cfdcf2");
    stage.classList.add("night");
    stage.style.removeProperty("--glow");
  };
  listenEverywhere(stage, (midi) => {
    hero.innerHTML = starFriend("awake", isBlack(midi) ? "#fff36b" : colOf(midi));
    stage.classList.remove("night");
    hop(hero);
    const box = hero.getBoundingClientRect();
    burst(stage, box.x + box.width / 2, box.y + box.height / 2, "#fff36b", 5);
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(sleep, 2600);
  });
  whenClosed(() => clearTimeout(sleepTimer));
}

/* ---- star shower: every note answers ---- */

function paintGame() {
  const stage = openGame("Star shower", "");
  stage.classList.add("night");
  listenEverywhere(stage, (midi) => {
    const x = ((midi - LOW + 0.5) / (HIGH - LOW + 1)) * stage.clientWidth;
    const y = stage.clientHeight * (0.3 + Math.random() * 0.45);
    const star = document.createElement("div");
    star.className = "lbig";
    star.style.cssText = `left:${x}px;top:${y}px`;
    star.innerHTML = starFriend("awake", isBlack(midi) ? "#fff" : colOf(midi));
    stage.append(star);
    if (stage.querySelectorAll(".lbig").length > 24) $(".lbig", stage).remove();
    star
      .animate(
        [
          { transform: "translate(-50%,-50%) scale(0)", opacity: 1 },
          { transform: "translate(-50%,-50%) scale(1)", opacity: 1, offset: 0.12 },
          { transform: `translate(-50%,${calm ? "-50%" : "-260%"}) scale(.9)`, opacity: 0 },
        ],
        { duration: 3200, easing: "ease-out" },
      )
      .finished.finally(() => star.remove());
    burst(stage, x, y, colOf(midi), 5);
  });
}

/* ---- find my colour ---- */

// Each new colour stays for a few turns, and old friends come back.
const COLOUR_ORDER = [60, 60, 67, 60, 67, 67, 64, 60, 64, 67, 65, 64, 62, 65, 60, 62];

function findGame() {
  const stage = openGame("Find my colour", `<div class="lhero" id="hero"></div>`, true);
  const hero = $("#hero");
  let turn = 0;
  let target;
  let resting = false;

  const keys = keyboard($("#kb"), 60, 67, (midi) => {
    Sound.note(midi);
    answer(midi);
  });
  function ask() {
    resting = false;
    target = COLOUR_ORDER[turn % COLOUR_ORDER.length];
    stage.style.background = colOf(target);
    hero.innerHTML = starFriend("awake", "#fff");
    hop(hero, 20);
    keys.hint(target);
  }
  function answer(midi) {
    const box = hero.getBoundingClientRect();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    if (resting || nameOf(midi) !== nameOf(target)) {
      // Not this colour yet: its own little star still says hello.
      burst(stage, x, y, colOf(midi), 2);
      return;
    }
    resting = true;
    keys.flash(target, 300);
    burst(stage, x, y, "#fff36b", 12);
    hop(hero, 70);
    turn++;
    setTimeout(() => stage.isConnected && ask(), 1300);
  }
  input.onNote = (midi, heard) => {
    if (!heard) Sound.note(midi);
    answer(midi);
  };
  // Touching the star itself plays its note, to show what it is asking for.
  hero.onpointerdown = () => {
    Sound.note(target);
    hop(hero, 20);
  };
  ask();
}

/* ---- star song: any key plays the next note ---- */

function songGame() {
  const stage = openGame(
    "Star song",
    `<div class="lhero" id="hero"></div><div class="lnext" id="next"></div><div class="lsongs">${EASY_SONGS.map((id, i) => `<button class="pill" data-song="${id}" aria-pressed="${!i}">${songBy(id).title}</button>`).join("")}</div>`,
  );
  const hero = $("#hero");
  let song = songBy(EASY_SONGS[0]);
  let place = 0;
  let resting = false;
  let timer;

  function draw() {
    const note = song.notes[place];
    const coming = [1, 2, 3].map((ahead) => song.notes[(place + ahead) % song.notes.length]);
    stage.style.background = colOf(note.m);
    hero.innerHTML = starFriend("awake", "#fff");
    $("#next").innerHTML = coming
      .map((next) => (next.m === null ? starFriend("asleep", "#cfdcf2") : `<i style="${cv(next.m)}"></i>`))
      .join("");
  }
  function advance() {
    place = (place + 1) % song.notes.length;
    const note = song.notes[place];
    if (note.m !== null) {
      resting = false;
      draw();
      return;
    }
    // A rest: the star has a nap, then the song goes on.
    resting = true;
    hero.innerHTML = starFriend("asleep", "#cfdcf2");
    timer = setTimeout(advance, (note.d * 60000) / song.bpm);
  }
  function play() {
    if (resting) return;
    const { m, d } = song.notes[place];
    Sound.note(m, (d * 60) / song.bpm);
    const box = hero.getBoundingClientRect();
    burst(stage, box.x + box.width / 2, box.y + box.height / 2, "#fff36b", 5);
    hop(hero, 30);
    // A short pause lets a whole handful of keys count as one note.
    resting = true;
    timer = setTimeout(advance, 260);
  }
  input.onNote = play;
  stage.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    navigator.vibrate?.(8);
    play();
  });
  $(".lsongs").onclick = (event) => {
    const button = event.target.closest("[data-song]");
    if (!button) return;
    clearTimeout(timer);
    song = songBy(button.dataset.song);
    place = 0;
    resting = false;
    stage
      .querySelectorAll("[data-song]")
      .forEach((other) => other.setAttribute("aria-pressed", other === button));
    draw();
  };
  whenClosed(() => clearTimeout(timer));
  draw();
}
