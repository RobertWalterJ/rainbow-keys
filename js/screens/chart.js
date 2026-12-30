/** Every notation symbol the app draws. */
import { show, bar } from "../ui.js";
import { LOW, isBlack, WHITES } from "../music/pitch.js";
import { staffSVG } from "../draw/notation.js";

export function chart() {
  const one = (ns, o = {}) =>
    staffSVG(
      { time: o.time || [4, 4], flats: o.flats },
      ns.map(([m, d]) => ({ m, d })),
      0,
      {
        width: o.wide ? 330 : 190,
        scale: o.wide ? 1.5 : 1.7,
        colour: true,
        letters: true,
        only: !o.bars,
        meter: o.meter,
      },
    );
  const fig = (svg, name, say) => `<figure>${svg}<figcaption><b>${name}</b>${say}</figcaption></figure>`,
    sec = (t, p, a, w = "") =>
      `<section><h2>${t}</h2>${p ? `<p>${p}</p>` : ""}<div class="sym ${w}">${a.join("")}</div></section>`;
  const row = (ms, fl, clef) =>
    `<div class="paper">${staffSVG(
      { time: [ms.length, 4], flats: fl },
      ms.map((m) => ({ m, d: 1 })),
      0,
      {
        width: Math.min(innerWidth, 980) - 62,
        scale: Math.min(2.2, (Math.min(innerWidth, 980) - 62) / 250),
        colour: true,
        letters: true,
        only: true,
        clef,
      },
    )}</div>`;
  const up = WHITES.slice(0, 8),
    hi = WHITES.slice(7),
    bl = Array.from({ length: 25 }, (_, i) => LOW + i).filter(isBlack);
  show(
    `<div class="sheet">${bar("All the notation")}<div class="wrap guide" style="max-width:980px;gap:30px">
  ${sec(
    "How long a note lasts",
    "A solid oval is short. An open oval is long. The stem and tail do the rest.",
    [
      fig(one([[67, 4]]), "Whole note", "4 beats. Open, no stem"),
      fig(one([[67, 3]]), "Dotted half note", "3 beats"),
      fig(one([[67, 2]]), "Half note", "2 beats: ta-a. Open, with a stem"),
      fig(one([[67, 1.5]]), "Dotted quarter note", "1½ beats"),
      fig(one([[67, 1]]), "Quarter note", "1 beat: ta. Solid, with a stem"),
      fig(one([[67, 0.5]]), "Eighth note", "½ beat. One tail"),
      fig(
        one([
          [67, 0.5],
          [67, 0.5],
        ]),
        "Two eighth notes",
        "1 beat: ti-ti. Tails join into a beam",
      ),
      fig(
        one([
          [67, 0.25],
          [67, 0.25],
          [67, 0.25],
          [67, 0.25],
        ]),
        "Four sixteenth notes",
        "1 beat. Two beams",
      ),
    ],
  )}
  ${sec("Silence", "A rest means wait, and keep counting.", [fig(one([[null, 4]]), "Whole rest", "4 beats. Hangs from the line"), fig(one([[null, 2]]), "Half rest", "2 beats. Sits on the line"), fig(one([[null, 1]]), "Quarter rest", "1 beat"), fig(one([[null, 0.5]]), "Eighth rest", "½ beat"), fig(one([[null, 0.25]]), "Sixteenth rest", "¼ beat")])}
  <section><h2>Where each coloured key is written</h2><p>The left half of the piano comes first. Its lowest C is middle C in written music, on its own short line. Then the right half, up to the last C. Each step along the keys is one step up: line, space, line, space.</p>${row(up)}${row(hi)}</section>
  <section><h2>The bass clef</h2><p>The left hand has its own staff. The two dots of the bass clef sit on either side of the F line. The left half of the piano is written here, up to middle C on its own short line above.</p>${row(up, false, "bass")}</section>
  <section><h2>The grand staff</h2><p>Piano music joins both staves with a brace: right hand on top, left hand below. Middle C sits between them. On this piano, the middle red key takes that place, so each hand has half of the keys.</p>${row(WHITES.slice(3, 12), false, "grand")}</section>
  <section><h2>The black keys</h2><p>Each one has two names. A sharp (♯) is just to the right of its white key. A flat (♭) is just to the left.</p>${row(bl.slice(0, 5))}${row(bl.slice(0, 5), true)}</section>
  ${sec(
    "Signs around the notes",
    "",
    [
      fig(
        one(
          [
            [66, 1],
            [65, 1],
          ],
          { wide: 1 },
        ),
        "Sharp, then natural",
        "Up to the black key, then back to the white one",
      ),
      fig(
        one(
          [
            [64, 1],
            [67, 1],
            [72, 2],
            [67, 4],
          ],
          { bars: 1, wide: 1 },
        ),
        "Bar lines",
        "Thin lines group the beats. The thick one is the end",
      ),
      fig(
        one(
          [
            [72, 1],
            [67, 2],
            [72, 1],
          ],
          { bars: 1, wide: 1, time: [2, 4] },
        ),
        "Tie",
        "A curve joins two notes into one long one",
      ),
      fig(
        one(
          [
            [67, 1],
            [67, 1],
            [67, 2],
          ],
          { meter: 1, wide: 1 },
        ),
        "Clef and time signature",
        "The curl circles the G line. The top number is beats in a bar",
      ),
    ],
    "w",
  )}
  </div></div>`,
    "screen",
  );
}
