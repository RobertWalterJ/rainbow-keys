/**
 * Something to do together, away from the screen. It is read once, at a glance, and then the phone goes down:
 * the page turns dark, with only the words to say left on it, and the phone may fall asleep.
 */
import { $, bar, esc, over, show } from "../ui.js";
import { TOGETHER, SOUNDS } from "../data/weeks.js";
import { canLead, personal } from "../family.js";
import { INSTRUMENTS } from "../data/instruments.js";
import { wavesHTML } from "../draw/wave.js";

function moment({ about, name, needs, todo, say, behind }) {
  show(
    personal(`<div class="moment">${bar(about)}
    <div class="glance"><div class="first"><h1>${name}</h1><p class="soft">${needs}</p>
      <p class="do">${todo}</p>
      <p class="say">${esc(say)}</p></div>
      <div class="behind">${behind}</div></div>
    <button class="btn go" id="down">Put the phone down</button>
    <button class="dark" id="up" aria-label="Show the page again"><span>${esc(say)}</span><small>Tap to come back</small></button></div>`),
    "together",
  );
  $("#down").onclick = () => {
    over.classList.add("down");
    $("#up").focus({ preventScroll: true });
  };
  $("#up").onclick = () => {
    over.classList.remove("down");
    $("#down").focus({ preventScroll: true });
  };
}

/** A way to play with the child, with this week's song. */
export function playTogether(id, song) {
  const { name, do: todo, say, watch, why, further } = TOGETHER[id];
  moment({
    about: "Play together",
    name,
    needs: `With ${esc(song.title)}`,
    todo,
    say,
    behind: `<p><b class="f">Watch for</b>${watch}</p>${canLead() ? `<p><b class="f">A step further</b>${further}</p>` : ""}<p><b class="f">Why</b>${why}</p>`,
  });
}

const list = new Intl.ListFormat("en-CA");

/** The toys an idea needs, in words. */
export const needsOf = ({ with: toys }) =>
  toys.length ? `With the ${list.format(toys.map((toy) => INSTRUMENTS[toy].name))}` : "With things at home";

/** One thing about why sounds differ, found out with the real toys. */
export function whySound(id) {
  const idea = SOUNDS[id];
  moment({
    about: "Why it sounds different",
    name: idea.name,
    needs: needsOf(idea),
    todo: idea.do,
    say: idea.say,
    behind: `${wavesHTML(idea.waves)}<p><b class="f">Why</b>${idea.why}</p>`,
  });
}
