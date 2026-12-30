/**
 * The sheet music reader: shows a PDF or photo page by page and can colour the notes on the page itself.
 * The page is never changed. Colours and letters are a layer drawn on top.
 */
import { $, bar, show, toast, whenClosed } from "../ui.js";
import { state, save } from "../state.js";
import { openPicture, greyPicture, scan } from "../music/pictures.js";
import { colOf, isBlack, nameOf, onOf } from "../music/pitch.js";
import { canTrust } from "../music/check.js";
import { saveSheet, removeSheet } from "../sheets.js";
import { scanner } from "./scanner.js";

const ARROW = (path) => `<svg viewBox="0 0 24 24"><path d="${path}"/></svg>`;

function pageHTML(sheet) {
  return `${bar(sheet.title, `<button class="btn go sm" id="play">Play it</button>`)}
  <div class="opts"><button class="pill" id="colours" aria-pressed="false">Colour the notes</button><button class="pill" id="letters" aria-pressed="false">Letters</button><button class="pill" id="big" aria-pressed="false">Bigger</button><button class="pill" id="remove">Remove</button></div>
  <div id="stage" class="rstage"><div class="rpage" id="paper"><p>Opening…</p></div></div>
  <div></div>
  <div class="dock rdock"><button class="ico" id="back" aria-label="Page before">${ARROW("M15 5l-7 7 7 7")}</button><span id="count" role="status"></span><button class="ico" id="next" aria-label="Next page">${ARROW("M9 5l7 7-7 7")}</button></div>`;
}

/**
 * A coloured oval over each head. "Screen" blending turns black ink into the colour and leaves white paper white,
 * so an open note stays open and the printed shape is untouched.
 */
function colourLayer(marks) {
  return marks
    .filter(({ m }) => !isBlack(m))
    .map(
      ({ m, x, y, size }) =>
        `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(size * 0.74).toFixed(1)}" ry="${(size * 0.55).toFixed(1)}" fill="${colOf(m)}" transform="rotate(-20 ${x.toFixed(1)} ${y.toFixed(1)})"/>`,
    )
    .join("");
}

/** A letter under the staff for each note. The notes of a chord stack up, highest first. */
function letterLayer(marks, coloured, flats) {
  const placed = [];
  return [...marks]
    .sort((a, b) => a.x - b.x || a.y - b.y)
    .map(({ m, x, y, below, size }) => {
      const height = size * 1.7;
      let top = Math.max(below + size * 1.1, below < y ? y + size * 0.9 : 0);
      while (
        placed.some((other) => Math.abs(other.x - x) < size * 1.2 && Math.abs(other.top - top) < height)
      ) {
        top += height * 1.05;
      }
      placed.push({ x, top });
      const width = size * (isBlack(m) ? 2.1 : 1.6);
      const fill = coloured ? colOf(m) : "#fff";
      const ink = coloured ? onOf(m) : "#0d3a40";
      return `<g><rect x="${(x - width / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${width.toFixed(1)}" height="${height.toFixed(1)}" rx="${(size * 0.5).toFixed(1)}" fill="${fill}"/><text x="${x.toFixed(1)}" y="${(top + height * 0.76).toFixed(1)}" font-size="${(size * 1.45).toFixed(1)}" fill="${ink}">${nameOf(m, flats)}</text></g>`;
    })
    .join("");
}

/** Opens a sheet from the library. */
export async function reader(sheet) {
  const marksByPage = new Map(); // page number -> { marks, key }, worked out once
  let source;
  let canvas;
  let number = sheet.lastPage || 1;
  let shown = 0; // the page that `canvas` holds, which lags behind `number` while a page is being drawn
  let closed = false;

  show(pageHTML(sheet), "toy");
  whenClosed(() => (closed = true));
  const paper = $("#paper");
  const help = (state.sheetHelp ||= { colours: false, letters: false });

  try {
    source = await openPicture(sheet.file);
  } catch (error) {
    if (!closed) paper.innerHTML = "<p></p>";
    if (!closed) paper.firstChild.textContent = error.message;
    return;
  }
  if (closed) return;
  if (sheet.pages !== source.pages) saveSheet(Object.assign(sheet, { pages: source.pages }));

  async function turnTo(page) {
    number = Math.max(1, Math.min(source.pages, page));
    $("#count").textContent = source.pages > 1 ? `Page ${number} of ${source.pages}` : "One page";
    $("#back").disabled = number === 1;
    $("#next").disabled = number === source.pages;
    const wanted = number;
    const drawn = await source.page(number);
    if (closed || wanted !== number) return; // turned again while this page was being drawn
    canvas = drawn;
    shown = wanted;
    paper.replaceChildren(canvas);
    $("#stage").scrollTop = 0;
    sheet.lastPage = number;
    saveSheet(sheet);
    drawHelp();
  }

  /** Reads the page the first time that colours or letters are wanted. */
  async function readPage(page) {
    if (marksByPage.has(page)) return marksByPage.get(page);
    paper.classList.add("reading");
    let result = { marks: [], key: 0 };
    try {
      const found = await scan(greyPicture(canvas), {});
      if (canTrust(found)) result = found;
      else if (!closed)
        toast("This page is too small or too crowded to colour correctly, so it is shown as it is.");
    } catch (error) {
      if (!closed) toast(error.message);
    }
    marksByPage.set(page, result);
    if (!closed) paper.classList.remove("reading");
    return result;
  }

  async function drawHelp() {
    $("#colours").setAttribute("aria-pressed", help.colours);
    $("#letters").setAttribute("aria-pressed", help.letters);
    paper.querySelectorAll("svg").forEach((layer) => layer.remove());
    if (shown !== number || (!help.colours && !help.letters)) return;
    const page = shown;
    const { marks, key } = await readPage(page);
    if (closed || page !== number) return;
    paper.querySelectorAll("svg").forEach((layer) => layer.remove());
    const layer = (name, content) =>
      `<svg class="${name}" viewBox="0 0 ${canvas.width} ${canvas.height}" aria-hidden="true">${content}</svg>`;
    if (help.colours) paper.insertAdjacentHTML("beforeend", layer("rcolour", colourLayer(marks)));
    if (help.letters)
      paper.insertAdjacentHTML("beforeend", layer("rletters", letterLayer(marks, help.colours, key < 0)));
  }

  const toggle = (name) => () => {
    help[name] = !help[name];
    save();
    drawHelp();
  };
  $("#colours").onclick = toggle("colours");
  $("#letters").onclick = toggle("letters");
  $("#big").onclick = (event) => {
    const big = paper.classList.toggle("big");
    event.currentTarget.setAttribute("aria-pressed", big);
  };
  $("#back").onclick = () => turnTo(number - 1);
  $("#next").onclick = () => turnTo(number + 1);
  $("#play").onclick = () => scanner(sheet.file, number);
  $("#remove").onclick = async (event) => {
    // A second tap confirms, because the file cannot be brought back.
    if (event.currentTarget.dataset.sure) {
      await removeSheet(sheet.id);
      $("#x").click();
      return;
    }
    event.currentTarget.dataset.sure = "yes";
    event.currentTarget.textContent = "Tap again to remove";
  };
  await turnTo(number);
}
