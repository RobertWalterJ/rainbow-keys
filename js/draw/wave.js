/**
 * Draws sound as a line that shakes, so that two sounds can be compared at a glance. These are sketches to
 * learn from, not measurements: a real bar shakes hundreds of times in the width of the picture.
 */
const WIDTH = 240;
const MIDDLE = 26;
const TALLEST = 22;

/**
 * @param {object} sound
 * @param {number} sound.shakes how many times the line goes up and down
 * @param {number} [sound.size] how loud, from 0 to 1
 * @param {number} [sound.fade] how fast it dies away, 0 for not at all
 * @param {number} [sound.stop] where a finger stops it, from 0 to 1
 * @param {number[]} [sound.mix] how much of the 2nd, 3rd ... higher sound is inside it
 */
export function wavePath({ shakes, size = 1, fade = 0, stop = 1, mix = [] }) {
  const parts = [1, ...mix];
  const total = parts.reduce((sum, part) => sum + part, 0);
  const points = [];
  for (let x = 0; x <= WIDTH; x += 1) {
    const time = x / WIDTH;
    const strength = time > stop ? 0 : size * Math.exp(-fade * time);
    const shape = parts.reduce(
      (sum, part, i) => sum + part * Math.sin(2 * Math.PI * shakes * (i + 1) * time),
      0,
    );
    points.push(`${x} ${(MIDDLE - (TALLEST * strength * shape) / total).toFixed(1)}`);
  }
  return "M" + points.join("L");
}

/** Two or three sounds, one above the other, each with its name. */
export const wavesHTML = (sounds) =>
  `<figure class="waves">${sounds
    .map(
      (sound) =>
        `<div><b>${sound.name}</b><svg viewBox="0 0 ${WIDTH} ${MIDDLE * 2}" aria-hidden="true"><path d="${wavePath(sound)}"/></svg></div>`,
    )
    .join("")}<figcaption>Each line shows the shaking as time goes by.</figcaption></figure>`;
