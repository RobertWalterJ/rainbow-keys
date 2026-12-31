/**
 * Little ones: for children of about one and two, with a grown-up.
 *
 * There is nothing to read, no wrong answer and no end. The child touches the real piano; the phone sits
 * behind the keys, listens, and answers with colour and a star with a face. Touching the screen works too.
 */
import { $, over, bar, calm, show, whenClosed, close, toast, fold } from "../ui.js";
import { state, save } from "../state.js";
import { say, showHow, stopTalking, toyPicture, pressToy, pointToy } from "../cues.js";
import { personal } from "../family.js";
import { input, micBtn, startListening } from "../input.js";
import { Sound } from "../audio/sound.js";
import { songBy, forToy } from "../library.js";
import { colOf, colourWord, cv, isBlack, nameOf, instrument, onOf } from "../music/pitch.js";
import { STAR, starFriend } from "../draw/stars.js";
import { keyboard } from "../draw/keyboard.js";
import { ontoToy } from "../audio/hearing.js";
import { leftToRight } from "../data/instruments.js";

const EASY_SONGS = { rain: "🌧️", shark: "🦈", mary: "🐑", twinkle: "⭐", jingle: "🔔" };
const HOLD_TO_LEAVE = 900; // milliseconds, so that a small hand does not leave by accident

const GAMES = [
  {
    id: "wake",
    name: "Wake the star",
    picture: () => starFriend("asleep", "#cfdcf2"),
    say: "Play any note and the star wakes. Stop, and it falls asleep. This is sound and silence, the first idea in music.",
    start: wakeGame,
  },
  {
    id: "paint",
    name: "Star shower",
    picture: () => [60, 67, 64].map((midi) => starFriend("awake", colOf(midi))).join(""),
    say: "Each note throws a star in its own colour, low notes on the left and high notes on the right. Your child sees that every key does something different.",
    start: paintGame,
  },
  {
    id: "find",
    name: "Find my colour",
    picture: () => `${starFriend("awake", colOf(60))}<i style="${cv(60)}"></i>`,
    say: "One big colour at a time. Name it, point to the key, and wait. Any key they press gets an answer.",
    start: findGame,
  },
  {
    id: "song",
    name: "Star song",
    picture: () =>
      `${starFriend("awake", "#fff36b")}<svg class="lnote" viewBox="0 0 24 24"><path d="M9 18V6l11-2v12M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3Zm11-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z"/></svg>`,
    say: "Whatever key your child presses, the song moves on by one note. They set the rhythm, and it always comes out right.",
    start: songGame,
  },
];

const LISTENING_HELP = {
  piano:
    "Turn on <b>Hear me</b>, set the toy to its piano sound, and stand the phone or tablet sideways on the ledge above the keys. Your child plays the real piano and the stars answer. The screen shows a picture of the keys, and a hand points down to the real ones.",
  xylophone:
    "Turn on <b>Hear me</b>, and stand the phone or tablet sideways just behind the bars, out of reach of the mallet. Put the longest bar, the purple one, on the left. Your child plays the real xylophone and the stars answer. First, teach the app how your bars sound, on the Help page.",
  kalimba:
    "Turn on <b>Hear me</b>, and stand the phone or tablet sideways just behind it. Hold the kalimba for your child and let them pluck. The keys are plain metal, so for the colour game put a small coloured sticker near the top of each key. Keep the stickers out of little mouths.",
};

const LEAVING =
  "<p>To leave a game or the pictures, <b>hold the arrow</b> for a second. The app opens on the pictures next time. To stop small hands from leaving the app, look for <b>App pinning</b> in the security settings of an Android phone.</p>";

/** The page for the grown-up: how it works, and what to switch on. */
export function littleOnes() {
  leaveLittle();
  const about = GAMES.map((game) => `<li><b>${game.name}.</b> ${game.say}</li>`).join("");
  const setUp = `<p>${Sound.canListen() ? personal(LISTENING_HELP[instrument.id]) : "This version cannot hear the toy, so touch the screen while the toy is played."}</p>`;
  show(
    `<div class="sheet">${bar("Star games")}<div class="wrap little">
    <button class="lstart" id="go">${starFriend("awake", "#fff36b")}<b>Start</b></button>
    <p>For a child of about one to three, with you beside them. From here on there is nothing to read: pictures, a pointing hand and a voice show what to do.</p>
    <div class="rowf">${micBtn()}<button class="pill" id="voice" aria-pressed="${!state.quiet}">Spoken help</button></div>
    <div class="folds">${fold("Setting up", setUp, "little")}${fold("The four games", `<ul class="labout">${personal(about)}</ul><p>Begin with the first two. A few minutes now and then is plenty, because before about two, singing, bouncing and banging on real keys teach more than a screen can. When nobody plays for a while, the screen goes dark and still.</p>`, "little")}${fold("Leaving, and keeping small hands in", LEAVING, "little")}</div>
  </div></div>`,
    "screen",
  );
  $("#go").onclick = pictures;
  $("#voice").onclick = (event) => {
    state.quiet = !state.quiet;
    save();
    event.currentTarget.setAttribute("aria-pressed", !state.quiet);
    say("Hello, star!");
  };
}

/**
 * Fills the screen and turns it sideways, for a phone standing above the piano. This also hides the phone's own
 * buttons from small hands. Browsers that cannot do it simply stay as they are.
 */
async function fillSideways() {
  if (document.fullscreenElement) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    await screen.orientation.lock("landscape");
  } catch {
    /* fine as it is */
  }
}

function leaveLittle() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  state.little = false;
  save();
}

/** True while a child is in the pictures or a game, so that Back and reopening stay there. */
export const isLittle = () => Boolean(state.little);

/** The child's own menu: four moving pictures and no words. */
export function pictures() {
  state.little = true;
  save();
  const tiles = GAMES.map(
    (game) =>
      `<button class="lpic lpic-${game.id}" data-game="${game.id}" aria-label="${game.name}">${game.picture()}</button>`,
  ).join("");
  show(`<div class="lstage lmenu">${tiles}${HOLD_ARROW}</div>`, "toy");
  holdToLeave(() => {
    leaveLittle();
    close();
  });
  $(".lmenu").addEventListener("click", (event) => {
    const id = event.target.closest("[data-game]")?.dataset.game;
    const game = GAMES.find((item) => item.id === id);
    if (!game) return;
    Sound.wake();
    // The microphone may only start after a touch, so this is the moment.
    if (state.listening) fillSideways();
    if (state.listening && !Sound.mic) startListening().catch(() => {});
    game.start();
  });
}

const HOLD_ARROW =
  '<button class="ico lhold" id="leave" aria-label="Hold to leave"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>';

/** The arrow must be held. A ring fills while it is, and a quick tap shows the grown-up what to do. */
function holdToLeave(leave) {
  const arrow = $("#leave");
  let timer;
  arrow.onpointerdown = () => {
    arrow.classList.add("holding");
    timer = setTimeout(leave, HOLD_TO_LEAVE);
  };
  arrow.onpointerup = arrow.onpointerleave = () => {
    if (arrow.classList.contains("holding") && arrow.isConnected) toast("Hold the arrow to leave.");
    arrow.classList.remove("holding");
    clearTimeout(timer);
  };
  // from a keyboard or a screen reader there is no pointer to hold
  arrow.onclick = (event) => event.detail === 0 && leave();
}

/** A full screen with nothing on it but the game and the arrow. */
function openGame(name, content, withKeys = false) {
  Sound.wake();
  show(
    `<div class="lstage" aria-label="${name}">${content}${HOLD_ARROW}</div>${withKeys ? '<div class="kwrap lkeys"><div id="kb"></div></div>' : ""}`,
    "toy",
  );
  holdToLeave(pictures);
  return $(".lstage");
}

/** A note can be in two or three places on the piano: the hand points to the middle one. */
function middleHint() {
  const keys = document.querySelectorAll(".ltoy .hint");
  return keys[keys.length >> 1];
}

/** While the app listens to the real piano, the hand presses a picture of it instead of the screen. */
const toyIfListening = () => (state.listening && Sound.canListen() ? toyPicture() : "");

/** Where a key lies across the toy, from 0 on the left to 1 on the right. A black key is between two others. */
function across(midi) {
  const row = leftToRight(instrument);
  const place = isBlack(midi) ? row.indexOf(midi - 1) + 1 : row.indexOf(midi) + 0.5;
  return place / row.length;
}

/** Sends every note to `play(midi)`: from the piano, the computer keyboard, or a finger anywhere on the stage. */
function listenEverywhere(stage, words) {
  return (play) => {
    say(words);
    const help = showHow(
      stage,
      () => $('.ltoy [data-name="G"]', stage) || $("#hero", stage) || stage,
      () => {
        pressToy(67);
        Sound.note(67, 0, 0.6);
        play(67);
      },
    );
    input.onNote = (midi, heard) => {
      help.seen();
      if (!heard) Sound.note(midi);
      const here = ontoToy(midi, instrument);
      pressToy(here);
      play(here);
    };
    stage.addEventListener("pointerdown", (event) => {
      if (event.target.closest("#leave")) return;
      help.seen();
      const row = leftToRight(instrument);
      const column = Math.floor((event.clientX / innerWidth) * row.length);
      const midi = row[Math.min(row.length - 1, column)];
      Sound.note(midi);
      navigator.vibrate?.(8);
      play(midi);
    });
    return help;
  };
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
    `<div class="lhero" id="hero">${starFriend("asleep", "#cfdcf2")}</div>${toyIfListening()}`,
  );
  stage.classList.add("night");
  const hero = $("#hero");
  let sleepTimer;

  const sleep = () => {
    hero.innerHTML = starFriend("asleep", "#cfdcf2");
    stage.classList.add("night");
    stage.style.removeProperty("--glow");
  };
  const help = listenEverywhere(
    stage,
    "Wake up, star!",
  )((midi) => {
    hero.innerHTML = starFriend("awake", isBlack(midi) ? "#fff36b" : colOf(midi));
    stage.classList.remove("night");
    hop(hero);
    const box = hero.getBoundingClientRect();
    burst(stage, box.x + box.width / 2, box.y + box.height / 2, "#fff36b", 5);
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(sleep, 2600);
  });
  whenClosed(() => {
    clearTimeout(sleepTimer);
    help.stop();
    stopTalking();
  });
}

/* ---- star shower: every note answers ---- */

function paintGame() {
  const stage = openGame("Star shower", toyIfListening());
  stage.classList.add("night");
  const help = listenEverywhere(
    stage,
    "Play, play, play!",
  )((midi) => {
    const x = across(midi) * stage.clientWidth;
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
  whenClosed(() => {
    help.stop();
    stopTalking();
  });
}

/* ---- find my colour ---- */

// Each new colour stays for a few turns, and old friends come back.
const COLOUR_ORDER = [60, 60, 67, 60, 67, 67, 64, 60, 64, 67, 65, 64, 62, 65, 60, 62];

function findGame() {
  const stage = openGame(
    "Find my colour",
    `<div class="lhero" id="hero"></div>${toyIfListening()}`,
    !toyIfListening(),
  );
  const hero = $("#hero");
  let turn = 0;
  let target;
  let resting = false;

  const onRealPiano = Boolean($(".ltoy"));
  // With the phone standing above the real piano there are no keys to touch on the screen, only a picture of them.
  const keys = onRealPiano
    ? { hint: pointToy, flash: pressToy }
    : keyboard($("#kb"), 60, 67, (midi) => {
        help.seen();
        Sound.note(midi);
        answer(midi);
      });
  if (!onRealPiano) $("#kb").classList.add("lfind");
  const targetKey = () => (onRealPiano ? middleHint() : $(`#kb [data-m="${target}"]`));
  // The hand presses the right key, which lights up and sounds, and then it is the child's turn.
  const help = showHow(over, targetKey, () => {
    Sound.note(target);
    keys.flash(target, 500);
    hop(hero, 20);
    say(colourWord(target));
  });
  function ask() {
    resting = false;
    target = COLOUR_ORDER[turn % COLOUR_ORDER.length];
    stage.style.background = colOf(target);
    // The letter is for anyone who cannot tell the colours apart, and for the grown-up.
    hero.innerHTML = `${starFriend("awake", "#fff")}<b class="lletter" style="color:${onOf(target)}">${nameOf(target)}</b>`;
    hop(hero, 20);
    keys.hint(target);
    say(colourWord(target));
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
  input.onNote = (played, heard) => {
    const midi = ontoToy(played, instrument);
    help.seen();
    if (!heard) Sound.note(midi);
    pressToy(midi);
    answer(midi);
  };
  // Touching the star itself plays its note, to show what it is asking for.
  hero.onpointerdown = () => {
    Sound.note(target);
    hop(hero, 20);
  };
  ask();
  whenClosed(() => {
    help.stop();
    stopTalking();
  });
}

/* ---- star song: any key plays the next note ---- */

function songGame() {
  const stage = openGame(
    "Star song",
    `<div class="lhero" id="hero"></div><div class="lnext" id="next"></div><div class="lsongs">${Object.entries(
      EASY_SONGS,
    )
      .map(
        ([id, picture], i) =>
          `<button data-song="${id}" aria-label="${songBy(id).title}" aria-pressed="${!i}">${picture}</button>`,
      )
      .join("")}</div>${toyIfListening()}`,
  );
  stage.classList.add("night");
  const hero = $("#hero");
  let song = forToy(songBy(Object.keys(EASY_SONGS)[0]));
  let place = 0;
  let resting = false;
  let timer;

  function draw() {
    const note = song.notes[place];
    const coming = [1, 2, 3].map((ahead) => song.notes[(place + ahead) % song.notes.length]);
    pointToy(note.m);
    hero.innerHTML = starFriend("awake", colOf(note.m));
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
    pressToy(m);
    Sound.note(m, (d * 60) / song.bpm, Sound.mic ? 0.6 : 1);
    const box = hero.getBoundingClientRect();
    burst(stage, box.x + box.width / 2, box.y + box.height / 2, "#fff36b", 5);
    hop(hero, 30);
    // A short pause lets a whole handful of keys count as one note.
    resting = true;
    timer = setTimeout(advance, 260);
  }
  const help = showHow(stage, () => middleHint() || hero, play);
  const joinIn = () => {
    help.seen();
    play();
  };
  input.onNote = joinIn;
  stage.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    navigator.vibrate?.(8);
    joinIn();
  });
  $(".lsongs").onclick = (event) => {
    const button = event.target.closest("[data-song]");
    if (!button) return;
    clearTimeout(timer);
    song = forToy(songBy(button.dataset.song));
    place = 0;
    resting = false;
    stage
      .querySelectorAll("[data-song]")
      .forEach((other) => other.setAttribute("aria-pressed", other === button));
    draw();
  };
  whenClosed(() => {
    clearTimeout(timer);
    help.stop();
    stopTalking();
  });
  draw();
  say("Sing with me!");
}
