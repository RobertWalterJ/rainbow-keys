/** Makes the title in a music file fit to show. Old scores often print it in capitals, with a full stop. */
const SMALL = new Set("a an and at but by for from in of on or the to with".split(" "));

export function tidyTitle(title) {
  const plain = title
    .replaceAll("_", " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/([^.])\.$/, "$1");
  if (!plain || plain === "Untitled") return "My tune";
  if (plain !== plain.toUpperCase() || plain === plain.toLowerCase()) return plain;
  return plain
    .toLowerCase()
    .split(" ")
    .map((word, i) =>
      i > 0 && SMALL.has(word) ? word : word.replace(/(^|[-("“])\p{L}/gu, (start) => start.toUpperCase()),
    )
    .join(" ");
}
