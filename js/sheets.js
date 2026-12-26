/**
 * The player's own sheet music: PDFs and photos, kept in this browser (IndexedDB) and never sent anywhere.
 * A sheet is { id, title, file, pages, lastPage, added }.
 */
const DATABASE = "rainbowkeys-sheets";
const STORE = "sheets";

// Where the browser does not allow storage, sheets still work until the app is closed.
const unsaved = new Map();

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Runs one request against the store and resolves to its result. */
async function run(mode, action) {
  const database = await open();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

/** Saves a sheet, new or changed. */
export async function saveSheet(sheet) {
  try {
    await run("readwrite", (store) => store.put(sheet));
    unsaved.delete(sheet.id);
  } catch {
    unsaved.set(sheet.id, sheet);
  }
  return sheet;
}

/** Adds a file to the library. */
export function addSheet(file) {
  navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear it when space is short
  const title = file.name
    .replace(/\.[^.]+$/, "")
    .replace(/[_]+/g, " ")
    .trim()
    .slice(0, 80);
  return saveSheet({
    id: "sheet" + Date.now().toString(36),
    title: title || "Sheet music",
    file,
    pages: 1,
    lastPage: 1,
    added: Date.now(),
  });
}

export async function getSheet(id) {
  return unsaved.get(id) || run("readonly", (store) => store.get(id));
}

export async function removeSheet(id) {
  unsaved.delete(id);
  await run("readwrite", (store) => store.delete(id)).catch(() => {});
}

/** Every sheet, newest first. */
export async function listSheets() {
  const saved = await run("readonly", (store) => store.getAll()).catch(() => []);
  return [...unsaved.values(), ...saved].sort((a, b) => b.added - a.added);
}
