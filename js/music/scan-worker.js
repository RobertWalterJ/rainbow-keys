/** Runs the scanner away from the page, so the screen stays smooth while it reads. */
import { scanPicture } from "./scan.js";

onmessage = ({ data: { picture, options } }) => {
  try {
    postMessage({ result: scanPicture(picture, options) });
  } catch (error) {
    postMessage({ error: error.message });
  }
};
