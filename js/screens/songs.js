/** The song library: search, filters and the list. */
import { save, state } from "../state.js";
import { $, $$, esc, view } from "../ui.js";
import { input } from "../input.js";
import { got } from "../progress.js";
import { songBy, forToy } from "../library.js";
import { SONGS, CAROLS } from "../data/songs.js";
import { FILTERS, findSongs } from "../finder.js";
import { colOf, instrument } from "../music/pitch.js";
import { starRow } from "../draw/stars.js";
import { player } from "./player.js";
import { importer } from "./import.js";
import { reader } from "./reader.js";
import { listSheets, getSheet } from "../sheets.js";

const LEVELS = [
  "First tunes",
  "Five fingers and a stretch",
  "Moving around",
  "Longer melodies",
  "Black keys join in",
];

let filter = FILTERS[0]; // stays as it was when the page is opened again

const playable = (song) => Boolean(forToy(song));
const isLoved = (song) => Boolean(state.loved?.[song.id]);

/** From November to early January the carols come before the levels, and after them in the rest of the year. */
function isFestive() {
  const today = new Date();
  return today.getMonth() >= 10 || (today.getMonth() === 0 && today.getDate() <= 6);
}

/** The start of the tune as coloured bars: their height is the pitch and their width the length. */
function tuneHTML(notes) {
  const start = notes.slice(0, 24);
  const lowest = Math.min(...start.filter((note) => note.m).map((note) => note.m));
  const bars = start.map(({ m, d }) =>
    m
      ? `<i style="flex:${d};height:${9 + (m - lowest) * 0.8}px;--c:${colOf(m)}"></i>`
      : `<i style="flex:${d};--c:none"></i>`,
  );
  return `<span class="tune" aria-hidden="true">${bars.join("")}</span>`;
}

const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20Z"/></svg>`;

function songHTML(original) {
  const song = forToy(original) || original; // moved to the notes of the toy
  const stars = got("song-" + song.id);
  return `<div class="song"><button data-id="${esc(song.id)}"><h3>${esc(song.title)}</h3>${stars ? starRow(stars) : ""}${tuneHTML(song.notes)}</button><button class="heart" data-love="${esc(song.id)}" aria-pressed="${isLoved(song)}" aria-label="Favourite: ${esc(song.title)}">${HEART}</button></div>`;
}

const groupHTML = (title, songs) =>
  songs.length ? `<section><h2>${title}</h2>${songs.map(songHTML).join("")}</section>` : "";

/** Every song that passes the filter, in groups. */
function groupsHTML(songs) {
  if (filter.id !== "all" && filter.id !== "easy") return groupHTML(filter.label, songs);
  const mine = songs.filter((song) => state.mine.includes(song));
  const carols = groupHTML(
    "Christmas and New Year",
    CAROLS.map((id) => songs.find((song) => song.id === id)).filter(Boolean),
  );
  const levels = LEVELS.map((title, i) =>
    groupHTML(
      title,
      songs.filter((song) => song.lv === i + 1 && !CAROLS.includes(song.id)),
    ),
  ).join("");
  const loved = filter.id === "all" ? groupHTML("Favourites", songs.filter(isLoved)) : "";
  return loved + groupHTML("My music", mine) + (isFestive() ? carols + levels : levels + carols);
}

const NOTHING = {
  loved: "Tap the heart beside a song, and it will wait for you here.",
  mine: "Music that you add will be here. Tap Add music to begin.",
};

function showList() {
  const typed = $("#find").value.trim();
  const all = [...state.mine, ...SONGS].filter(playable);
  const songs = typed ? findSongs(all, typed) : all.filter((song) => filter.test(song, state));
  $("#filters").hidden = $("#sheets").hidden = Boolean(typed);
  if (!["all", "mine"].includes(filter.id)) $("#sheets").hidden = true;
  $$("#filters button").forEach((button) =>
    button.setAttribute("aria-pressed", button.dataset.filter === filter.id),
  );
  const missing = SONGS.length - SONGS.filter(playable).length;
  const note =
    missing && !typed && filter.id === "all"
      ? `<p class="soft">${missing} more songs need notes that the ${instrument.name} does not have. They are here when the toy is the piano.</p>`
      : "";
  $("#list").innerHTML = songs.length
    ? (typed
        ? groupHTML(songs.length === 1 ? "1 song" : `${songs.length} songs`, songs)
        : groupsHTML(songs)) + note
    : `<p>${typed ? "No song by that name yet. Try fewer letters, or tap Add music to bring in your own." : NOTHING[filter.id] || "No songs here for this toy."}</p>`;
}

async function showSheets() {
  const sheets = await listSheets();
  const box = $("#sheets");
  if (!box || !sheets.length) return;
  const rows = sheets.map(
    ({ id, title, pages }) =>
      `<div class="song"><button data-sheet="${esc(id)}"><h3>${esc(title)}</h3><span class="soft sm">${pages > 1 ? `${pages} pages` : "Open"}</span></button></div>`,
  );
  box.innerHTML = `<section><h2>My sheet music</h2>${rows.join("")}</section>`;
}

function love(button) {
  const id = button.dataset.love;
  const loved = !state.loved?.[id];
  state.loved = { ...state.loved, [id]: loved };
  save();
  // Only the hearts change, so that the list does not jump under a finger.
  $$("[data-love]")
    .filter((each) => each.dataset.love === id)
    .forEach((each) => each.setAttribute("aria-pressed", loved));
}

export function songsScreen() {
  input.onNote = null;
  const chips = FILTERS.map(
    ({ id, label }) => `<button class="pill" data-filter="${id}">${label}</button>`,
  ).join("");
  view.innerHTML = `<div class="head finder"><div class="wrap"><h1>Songs</h1><input id="find" type="search" placeholder="Search songs" aria-label="Search songs by name or words" autocomplete="off"><button class="btn" id="add">Add music</button><div class="scroll" id="filters" role="group" aria-label="Which songs?">${chips}</div></div></div>
    <div class="wrap songlists"><div id="sheets"></div><div id="list" aria-live="polite"></div></div>`;
  showList();
  showSheets();
  $("#find").oninput = showList;
  $("#add").onclick = importer;
  $("#filters").onclick = (event) => {
    const id = event.target.closest("[data-filter]")?.dataset.filter;
    if (!id) return;
    filter = FILTERS.find((each) => each.id === id);
    showList();
    view.scrollTop = 0;
  };
  $("#sheets").onclick = async (event) => {
    const id = event.target.closest("[data-sheet]")?.dataset.sheet;
    if (id) reader(await getSheet(id));
  };
  $("#list").onclick = (event) => {
    const heart = event.target.closest("[data-love]");
    if (heart) return love(heart);
    const id = event.target.closest("[data-id]")?.dataset.id;
    if (id) player(songBy(id));
  };
}
