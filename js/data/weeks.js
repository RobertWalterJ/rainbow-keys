/**
 * One small plan for each week, for a grown-up with a child of about one to three: a song to learn, one way to
 * play together, and one thing about why sounds differ. The weeks follow no calendar. A week lasts as long as
 * both of them like it, because a song a child knows is worth more than a new one.
 *
 * `do` and `say` are read at a glance before the phone is put down, so keep each to a sentence or two. `say` is
 * for the child: a few warm words, never a test. `why` is for the grown-up: the plain idea first, then its proper
 * name in bold. `with` names the toys that an idea needs. Every song must fit all three toys (a test checks).
 */

/** Ways to play with the child. `watch` is a sign that they are enjoying it. `further` is for two and up. */
export const TOGETHER = {
  copy: {
    name: "Copy your child",
    do: "Let your child play any key. Play the same one, then wait and look at them.",
    say: "Your turn!",
    watch: "A look back at you. It often means: do it again.",
    further: "Play two keys for them to copy. Then swap, and copy theirs.",
    why: "Conversation is built from turns, and so is music made together. This is <b>call and response</b>, and your child is the one who calls.",
  },
  stop: {
    name: "Stop and go",
    do: "Bang on anything together, then freeze with a surprised face. Wait for your child to start you again.",
    say: "Stop! … Go!",
    watch: "A wiggle, a sound or a bang that asks for more.",
    further: "Let your child be the one who says stop and go, and do exactly as you are told.",
    why: "Silence is part of music too. Your child is feeling a <b>rest</b>, long before meeting one on a page.",
  },
  bounce: {
    name: "Knee bounce",
    do: "Sit your child on your lap. Sing the song and bounce once on every beat.",
    say: "Bounce, bounce, bounce",
    watch: "They keep rocking when you stop.",
    further: "Clap the beat together, or let them drum it on a pot.",
    why: "The even pulse under a song is the <b>beat</b>. Babies move to music long before they can match it, so for now your lap keeps the beat for both of you.",
  },
  sway: {
    name: "Slow star, fast star",
    do: "Hold your child and sway while you sing very slowly. Then sing it again, quick and bouncy.",
    say: "Slooow … and fast!",
    watch: "They grow still for one, and wriggle for the other.",
    further: "Ask which they want next, the slow star or the fast one.",
    why: "The notes are the same both times. Only the speed of the beat has changed, which is called <b>tempo</b>, and it changes the whole mood.",
  },
  hands: {
    name: "Big shark, baby shark",
    do: "Sing the big shark with your whole arms and a big voice. Sing the baby with two fingers and a whisper.",
    say: "Big! … tiny",
    watch: "They try the other one after you.",
    further: "Make up a middle-sized shark between the two. What does it sound like?",
    why: "Loud and quiet in music are called <b>dynamics</b>. Your child sees the difference in your arms and hears it in your voice at the same moment.",
  },
  row: {
    name: "Row together",
    do: "Sit on the floor, face to face. Hold hands and rock back and forth as you sing.",
    say: "Row, row, row",
    watch: "They pull your hands to start again.",
    further: "Let your child choose how fast the boat goes.",
    why: "This song rocks in two big beats, and each one holds three small ones. That lilt is called <b>six-eight time</b>, and rocking is the best way to learn it.",
  },
  gap: {
    name: "Leave a gap",
    do: "Sing the song and stop just before the animal's sound. Wait a moment, then make it together.",
    say: "With a … moo!",
    watch: "Any sound in the gap. It all counts.",
    further: "Let your child choose the next animal, even a silly one.",
    why: "A song we know lets us guess what comes next. The gap gives your child the time, and the reason, to put something there. Musicians would call it a <b>pause</b>.",
  },
  fall: {
    name: "All fall down",
    do: "Stand and hold hands. Sing, then sink to the floor together on the word down.",
    say: "Falling … down!",
    watch: "They start to bend before you get there.",
    further: "Let your child choose a new way for the bridge to end: jump, spin or freeze.",
    why: "Each line of the song is one <b>phrase</b>, a musical sentence. Moving at the end of each one lets your child feel where it finishes.",
  },
  hide: {
    name: "Where am I?",
    do: "Hide behind a door or a couch and play a few notes. Let your child come and find you.",
    say: "Where am I?",
    watch: "The head turns first, and then the feet go.",
    further: "Swap places. Let them hide and play, and take your time finding them.",
    why: "A sound from the left reaches the left ear a tiny bit sooner, and a little louder. The brain uses that difference to point the way. This is called <b>localization</b>.",
  },
  tiptoe: {
    name: "Tiptoe and stomp",
    do: "Tiptoe round the room and sing in a whisper. Then stomp and sing out loud.",
    say: "Shhh … STOMP!",
    watch: "They change their feet when you change your voice.",
    further: "Take turns leading. One sings loud or quiet, and the other moves to match.",
    why: "Quiet is <b>piano</b> in Italian and loud is <b>forte</b>. The piano was first named for doing both.",
  },
  climb: {
    name: "Up the clock",
    do: "Walk two fingers up your child's arm as the mouse runs up. Run them down again when it runs down.",
    say: "Up, up, up … down!",
    watch: "They hold the arm out for another go.",
    further: "Play notes that climb or fall, and ask them to show you which with a hand.",
    why: "Nothing really moves up in a high sound. We borrow the words high and low for <b>pitch</b>, so children learn them best with something they can see and feel.",
  },
  march: {
    name: "Marching band",
    do: "Each of you takes something to bang. March round the room and sing.",
    say: "Left, right, left, right",
    watch: "They join the line, or lead it.",
    further: "Let your child lead. Speed up or slow down only when they do.",
    why: "We have two feet, so marches count in twos or fours. That repeating count is called the <b>metre</b>, and here your feet keep it.",
  },
};

/** Why things sound different. `waves` draws the difference: see draw/wave.js. */
export const SOUNDS = {
  length: {
    name: "Long bar, short bar",
    with: ["xylophone"],
    do: "Tap the longest bar and crouch down low. Tap the shortest and reach up high.",
    say: "Big bar, low. Little bar, high.",
    why: "Every sound is something shaking. A long bar shakes slowly, and we hear a low note. A short bar shakes fast, and we hear a high one. The speed of the shaking is the <b>frequency</b>.",
    waves: [
      { name: "Long bar", shakes: 4 },
      { name: "Short bar", shakes: 13 },
    ],
  },
  hush: {
    name: "Ring and hush",
    with: ["xylophone"],
    do: "Tap a bar and let it ring. Tap it again, then touch it with a finger.",
    say: "Riiing … hush.",
    why: "The bar goes on shaking after the tap, a little less each moment. Your finger takes that shaking away, so the sound stops. This is called <b>damping</b>, and it is what the felts in a real piano do.",
    waves: [
      { name: "Left to ring", shakes: 11, fade: 1.6 },
      { name: "Touched", shakes: 11, fade: 1.6, stop: 0.32 },
    ],
  },
  voices: {
    name: "One tune, three voices",
    with: ["piano", "xylophone", "kalimba"],
    do: "Play G, E, G on one toy. Then play the same three notes on the next toy, and the next.",
    say: "Same song. New voice!",
    why: "Inside every note there are quieter, higher ones, called <b>overtones</b>. Each toy has its own mix, and that mix is why you can tell them apart with your eyes closed.",
    waves: [
      { name: "One toy", shakes: 5 },
      { name: "Another", shakes: 5, mix: [0.5, 0.35] },
      { name: "A third", shakes: 5, mix: [0, 0.2, 0, 0.45] },
    ],
  },
  force: {
    name: "Soft tap, big tap",
    with: ["xylophone"],
    do: "Tap one bar as softly as you can. Then tap the same bar harder.",
    say: "Soft … LOUD!",
    why: "A harder tap makes the bar shake further, so it is louder. It does not shake any faster, so the note stays the same. How far it shakes is the <b>amplitude</b>.",
    waves: [
      { name: "Soft tap", shakes: 8, size: 0.25 },
      { name: "Big tap", shakes: 8 },
    ],
  },
  metal: {
    name: "Ting and tock",
    with: [],
    do: "Tap a metal pot with a wooden spoon. Then tap a wooden board.",
    say: "Ting! … Tock.",
    why: "Metal loses its shaking slowly, so it rings. Wood soaks up its own shaking almost at once, so you hear only a knock. The way a sound dies away is its <b>decay</b>.",
    waves: [
      { name: "Metal", shakes: 12, fade: 1.2 },
      { name: "Wood", shakes: 12, fade: 11 },
    ],
  },
  tine: {
    name: "Middle key, edge key",
    with: ["kalimba"],
    do: "Pluck the longest key, in the middle. Then pluck the shortest one, at the edge.",
    say: "Looow … high!",
    why: "It is the rule of the xylophone on another toy: longer metal shakes more slowly and sounds lower. How high or low we hear a note is its <b>pitch</b>.",
    waves: [
      { name: "Middle key", shakes: 4 },
      { name: "Edge key", shakes: 15 },
    ],
  },
  feel: {
    name: "Feel the buzz",
    with: ["kalimba"],
    do: "Rest your child's hand on the wood while you pluck a key.",
    say: "Bzzz! Can you feel it?",
    why: "A thin key moves very little air by itself. It makes the wooden body shake too, and the wood moves far more air, so the sound is louder. The wood is the <b>soundboard</b>.",
    waves: [
      { name: "Key alone", shakes: 8, size: 0.2 },
      { name: "With the wood", shakes: 8 },
    ],
  },
  cushion: {
    name: "Hold it, hug it",
    with: [],
    do: "Dangle a metal spoon from a string and tap it with another. Then hold it tight in your hand and tap it again.",
    say: "Ting! … Oh! Where did it go?",
    why: "A thing can ring only if it is free to shake. Your hand soaks up the shaking, which is <b>damping</b> again. It is why xylophone bars rest on just two small points.",
    waves: [
      { name: "Dangling", shakes: 12, fade: 1.2 },
      { name: "Held", shakes: 12, fade: 12 },
    ],
  },
  mallet: {
    name: "Hard stick, soft stick",
    with: ["xylophone"],
    do: "Tap a bar with the mallet. Then wrap a sock round the end and tap it again.",
    say: "Ting! … Boop.",
    why: "A hard tip wakes the high, bright sounds inside the note. A soft tip leaves most of them asleep, so the note is rounder. The character of a sound is its <b>timbre</b>, said TAM-ber.",
    waves: [
      { name: "Hard tip", shakes: 5, mix: [0.2, 0, 0.6] },
      { name: "Soft tip", shakes: 5 },
    ],
  },
  voice: {
    name: "The buzz in you",
    with: [],
    do: "Put your child's hand flat on your chest. Hum as low as you can, and then higher.",
    say: "Mmmm",
    why: "Your voice is something shaking as well: two small folds in your throat, the <b>vocal folds</b>. Stretch them tighter and they shake faster, and your hum goes up.",
    waves: [
      { name: "Low hum", shakes: 4, mix: [0.4] },
      { name: "High hum", shakes: 10, mix: [0.4] },
    ],
  },
  sounds: {
    name: "One key, many sounds",
    with: ["piano"],
    do: "Press one key. Change the toy to another of its sounds and press the same key again.",
    say: "Same key. New sound!",
    why: "Nothing inside this piano is struck. A small speaker shakes the air, and it can copy any pattern of shaking. An instrument that works this way is <b>electronic</b>.",
    waves: [
      { name: "One sound", shakes: 6, mix: [0.5, 0.2], fade: 1.5 },
      { name: "Another", shakes: 6, mix: [0, 0.35, 0, 0.2] },
    ],
  },
  size: {
    name: "Big pot, small pot",
    with: [],
    do: "Turn two pots of different sizes upside down. Tap one and then the other.",
    say: "Which one is lower?",
    why: "Bigger things usually shake more slowly, so they usually sound lower. Pots can surprise you. Guess first, then listen: that is an <b>experiment</b>.",
    waves: [
      { name: "Big pot", shakes: 5, fade: 1.5 },
      { name: "Small pot", shakes: 12, fade: 1.5 },
    ],
  },
};

/** [song, way to play together, why sounds differ] */
export const WEEKS = [
  ["rain", "copy", "length"],
  ["buns", "stop", "hush"],
  ["mary", "bounce", "voices"],
  ["twinkle", "sway", "force"],
  ["shark", "hands", "metal"],
  ["row", "row", "tine"],
  ["farm", "gap", "feel"],
  ["london", "fall", "cushion"],
  ["baa", "hide", "mallet"],
  ["mice", "tiptoe", "voice"],
  ["hickory", "climb", "sounds"],
  ["saints", "march", "size"],
].map(([song, together, sound]) => ({ song, together, sound }));
