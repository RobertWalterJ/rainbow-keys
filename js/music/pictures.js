/** Opens photos and PDF pages as grey pictures for the scanner. */
import { scanPicture } from "./scan.js";

const PDF_JS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/";
const PDF_SCRIPTS = [
  ["pdf.min.js", "sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e"],
  // Loaded as an ordinary script, which lets PDF.js work where web workers from other sites are blocked.
  ["pdf.worker.min.js", "sha384-SnzOobpRMLXZ52iJvZm/C0fYw0OQemTXzTjIsdsfMcrCtCEe9qgzxTd3RSklO5x2"],
];
const LONGEST_SIDE = 2600; // pixels: enough detail, without running a phone out of memory

function loadScript(name, integrity) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    Object.assign(script, { src: PDF_JS + name, integrity, crossOrigin: "anonymous", onload: resolve });
    script.onerror = () =>
      reject(Error("Reading a PDF needs the internet the first time. A photo works offline."));
    document.head.append(script);
  });
}

async function pdfLibrary() {
  if (!window.pdfjsLib) for (const [name, integrity] of PDF_SCRIPTS) await loadScript(name, integrity);
  return window.pdfjsLib;
}

function canvasOf(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

/**
 * Opens a photo or a PDF.
 *
 * @param {File} file
 * @returns {Promise<{pages: number, page: (number: number) => Promise<HTMLCanvasElement>}>}
 */
export async function openPicture(file) {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (isPdf) {
    const library = await pdfLibrary();
    const document = await library.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false })
      .promise;
    return { pages: document.numPages, page: (number) => drawPdfPage(document, number) };
  }
  let bitmap;
  try {
    bitmap = await createImageBitmap(file); // turns the photo the right way up
  } catch {
    throw Error("This picture could not be opened. A JPEG or PNG will work.");
  }
  const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
  const { canvas, context } = canvasOf(bitmap.width * scale, bitmap.height * scale);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { pages: 1, page: async () => canvas };
}

async function drawPdfPage(document, number) {
  const page = await document.getPage(number);
  const { width, height } = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: LONGEST_SIDE / Math.max(width, height) });
  const { canvas, context } = canvasOf(viewport.width, viewport.height);
  await page.render({ canvasContext: context, viewport }).promise;
  return canvas;
}

/** A canvas as the grey picture that the scanner reads. */
export function greyPicture(canvas) {
  const { width: w, height: h } = canvas;
  const { data: rgba } = canvas.getContext("2d").getImageData(0, 0, w, h);
  const data = new Uint8Array(w * h);
  for (let i = 0; i < data.length; i++) {
    data[i] = rgba[i * 4] * 0.3 + rgba[i * 4 + 1] * 0.59 + rgba[i * 4 + 2] * 0.11;
  }
  return { data, w, h };
}

/** Scans in a worker, or on the page where workers are not allowed. */
export function scan(picture, options) {
  return new Promise((resolve, reject) => {
    const here = () => {
      try {
        resolve(scanPicture(picture, options));
      } catch (error) {
        reject(error);
      }
    };
    let worker;
    try {
      worker = new Worker(new URL("./scan-worker.js", import.meta.url), { type: "module" });
    } catch {
      setTimeout(here, 50);
      return;
    }
    worker.onmessage = ({ data }) => {
      worker.terminate();
      if (data.error) reject(Error(data.error));
      else resolve(data.result);
    };
    worker.onerror = () => {
      worker.terminate();
      here();
    };
    worker.postMessage({ picture, options });
  });
}
