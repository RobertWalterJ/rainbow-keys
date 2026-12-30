/**
 * Cues that need no reading: a spoken word, and a hand that shows what to do.
 *
 * The rule for every child's screen is: say it once, then show it. If nobody has joined in after a few
 * seconds, the hand does it, the screen answers just as it would for the child, and it waits again.
 */
import { state } from "./state.js";
import { Sound } from "./audio/sound.js";
import { calm, over } from "./ui.js";
import { cv, nameOf, instrument } from "./music/pitch.js";
import { leftToRight } from "./data/instruments.js";

const canSpeak = "speechSynthesis" in window;
/** Says a few words aloud, unless the voice is switched off. The microphone ignores it. */
export function say(words) {
  if (!canSpeak || state.quiet) return;
  speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance(words);
  speech.lang = "en-CA";
  speech.rate = 0.85;
  speech.pitch = 1.25;
  Sound.hush(600 + words.length * 110);
  speech.onend = () => Sound.hush(250);
  speechSynthesis.speak(speech);
}

export const stopTalking = () => canSpeak && speechSynthesis.cancel();

// An open child's hand with every finger spread: small children press with the whole hand.
const HAND_SHAPE = "M26 50 14 28M38 45 33 14M51 45 54 15M62 50 73 27M27 66 9 56M32 58H58V74H32Z";
const HAND = `<svg viewBox="0 0 88 96" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${HAND_SHAPE}" stroke="#0d3a40" stroke-width="21"/><path d="${HAND_SHAPE}" stroke="#ffe14d" stroke-width="13"/></g><path d="M32 58H58V74H32Z" fill="#ffe14d" stroke="#ffe14d" stroke-width="13" stroke-linejoin="round"/></svg>`;

/**
 * A picture of the real piano along the bottom of the screen. With the phone or tablet standing above the keys,
 * its colours line up with the keys below, and the hand points down to them.
 */
export const toyPicture = () =>
  `<div class="ltoy ${instrument.id}" aria-hidden="true">${leftToRight(instrument)
    .map(
      (midi) =>
        `<i data-m="${midi}" data-name="${nameOf(midi)}" style="${cv(midi)};--i:${instrument.keys.indexOf(midi)}"></i>`,
    )
    .join("")}</div>`;

// On the piano and the kalimba one colour is in two or three places, and any of them is right. On the xylophone the two Cs differ.
const toyKeys = (midi) =>
  document.querySelectorAll(
    instrument.id !== "xylophone" ? `.ltoy [data-name="${nameOf(midi)}"]` : `.ltoy [data-m="${midi}"]`,
  );

/** Shows a key going down on the picture, wherever that note is. */
export function pressToy(midi) {
  toyKeys(midi).forEach((key) => {
    key.classList.add("down");
    setTimeout(() => key.classList.remove("down"), 350);
  });
}

/** Lights the keys to look for and dims the rest. */
export function pointToy(midi) {
  document.querySelector(".ltoy")?.classList.add("choosing");
  document.querySelectorAll(".ltoy .hint").forEach((key) => key.classList.remove("hint"));
  toyKeys(midi).forEach((key) => key.classList.add("hint"));
}

/**
 * Shows what to do whenever nothing has happened for a while. After a few goes the hand stops and the screen
 * grows dark and still: whoever is there has something better to look at. Any note or touch wakes it.
 *
 * @param {Element} stage where the hand is drawn
 * @param {() => Element} target what the hand should press; looked up each time, because it can change
 * @param {(target: Element) => void} pressed runs as the hand touches it
 * @returns {{seen: Function, stop: Function}} call seen() whenever the child does something
 */
export function showHow(stage, target, pressed) {
  const FIRST_WAIT = 2200;
  const NEXT_WAIT = 6500;
  const MOST_GOES = 3;
  let goes = 0;
  let timer;
  let hand;

  const demonstrate = () => {
    if (goes++ >= MOST_GOES) {
      over.classList.add("resting");
      stopTalking();
      return;
    }
    const element = target();
    if (!stage.isConnected || !element) return;
    const box = element.getBoundingClientRect();
    const frame = stage.getBoundingClientRect();
    hand = document.createElement("div");
    const onToy = Boolean(element.closest(".ltoy"));
    hand.className = onToy ? "lhand above" : "lhand";
    hand.innerHTML = HAND;
    hand.style.left = `${box.x + box.width / 2 - frame.x}px`;
    hand.style.top = `${box.y + box.height * (onToy ? 0.1 : element.dataset.m ? 0.4 : 0.6) - frame.y}px`;
    stage.append(hand);
    const away = calm ? "translate(0,0)" : onToy ? "translate(0,-130px)" : "translate(60px,120px)";
    const motion = hand.animate(
      [
        { transform: away, opacity: 0 },
        { transform: "translate(0,0)", opacity: 1, offset: 0.35 },
        { transform: "translate(0,0) scale(.82)", opacity: 1, offset: 0.45 },
        { transform: "translate(0,0)", opacity: 1, offset: 0.6 },
        { transform: away, opacity: 0 },
      ],
      { duration: 2400, easing: "ease-in-out" },
    );
    setTimeout(() => {
      if (!hand?.isConnected) return;
      pressed(element);
      Sound.hush(1500); // so that the app does not take its own note for the child's
    }, 1080);
    motion.finished.then(
      () => {
        hand?.remove();
        hand = null;
        timer = setTimeout(demonstrate, NEXT_WAIT);
      },
      () => {},
    );
  };

  const wait = (time) => {
    clearTimeout(timer);
    hand?.remove();
    hand = null;
    timer = setTimeout(demonstrate, time);
  };
  wait(FIRST_WAIT);
  return {
    seen: () => {
      goes = 0;
      over.classList.remove("resting");
      wait(NEXT_WAIT);
    },
    stop: () => {
      clearTimeout(timer);
      hand?.remove();
      hand = null;
    },
  };
}
