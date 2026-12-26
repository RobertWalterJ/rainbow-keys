export const STAR =
  "M0-10 2.900-3.600 9.800-2.900 4.700 1.800 6.100 8.600 0 5.100-6.100 8.600-4.700 1.800-9.800-2.900-2.900-3.600Z";
export const starRow = (k, of = 3) =>
  `<span class="stars" role="img" aria-label="${k} of ${of} stars">${Array.from({ length: of }, (_, i) => `<svg viewBox="-12 -12 24 24" class="${i < k ? "y" : ""}"><path d="${STAR}"/></svg>`).join("")}</span>`;
