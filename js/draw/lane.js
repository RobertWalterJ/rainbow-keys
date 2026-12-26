/** Two rows that show timing: the beat above and the player's taps below. On time, the two marks make one line. */
import { $ } from "../ui.js";

/**
 * @param {HTMLElement} element to draw in
 * @param {object} options beats: { at, strong } for each mark of the beat. from and to: the ends of the lane, in the
 *   same measure as `at`
 */
export function lane(element, { beats, from, to }) {
  const x = (at) => `left:${(100 * (at - from)) / (to - from)}%`;
  const ticks = beats.map(({ at, strong }) => `<i class="${strong ? "strong" : ""}" style="${x(at)}"></i>`);
  element.className = "lane";
  element.setAttribute("aria-hidden", "true");
  element.innerHTML = `<span>Beat</span><div class="tracks"><div>${ticks.join("")}</div><div id="taps"></div><b id="now" hidden></b></div><span>You</span>`;

  return {
    /** Adds a tap. `verdict` is with, early or late. Returns a function that takes it away again. */
    tap(at, verdict) {
      const mark = document.createElement("i");
      mark.className = verdict;
      mark.style = x(at);
      $("#taps", element).append(mark);
      return () => mark.remove();
    },
    clear() {
      $("#taps", element).replaceChildren();
    },
    /** Moves the line that shows where the music is; null hides it. */
    now(at) {
      const line = $("#now", element);
      line.hidden = at === null;
      if (at !== null) line.style = x(at);
    },
  };
}
