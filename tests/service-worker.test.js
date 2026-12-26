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
  const scripts = ["js", "vendor"]
    .flatMap((folder) =>
      readdirSync(new URL(folder, root), { recursive: true }).map(
        (path) => folder + "/" + path.replaceAll("\\", "/"),
      ),
    )
    // PDF.js is large, so it is saved when first used rather than at install.
    .filter((path) => path.endsWith(".js") && !path.startsWith("vendor/pdfjs/"));
  const shell = new Set(await shellList());
  assert.deepEqual(
    scripts.filter((path) => !shell.has(path)),
    [],
  );
});
