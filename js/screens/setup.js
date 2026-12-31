/** One short page, shown at the first start and kept under Help: the toys at home, and who is being played with. */
import { $, $$, bar, close, esc, show, toast, whenClosed } from "../ui.js";
import { state, save } from "../state.js";
import { child, childName, forgetChild, setChild, setToys } from "../family.js";
import { INSTRUMENTS } from "../data/instruments.js";
import { instrument } from "../music/pitch.js";
import { pictureHTML, useToy } from "./toy.js";
import { refresh } from "../tabs.js";

const OLDEST = 12; // years
const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat("en-CA", { month: "long" }).format(new Date(2024, i, 1)),
);
const two = (number) => String(number).padStart(2, "0");

const options = (first, pairs, chosen) =>
  `<option value="">${first}</option>${pairs
    .map(([value, name]) => `<option value="${value}"${value === chosen ? " selected" : ""}>${name}</option>`)
    .join("")}`;

export function setupPage() {
  const isFirst = !state.asked;
  const { name = "", born = "" } = child() || {};
  const [year, month] = born.split("-");
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: OLDEST + 1 }, (_, i) => [String(thisYear - i), thisYear - i]);
  const toys = Object.values(INSTRUMENTS).map(
    (toy) =>
      `<button data-toy="${toy.id}" aria-pressed="${Boolean(state.toys?.includes(toy.id))}">${pictureHTML(toy)}${toy.title}</button>`,
  );
  const leave = isFirst
    ? '<button class="quiet" id="skip">Skip for now</button>'
    : child()
      ? `<button class="quiet" id="forget">Forget ${childName() || "my child"}</button>`
      : "";
  show(
    `<div class="sheet">${bar(isFirst ? "Welcome" : "Your toys and child")}<div class="wrap setup">
      ${isFirst ? `<p class="hello" tabindex="-1">Rainbow Keys helps you learn a song, then play it with your child on a real toy. Two short questions, so that the ideas fit you both.</p>` : ""}
      <section><h2 id="which">Which toys do you have?</h2><p class="soft">Tap all that you have. Ideas will use only these, and things around the house.</p>
        <div class="pick" role="group" aria-labelledby="which">${toys.join("")}</div></section>
      <section><h2>Who are you playing with?</h2><p class="soft">Leave out anything you like. Ideas grow with your child, and nothing is ever locked.</p>
        <label>What you call your child<input id="name" value="${esc(name)}" maxlength="20" autocomplete="off" placeholder="A nickname is fine"></label>
        <div class="born" role="group" aria-label="Born"><label>Month of birth<select id="month">${options(
          "Month",
          MONTHS.map((word, i) => [two(i + 1), word]),
          month,
        )}</select></label><label>Year of birth<select id="year">${options("Year", years, year)}</select></label></div></section>
      <div class="doneline"><button class="btn go" id="done">Done</button>${leave}</div>
      <p class="soft sm">Kept only on this device, and never sent anywhere. Help says more, under Your privacy.</p>
    </div></div>`,
    "screen",
  );
  $(".hello")?.focus({ preventScroll: true }); // read first, instead of a ring round the way out
  let isKept = true;
  $(".pick").onclick = (event) => {
    const button = event.target.closest("[data-toy]");
    button?.setAttribute("aria-pressed", button.getAttribute("aria-pressed") !== "true");
  };
  // Every way out keeps what was filled in, except Skip and Forget.
  whenClosed(() => {
    state.asked = true;
    if (isKept) {
      const mine = $$('.pick [aria-pressed="true"]').map((button) => button.dataset.toy);
      setToys(mine);
      if (mine.length && !mine.includes(instrument.id)) useToy(mine[0]);
      const [m, y] = [$("#month").value, $("#year").value];
      setChild({ name: $("#name").value, born: m && y ? `${y}-${m}` : "" });
    }
    save();
  });
  $("#done").onclick = close;
  $("#skip")?.addEventListener("click", () => {
    isKept = false;
    close();
  });
  $("#forget")?.addEventListener("click", () => {
    isKept = false;
    const undo = forgetChild();
    close();
    toast("Forgotten, with their stars.", [
      "Undo",
      () => {
        undo();
        refresh();
      },
    ]);
  });
}
