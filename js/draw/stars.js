/** Stars: the plain shape, the row of earned stars, and the star with a face. */
export const STAR =
  "M0-10 2.900-3.600 9.800-2.900 4.700 1.800 6.100 8.600 0 5.100-6.100 8.600-4.700 1.800-9.800-2.900-2.900-3.600Z";
export const starRow = (k, of = 3) =>
  `<span class="stars" role="img" aria-label="${k} of ${of} stars">${Array.from({ length: of }, (_, i) => `<svg viewBox="-12 -12 24 24" class="${i < k ? "y" : ""}"><path d="${STAR}"/></svg>`).join("")}</span>`;

const FACES = {
  awake:
    '<circle cx="-2.200" cy="-.8" r=".95"/><circle cx="2.200" cy="-.8" r=".95"/><path d="M-1.900 1.500q1.900 2.100 3.800 0"/>',
  asleep: '<path d="M-3.300-.7q1.100 1.100 2.200 0M1.100-.7q1.100 1.100 2.200 0M-1 1.700q1 .9 2 0"/>',
};

/** The face alone, in the star's own units, for drawing inside another SVG. */
export const starFace = (mood, ink = "#0d3a40") =>
  `<g fill="${mood === "awake" ? ink : "none"}" stroke="${ink}" stroke-width=".7" stroke-linecap="round">${FACES[mood]}</g>`;

// The logo's star: five plain points, rounded off by a thick line of the same colour.
const ROUND_STAR = Array.from({ length: 10 }, (_, i) => {
  const angle = ((i * 36 - 90) * Math.PI) / 180;
  const reach = i % 2 ? 4.8 : 8.6;
  return `${i ? "L" : "M"}${(reach * Math.cos(angle)).toFixed(2)} ${(reach * Math.sin(angle)).toFixed(2)}`;
}).join("");

/** A star character. `mood` is "awake" or "asleep". A sleeping star stands for a rest. */
export const starFriend = (mood, fill = "#fff36b") =>
  `<svg class="friend ${mood}" viewBox="-12 -12 24 24" aria-hidden="true"><path d="${ROUND_STAR}Z" fill="#0d3a40" stroke="#0d3a40" stroke-width="3.600" stroke-linejoin="round"/><path d="${ROUND_STAR}Z" fill="${fill}" stroke="${fill}" stroke-width="2.200" stroke-linejoin="round"/>${starFace(mood)}</svg>`;
