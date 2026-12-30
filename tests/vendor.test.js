import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const versions = JSON.parse(read("package.json")).devDependencies;

/** The rows of the table in vendor/README.md. */
const rows = read("vendor/README.md")
  .toString()
  .split("\n")
  .map((line) => line.split("|").map((cell) => cell.trim().replaceAll("`", "")))
  .filter((cells) => /^[0-9a-f]{64}$/.test(cells[8]))
  .map(([, library, version, , , , , file, sha256]) => ({ library, version, file, sha256 }));

test("vendored files match the hashes in vendor/README.md", () => {
  for (const { file, sha256 } of rows) {
    assert.equal(
      createHash("sha256")
        .update(read("vendor/" + file))
        .digest("hex"),
      sha256,
      file,
    );
  }
});

test("every vendored script and font is in the table, at the version pinned in package.json", () => {
  const files = readdirSync(new URL("vendor", root), { recursive: true })
    .map((path) => path.replaceAll("\\", "/"))
    .filter((path) => /\.(js|woff2)$/.test(path));
  assert.deepEqual(rows.map((row) => row.file).sort(), files.sort());
  for (const { library, version } of rows) assert.equal(version.split(",")[0], versions[library], library);
});
