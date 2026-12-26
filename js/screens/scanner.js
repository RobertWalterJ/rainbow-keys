/** Scan sheet music: choose the page, answer two quick questions, then check the result in the editor. */
import { $, bar, show } from "../ui.js";
import { openPicture, greyPicture, scan } from "../music/pictures.js";
import { barsToSong, guessTime } from "../music/scan.js";
import { fitToPiano } from "../music/fit.js";
import { editor } from "./editor.js";

const KEYS = [
  ["auto", "Work it out"],
  [0, "None"],
  ...[1, 2, 3, 4, 5, 6].map((count) => [count, `${count} sharp${count > 1 ? "s" : ""} (♯)`]),
  ...[1, 2, 3, 4, 5, 6].map((count) => [-count, `${count} flat${count > 1 ? "s" : ""} (♭)`]),
];
const TIMES = ["Work it out", "2/4", "3/4", "4/4", "5/4", "3/8", "6/8", "7/8", "9/8", "12/8"];
const options = (list) => list.map(([value, name]) => `<option value="${value}">${name}</option>`).join("");

/**
 * @param {File} file a photo, a picture or a PDF
 * @param {number} [firstPage] the page to show first
 */
export async function scanner(file, firstPage = 1) {
  show(
    `<div class="sheet">${bar("Scan sheet music")}<div class="wrap scanpage"><p id="say">Opening the page…</p></div></div>`,
  );
  let source;
  let canvas;
  try {
    source = await openPicture(file);
    canvas = await source.page(firstPage);
  } catch (error) {
    if ($("#say")) $("#say").textContent = error.message;
    return;
  }
  if (!$(".scanpage")) return; // closed while opening

  const pages =
    source.pages > 1
      ? `<label>Page<select id="page">${options(Array.from({ length: source.pages }, (_, i) => [i + 1, `${i + 1} of ${source.pages}`]))}</select></label>`
      : "";
  $(".scanpage").innerHTML = `<div class="scanpic" id="pic"></div>
    <div class="scanask">${pages}
      <label>Signs beside the clef<select id="key">${options(KEYS)}</select></label>
      <label>Time signature<select id="time">${options(TIMES.map((time) => [time, time]))}</select></label>
      <label>Which line<select id="lines"><option value="auto">The melody</option><option value="all">Every line</option><option value="top">Top line of each pair</option></select></label>
      <label>Clef<select id="clef"><option value="treble">Treble (curly)</option><option value="bass">Bass (two dots)</option></select></label>
      <button class="btn go" id="read">Read the music</button>
      <p id="say" role="status">Works best on clean printed music with one melody line. Take the photo straight on, in good light, close enough that a few lines fill the picture. You can fix any note afterwards.</p>
    </div>`;
  if ($("#page")) $("#page").value = firstPage;
  $("#pic").append(canvas);
  $("#page")?.addEventListener("change", async (event) => {
    canvas = await source.page(Number(event.target.value));
    $("#pic").replaceChildren(canvas);
  });
  $("#read").onclick = read;

  async function read() {
    const chosenKey = $("#key").value;
    const time = $("#time").value;
    const lines = $("#lines").value;
    const button = $("#read");
    button.disabled = true;
    $("#say").textContent = "Reading the notes…";
    $("#pic").classList.add("reading");
    try {
      const { bars, key } = await scan(greyPicture(canvas), {
        key: chosenKey === "auto" ? undefined : Number(chosenKey),
        clef: $("#clef").value,
        staves: lines === "auto" ? undefined : lines,
      });
      if (!$(".scanpage")) return;
      const song = barsToSong(bars, {
        title: file.name.replace(/\.[^.]+$/, "").slice(0, 60) || "Scanned tune",
        time: /\d/.test(time) ? time.split("/").map(Number) : guessTime(bars),
        flats: key < 0,
      });
      editor(fitToPiano(song), { picture: canvas });
    } catch (error) {
      if (!$(".scanpage")) return;
      $("#say").textContent = error.message;
      button.disabled = false;
      $("#pic").classList.remove("reading");
    }
  }
}
