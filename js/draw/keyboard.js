import { WHITES, cv, nameOf, isBlack } from "../music/pitch.js";
export function keyboard(el, lo, hi, onKey) {
  const w = WHITES.filter((m) => m >= lo && m <= hi),
    W = 100 / w.length;
  el.className = "keys";
  el.setAttribute("role", "group");
  el.setAttribute("aria-label", "Piano keys");
  el.innerHTML =
    w
      .map(
        (m) =>
          `<button class="k" data-m="${m}" style="${cv(m)}" aria-label="${nameOf(m)}"><span>${nameOf(m)}</span></button>`,
      )
      .join("") +
    w
      .slice(0, -1)
      .map((m, i) =>
        isBlack(m + 1)
          ? `<button class="bk" data-m="${m + 1}" style="width:${W * 0.58}%;left:${W * (i + 1) - W * 0.29}%" aria-label="${nameOf(m + 1)}"><span>${nameOf(m + 1)}</span></button>`
          : "",
      )
      .join("");
  const down = new Map(),
    at = (m) => el.querySelector(`[data-m="${m}"]`);
  const hit = (e) =>
    +(document.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-m]")?.dataset.m || 0);
  const press = (id, m) => {
    if (down.get(id) === m) return;
    lift(id);
    if (!m) return;
    down.set(id, m);
    at(m)?.classList.add("down");
    navigator.vibrate?.(8);
    onKey(m);
  };
  const lift = (id) => {
    const m = down.get(id);
    down.delete(id);
    if (m && ![...down.values()].includes(m)) at(m)?.classList.remove("down");
  };
  el.onpointerdown = (e) => {
    e.preventDefault();
    if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
    press(e.pointerId, hit(e));
  };
  el.onpointermove = (e) => {
    if (down.has(e.pointerId)) press(e.pointerId, hit(e));
  };
  el.onpointerup = el.onpointercancel = el.onpointerleave = (e) => lift(e.pointerId);
  el.onclick = (e) => {
    if (e.detail === 0) {
      const m = +e.target.closest("[data-m]")?.dataset.m;
      if (m) onKey(m);
    }
  };
  return {
    hint(m) {
      el.querySelectorAll(".hint").forEach((k) => k.classList.remove("hint"));
      if (m) at(m)?.classList.add("hint");
    },
    flash(m, ms = 200) {
      const k = at(m);
      if (!k) return;
      k.classList.add("down");
      setTimeout(() => k.classList.remove("down"), ms);
    },
    no(m) {
      const k = at(m);
      if (!k) return;
      k.classList.remove("no");
      void k.offsetWidth;
      k.classList.add("no");
    },
  };
}
