import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";

const root = new URL("../", import.meta.url);

/** Runs the install step of sw.js with stand-in browser objects, and returns what it saves. */
async function shellList() {
  const handlers = {};
  let saved = [];
  let installed;
  runInNewContext(readFileSync(new URL("sw.js", root), "utf8"), {
    self: {
      addEventListener: (type, handler) => (handlers[type] = handler),
      skipWaiting: () => {},
    },
    // sw.js asks for fresh copies with Request; the path is all this test needs.
    Request: function (path) {
      this.path = path;
    },
    caches: { open: async () => ({ addAll: async (list) => (saved = [...list]) }) },
  });
  handlers.install({ waitUntil: (promise) => (installed = promise) });
  await installed;
  return saved.map(({ path }) => path.replace(/^\.\//, ""));
}

test("every script is saved for offline use", async () => {
  const scripts = readdirSync(new URL("js", root), { recursive: true })
    .map((path) => "js/" + path.replaceAll("\\", "/"))
    .filter((path) => path.endsWith(".js"));
  const shell = new Set(await shellList());
  assert.deepEqual(
    scripts.filter((path) => !shell.has(path)),
    [],
  );
});
