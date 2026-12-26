/** The song list. */
import { state as S } from "../state.js";
import { $, esc, view } from "../ui.js";
import { input } from "../input.js";
import { got } from "../progress.js";
import { songBy, forToy } from "../library.js";
import { SONGS, CAROLS, ON_TOY } from "../data/songs.js";
import { colOf, instrument } from "../music/pitch.js";
import { starRow } from "../draw/stars.js";
import { player } from "./player.js";
import { importer } from "./import.js";
import { reader } from "./reader.js";
import { listSheets, getSheet } from "../sheets.js";

export function songsScreen() {
  input.onNote = null;
  const LV = [
    "",
    "First tunes",
    "Five fingers and a stretch",
    "Moving around",
    "Longer melodies",
    "Black keys join in",
  ];
  const sheetRow = ({ id, title, pages }) =>
    `<button class="song" data-sheet="${esc(id)}"><h3>${esc(title)}</h3><span class="soft sm">${pages > 1 ? `${pages} pages` : "Open"}</span></button>`;
  listSheets().then((sheets) => {
    const box = $("#sheets");
    if (box && sheets.length) box.innerHTML = `<h2>Your sheet music</h2>${sheets.map(sheetRow).join("")}`;
  });
  view.innerHTML = `<div class="head"><div class="wrap"><h1>Songs</h1><div class="rowf"><button class="btn go" id="add">Add music</button><input id="find" type="search" placeholder="Search songs" aria-label="Search songs" style="flex:1;min-width:160px;border-radius:25px"></div></div></div><div class="wrap songlists"><div id="sheets"></div><div id="list"></div></div>`;
  const row = (song) => {
    const s = forToy(song) || song; // moved to the notes of the toy
    const ns = s.notes.slice(0, 40),
      ms = ns.filter((n) => n.m).map((n) => n.m),
      lo = Math.min(...ms);
    return `<button class="song" data-id="${esc(s.id)}"><h3>${esc(s.title)}</h3>${starRow(got("song-" + s.id))}<small>${esc(s.credit || "Added by you")}${ON_TOY[s.id] && instrument.id === "piano" ? ". Also on the toy" : ""}${ns.some((n) => n.w) ? ". Sing along" : ""}</small><span class="tune" aria-hidden="true">${ns.map((n) => `<i style="flex:${n.d};height:${n.m ? 9 + (n.m - lo) * 0.8 : 0}px;--c:${n.m ? colOf(n.m) : "none"}"></i>`).join("")}</span></button>`;
  };
  const list = (q) => {
    const playable = (s) => Boolean(forToy(s));
    const f = (s) =>
      (s.title + " " + s.credit + (CAROLS.includes(s.id) ? " christmas carol" : ""))
        .toLowerCase()
        .includes(q);
    let h = "";
    const mine = S.mine.filter(f);
    if (mine.length) h += `<h2 style="margin-top:14px">Your music</h2>` + mine.map(row).join("");
    const carols = CAROLS.map(songBy).filter((s) => f(s) && playable(s));
    const carolList = carols.length
      ? `<h2 style="margin-top:24px">Christmas and New Year</h2>` + carols.map(row).join("")
      : "";
    // The carols come first from November to early January, and last in the rest of the year.
    const today = new Date();
    const festive = today.getMonth() >= 10 || (today.getMonth() === 0 && today.getDate() <= 6);
    if (festive) h += carolList;
    for (let l = 1; l < 6; l++) {
      const a = SONGS.filter((s) => s.lv === l && !CAROLS.includes(s.id) && f(s) && playable(s));
      if (a.length) h += `<h2 style="margin-top:24px">${LV[l]}</h2>` + a.map(row).join("");
    }
    if (!festive) h += carolList;
    if (h && instrument.id !== "piano") {
      const fit = SONGS.filter(playable).length;
      h = `<p>${fit} songs fit the ${instrument.name}. The other ${SONGS.length - fit} need notes it does not have: choose the piano on the first page to see them.</p>${h}`;
    }
    $("#list").innerHTML = h || "<p>No song by that name yet. You can add it with a music file.</p>";
  };
  list("");
  $("#find").oninput = (e) => list(e.target.value.trim().toLowerCase());
  $("#add").onclick = importer;
  $("#sheets").onclick = async (event) => {
    const id = event.target.closest("[data-sheet]")?.dataset.sheet;
    if (id) reader(await getSheet(id));
  };
  $("#list").onclick = (e) => {
    const b = e.target.closest("[data-id]");
    if (b) player(songBy(b.dataset.id));
  };
}
