import { WHITES, COL, nameOf, isBlack } from "../music/pitch.js";
import { STAR } from "./stars.js";
export function lidSVG() {
  let seed = 7;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shape =
    "M14 560V250C20 90 190 16 430 14C680 12 820 92 1010 128C1120 150 1230 142 1330 146C1440 152 1484 200 1486 300V560Z";
  let s = `<svg class="lid" viewBox="0 0 1500 566" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><clipPath id="lc"><path d="${shape}"/></clipPath><g clip-path="url(#lc)">`;
  WHITES.forEach((m, i) => (s += `<rect x="${i * 100}" width="101" height="566" fill="${COL[nameOf(m)]}"/>`));
  for (let i = 0; i < 90; i++) {
    const x = R() * 1500,
      y = R() * 560,
      a = 40 + R() * 70;
    s += `<path d="M${x | 0} ${y | 0}l${a | 0} ${(R() * 60 - 30) | 0}l${(-a * R()) | 0} ${a | 0}Z" fill="${R() > 0.5 ? "#fff" : "#000"}" opacity="${(0.05 + R() * 0.07).toFixed(2)}"/>`;
  }
  for (let i = 0; i < 70; i++)
    s += `<circle cx="${(R() * 1500) | 0}" cy="${(R() * 560) | 0}" r="${(2 + R() * 4).toFixed(1)}" fill="#fff" opacity=".8"/>`;
  [
    [120, 480, 46],
    [600, 90, 36],
    [760, 300, 30],
    [1130, 420, 26],
    [1370, 330, 42],
    [330, 250, 24],
  ].forEach(
    ([x, y, r]) =>
      (s += `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}" fill="#fff"/>`),
  );
  WHITES.forEach((m, i) => {
    s += `<g class="st" data-s="${m}">`;
    [225, 312, 399, 486].forEach(
      (y) =>
        (s += `<path transform="translate(${i * 100 + 50} ${y}) scale(4.200)" d="${STAR}" fill="#fff36b" stroke="#ffb400" stroke-width="1.200"/>`),
    );
    s += "</g>";
  });
  return s + `</g><path d="${shape}" fill="none" stroke="#fff" stroke-width="22"/></svg>`;
}
// A black key lights the stripes on both sides of it.
export function lightLid(root, m) {
  (isBlack(m) ? [m - 1, m + 1] : [m]).forEach((x) => {
    const g = root.querySelector(`[data-s="${x}"]`);
    if (!g) return;
    g.classList.add("on");
    clearTimeout(g._t);
    g._t = setTimeout(() => g.classList.remove("on"), 420);
  });
}
