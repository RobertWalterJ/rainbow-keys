/** The Install button. Chrome offers installing through an event; other browsers need their own menu. */
import { toast } from "./ui.js";

let offer = null; // Chrome's saved offer, good for one use

const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
/** There is something to install only on the app's own address, and only until it is installed. */
const canInstall = () => window.top === window && !installed();

export const installBtn = () =>
  canInstall()
    ? '<button class="pill" data-install><svg class="pic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>Install</button>'
    : "";

addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault(); // keep it for our own button
  offer = event;
});

addEventListener("appinstalled", () => {
  offer = null;
  document.querySelectorAll("[data-install]").forEach((button) => button.remove());
  toast("Installed. Look for the star on your home screen.");
});

async function install() {
  if (offer) {
    const saved = offer;
    offer = null;
    await saved.prompt();
    return;
  }
  const apple = /iPad|iPhone/.test(navigator.userAgent);
  toast(
    apple
      ? "In Safari, tap Share, then Add to Home Screen."
      : "In Chrome, open the three-dot menu, then tap Add to Home screen or Install app.",
  );
}

document.addEventListener("click", (event) => {
  if (event.target.closest?.("[data-install]")) install();
});
