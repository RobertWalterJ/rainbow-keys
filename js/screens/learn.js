/** The learning path. */
import { $, esc, view, I, shuffle } from "../ui.js";
import { input } from "../input.js";
import { actId, got, nextAct, actName, due, canDo, stagesForToy } from "../progress.js";
import { canStudy, child, childName, hasOwnStars, learnAs, learner } from "../family.js";
import { STAGES } from "../data/stages.js";
import { nameOf, cv, instrument } from "../music/pitch.js";
import { starRow } from "../draw/stars.js";
import { runAct, findGame } from "./games.js";

let open = null; // the stage that is unfolded
let carryOn = null; // the activity offered when the page was last drawn

/** Whose turn it is, once the child is old enough for lessons or has been given stars of their own. */
const offersTurns = () => child() && (canStudy() || hasOwnStars());
function whoHTML() {
  if (!offersTurns()) return "";
  const button = (who, name) =>
    `<button data-who="${who}" aria-pressed="${learner() === who}">${name}</button>`;
  return `<div class="seg" id="whose" role="group" aria-label="Whose turn?">${button("me", "Me")}${button("child", childName() || "My child")}</div>`;
}
const startHTML = () =>
  child() && !offersTurns()
    ? `<button class="quiet" id="own">Start separate stars for ${childName() || "my child"}</button>`
    : "";
function turnOf(who) {
  if (!who || who === learner()) return;
  learnAs(who);
  open = null;
  learnScreen();
  view.scrollTop = 0;
}

export function learnScreen() {
  input.onNote = null;
  const nx = nextAct(),
    d = due(),
    stages = stagesForToy();
  const offered = nx && actId(nx.st, nx.i);
  // Unfold the stage of the next activity whenever there is a new one.
  if (open === null || offered !== carryOn) open = nx?.st.id ?? "";
  carryOn = offered;
  const total = STAGES.reduce((a, s) => a + s.acts.reduce((b, _, i) => b + got(actId(s, i)), 0), 0);
  view.innerHTML = `<div class="head"><div class="wrap"><div class="title"><h1>Learn</h1>${whoHTML()}</div><p>A few minutes a day beats an hour once a week.</p><div class="rowf">${nx ? `<button class="btn go" id="cont">${I.play}Next: ${esc(actName(nx.st.acts[nx.i]))}</button>` : ""}${d.length >= 3 ? `<button class="btn" id="warm">Warm-up: ${Math.min(8, d.length)} notes</button>` : ""}${total ? `<b class="f">${total} ${total === 1 ? "star" : "stars"} so far</b>` : ""}</div></div></div>
    <div class="wrap path">${stages
      .map((st) => {
        const doable = st.acts.map((act, i) => [act, i]).filter(([act]) => canDo(st, act)),
          words = { ...st, ...st[instrument.id] },
          k = doable.filter(([, i]) => got(actId(st, i)) >= 2).length,
          o = open === st.id,
          m = st.set[st.id === "s6" ? 2 : 0];
        return `<section class="stage"><button data-st="${st.id}" id="b-${st.id}" aria-expanded="${o}"><span class="key" style="${cv(m)}">${nameOf(m)}</span><span><h3>${words.t}</h3><span class="soft">${words.sub}</span></span><span class="f">${k}/${doable.length}</span></button>${o ? `<div class="in"><p>${words.why}</p><div class="acts">${doable.map(([a, i]) => `<button class="tile" data-a="${st.id}:${i}"><span>${esc(actName(a))}</span>${starRow(got(actId(st, i)))}</button>`).join("")}</div></div>` : ""}</section>`;
      })
      .join("")}${startHTML()}</div>`;
  $("#whose")?.addEventListener("click", (event) => turnOf(event.target.closest("[data-who]")?.dataset.who));
  $("#own")?.addEventListener("click", () => turnOf("child"));
  $("#cont")?.addEventListener("click", () => runAct(nx.st, nx.i));
  $("#warm")?.addEventListener("click", () =>
    findGame({
      title: "Warm-up",
      cards: shuffle(d)
        .slice(0, 8)
        .map((k) => {
          const [m, s] = k.split(":");
          return [+m, s];
        }),
    }),
  );
  $(".path").onclick = (e) => {
    const a = e.target.closest("[data-a]"),
      s = e.target.closest("[data-st]");
    if (a) {
      const [id, i] = a.dataset.a.split(":");
      runAct(
        STAGES.find((x) => x.id === id),
        +i,
      );
    } else if (s) {
      const y = view.scrollTop;
      open = open === s.dataset.st ? "" : s.dataset.st;
      learnScreen();
      view.scrollTop = y;
      $("#b-" + s.dataset.st).focus({ preventScroll: true });
    }
  };
}
