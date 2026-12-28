/** Notes for grown-ups. */
import { $, view, toast, fold } from "../ui.js";
import { input, canUseMidi, connectMidi } from "../input.js";
import { state, save } from "../state.js";
import { say } from "../cues.js";
import { Sound } from "../audio/sound.js";
import { instrument, nameOf, cv } from "../music/pitch.js";
import { staffSVG } from "../draw/notation.js";
import { importer } from "./import.js";
import { chart } from "./chart.js";
import { installBtn } from "../install.js";
import { tuner } from "./tuner.js";

const TOY_HELP = {
  xylophone:
    "<li>Put the longest bar, the purple one, on the left. Then the bars match the screen from left to right.</li><li>The app already knows how these bars should sound. If it still mishears yours, teach it: play each bar twice, from the longest to the shortest. It takes about a minute.</li><li>The colours follow the toy: purple C, blue D, teal E, green F, yellow G, orange A, red B, and a darker red for the high C.</li>",
  kalimba:
    "<li>This is the common 17-key kalimba in C. The longest key, in the middle, is C, and the notes climb by taking turns: left, right, left, right. The numbers match the ones printed on many kalimbas: 1 is C.</li><li>The app allows for keys that are a little out of tune. If it still mishears yours, teach it: pluck each key twice, from the longest to the shortest.</li><li>Kalimba keys are plain metal, so the app uses the colours of the piano. Small stickers near the top of each key make them match.</li>",
};

export function guideScreen() {
  input.onNote = null;
  const m = [64, 62, 60];
  const eg = (c, l) =>
    staffSVG(
      { time: [3, 4] },
      m.map((x) => ({ m: x, d: 1 })),
      0,
      { width: 200, scale: 1.5, colour: c, letters: l, only: true },
    );
  const onPiano = instrument.id === "piano";
  const beside = `<ul>${onPiano ? "" : TOY_HELP[instrument.id]}${onPiano ? "<li>Stand the phone or tablet sideways on the ledge above the keys. In Stars view, each stripe on the screen matches a stripe on the piano lid.</li>" : ""}<li>The app waits for each note for as long as it takes. When your child plays it on the real ${instrument.name}, tap <b>Got it</b> to move on, or tap the key on the screen.</li><li>${Sound.canListen() ? "Turn on <b>Hear me</b> and the app listens through the microphone and moves on by itself. " + (onPiano ? "Set the toy to one note (Play Music) and its piano sound. Animal and singing sounds will confuse it." : "Play one note at a time.") : "The microphone is not available here. Open the app in your phone's browser from its own web address, and it can listen to the real piano and move on by itself."}</li></ul>`;
  const reading = `<p>Colour gets a child playing on day one. It can also become the only thing they look at, so the help fades in four steps. In any song you can switch Colours and Letters on or off yourself.</p><div class="ladder"><figure><div class="rowf" style="gap:4px;justify-content:center;padding:26px 0">${m.map((x) => `<span class="bl" style="${cv(x)};width:34px;height:52px;font-size:20px">${nameOf(x)}</span>`).join("")}</div>Colour blocks</figure><figure>${eg(1, 1)}Colours and letters</figure><figure>${eg(1, 0)}Colours only</figure><figure>${eg(0, 0)}Plain notation</figure></div><div><button class="btn" id="chart">See every symbol</button></div>`;
  const toyAlone = `<ul><li><b>One note, Play Music:</b> free play with ten sounds. Use this setting with the app.</li><li><b>Two notes, Duet Time:</b> press a coloured key to choose a tune, then any keys to play along.</li><li><b>Star, lid up, Follow the Lights:</b> press a coloured key to choose one of 15 tunes, easiest on the left, then follow the stars. Songs marked "Also on the toy" have an <b>On the toy</b> button that says which key. The toy may play the tune from a different starting note.</li><li><b>Star, lid flat, Jam Session:</b> every key makes rock, classical or jazz.</li><li>The blue buttons set a metronome with five speeds. The toy switches itself off after about two minutes without a key press.</li></ul>`;
  const ideas = `<ul><li><b>Ear before eye.</b> A child hears and copies a pattern before seeing it written. This is common ground between the Kodály, Suzuki and Gordon approaches.</li><li><b>One new thing at a time.</b> When real notation first appears, the tune, keys and colours are already familiar.</li><li><b>Rhythm in the body.</b> Ta and ti-ti are spoken and tapped before they are read.</li><li><b>Small chunks.</b> Songs split into phrases. Get one phrase easy, then join it to the next.</li><li><b>Remember, then rest, then remember again.</b> Notes come back for a warm-up after 1, 2, 4, 8 and then 16 days. Missed ones come back sooner.</li><li><b>No buzzers.</b> A wrong key simply sounds and wiggles. Two or three stars means ready to move on, and nothing is ever locked.</li></ul><h3>With little ones</h3><ul><li>Let them press everything first. Free play is real learning.</li><li>Sing the song together before opening it.</li><li>Name what they did: "You found every G by yourself."</li><li>If they only want to watch the stars today, that is fine too.</li></ul>`;
  const music = `<p>The app can <b>scan</b> a photo or PDF of printed sheet music. It works best with one clear melody line, and you can fix any note afterwards. It also opens MusicXML, MIDI and ABC files, which are more exact. Every tune is moved to fit these 25 keys.</p><ul><li><a href="https://imslp.org" target="_blank" rel="noopener">IMSLP</a>: the largest library of public-domain scores, as PDFs. Try easy melodies and folk song books.</li><li><a href="https://www.gutenberg.org/ebooks/61009" target="_blank" rel="noopener">Our Old Nursery Rhymes</a> at Project Gutenberg: 30 nursery rhymes from 1911, with music files that open here.</li><li><a href="https://trillian.mit.edu/~jc/music/book/EverydaySongBook/" target="_blank" rel="noopener">The Everyday Song Book</a>: about 100 American school songs from 1927, as ABC text to paste in.</li><li><a href="https://levysheetmusic.mse.jhu.edu" target="_blank" rel="noopener">Lester S. Levy Collection</a>: scanned American popular songs.</li><li><a href="https://hymnary.org" target="_blank" rel="noopener">Hymnary.org</a>: hymn melodies as page scans and music files.</li><li><a href="https://www.mutopiaproject.org" target="_blank" rel="noopener">Mutopia Project</a>: free classical editions, with MIDI files.</li><li><a href="https://abcnotation.com" target="_blank" rel="noopener">abcnotation.com</a>: a huge collection of folk tunes. Copy the ABC text and paste it in.</li><li><a href="https://musescore.com/openscore" target="_blank" rel="noopener">OpenScore on MuseScore</a>: public-domain scores as MusicXML and MIDI. An account may be needed.</li></ul><p class="soft sm">Public domain rules differ between countries. A site abroad may offer a piece that is still protected where you live.</p><div><button class="btn go" id="add2">Add music</button></div>`;
  view.innerHTML = `<div class="head"><div class="wrap"><h1>For grown-ups</h1><div class="rowf">
      ${Sound.canListen() ? `<button class="btn" id="tune">${onPiano ? "Match the app to your piano" : `Teach the app your ${instrument.name}`}</button>` : ""}
      ${canUseMidi() ? '<button class="btn" id="midi">Connect a digital piano</button>' : ""}
      <button class="pill" id="voice" aria-pressed="${!state.quiet}">Spoken help</button>${installBtn()}</div></div></div>
    <div class="wrap folds">
      ${fold(`Using it beside the ${instrument.name}`, beside, "guide")}
      ${fold("From colours to reading music", reading, "guide")}
      ${fold("Finding more music", music, "guide")}
      ${fold("How the lessons work", ideas, "guide")}
      ${onPiano ? fold("What the toy piano does by itself", toyAlone, "guide") : ""}
      <p class="soft sm">Rainbow Keys is a home-made companion and is not connected with LeapFrog, Fisher-Price or any kalimba maker. Music symbols: Bravura by Steinberg, SIL Open Font License.</p></div>`;
  $("#voice").onclick = (event) => {
    state.quiet = !state.quiet;
    save();
    event.currentTarget.setAttribute("aria-pressed", !state.quiet);
    say("Your turn");
  };
  $("#add2").onclick = importer;
  $("#chart").onclick = chart;
  $("#midi")?.addEventListener("click", () =>
    connectMidi().then(
      (count) =>
        toast(count ? "Connected. Play a key." : "No piano found yet. Plug it in and it will connect."),
      () => toast("This browser did not allow MIDI."),
    ),
  );
  $("#tune")?.addEventListener("click", tuner);
}
