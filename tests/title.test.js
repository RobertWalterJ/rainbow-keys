import test from "node:test";
import assert from "node:assert/strict";
import { tidyTitle } from "../js/music/title.js";

test("a title from a file is made fit to show, and one that is fine is left alone", () => {
  assert.equal(tidyTitle("LITTLE BO-PEEP."), "Little Bo-Peep");
  assert.equal(tidyTitle("SING A SONG OF SIXPENCE."), "Sing a Song of Sixpence");
  assert.equal(tidyTitle("À LA CLAIRE FONTAINE"), "À La Claire Fontaine");
  assert.equal(tidyTitle("my_first_tune"), "my first tune");
  assert.equal(tidyTitle("Hey, Diddle, Diddle"), "Hey, Diddle, Diddle");
  assert.equal(tidyTitle("Wait..."), "Wait...");
  assert.equal(tidyTitle("Untitled"), "My tune");
});
