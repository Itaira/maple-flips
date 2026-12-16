// #/about: how to read the numbers, data credit, cookies and storage, disclaimers (copy from docs/architecture.md).
// Also the footer, and the glove-cursor preference (on by default, opt-out).
import { SIGNAL_HELP, capitalize, prefs } from "../core";
import type { Signal } from "../core";
import { mm } from "../config";
import { el } from "../dom";
import { gsap } from "../motion";
import { calm } from "../dom";
import { installGlove, leaf } from "../pixel";

export const COPY = {
  read1: "Profit includes the 3% Free Market fee. Estimated profit per day assumes you win 20% of daily sales at today's cheapest price, so use it to compare items, not to predict earnings.",
  read2: "Flip chance is the share of recent sales above break-even on the cheapest listing, times turnover (units sold per day against units sold plus units for sale). Use it to rank items: it hasn't been checked against real flips.",
  caveat: "Estimates from market captures. Data can be late, incomplete or wrong.",
  nexon: "Maple Flips is an unofficial fan tool, not affiliated with or endorsed by Nexon. MapleStory, item names, item art and the Kerning City artwork are trademarks and copyright of NEXON. Item icons via maplestory.io.",
  ingame: "Maple Flips is about trading for mesos in the game. It doesn't buy, sell or broker items or mesos for real money.",
};
const credit = () => el("a", { href: mm(), target: "_blank", rel: "noopener" }, "Prices from maplestory.market");

// ---------- Glove cursor preference ----------
const gloveButtons = new Set<HTMLButtonElement>();
export function applyGlove() {
  const on = prefs.get("glove", true);
  document.documentElement.classList.toggle("glove", on);
  gloveButtons.forEach(b => { b.setAttribute("aria-pressed", String(on)); });
}
export function gloveToggle() {
  const b = el("button", { class: "toggle", type: "button", "aria-pressed": String(prefs.get("glove", true)) }, el("span", { class: "toggle-box", "aria-hidden": "true" }), "Pixel glove cursor");
  b.addEventListener("click", () => { prefs.set("glove", !prefs.get("glove", true)); applyGlove(); });
  gloveButtons.add(b);
  return b;
}
export function initGlove() { installGlove(); applyGlove(); }

// ---------- About sheet ----------
export function aboutSheet(requestClose: () => void) {
  const privacy = el("p", {}, "This site uses one cookie, ", el("code", {}, "maple_auth"), ", only to keep you signed in (HttpOnly; ends when you close the browser unless you chose to stay signed in for 30 days). Your browser also stores cached flip-chance results, the next scan time, your last category and your favourites. These never leave your browser. Vercel, which hosts the site, keeps standard request logs. There are no analytics or trackers.");
  const panel = el("div", { class: "sheet" },
    el("button", { class: "wb-close", type: "button", "aria-label": "Close", onclick: requestClose }, "×"),
    el("div", { class: "sheet-head" }, leaf(28), el("h2", { id: "about-title" }, "About & privacy")),
    el("section", { "aria-labelledby": "ab-read" }, el("h3", { id: "ab-read" }, "How to read it"), el("p", {}, COPY.read1), el("p", {}, COPY.read2)),
    el("section", { "aria-labelledby": "ab-sig" }, el("h3", { id: "ab-sig" }, "Signals"),
      el("dl", { class: "sig-list" }, (Object.keys(SIGNAL_HELP) as Signal[]).map(s => el("div", {}, el("dt", {}, capitalize(s)), el("dd", {}, SIGNAL_HELP[s]))))),
    el("section", { "aria-labelledby": "ab-data" }, el("h3", { id: "ab-data" }, "Data"), el("p", {}, credit(), ". ", COPY.caveat), el("p", {}, COPY.ingame), el("p", {}, COPY.nexon)),
    el("section", { "aria-labelledby": "ab-priv" }, el("h3", { id: "ab-priv" }, "Cookies and storage"), privacy),
    el("section", { "aria-labelledby": "ab-pref" }, el("h3", { id: "ab-pref" }, "Preferences"), gloveToggle()));
  const scrim = el("div", { class: "wb-scrim", onclick: requestClose });
  const dialog = el("dialog", { class: "about", id: "about", "aria-labelledby": "about-title" }, scrim, panel);
  dialog.addEventListener("cancel", e => { e.preventDefault(); requestClose(); });
  let back: HTMLElement | null = null;
  return {
    dialog,
    open() {
      if (dialog.open) return;
      back = document.activeElement as HTMLElement;
      dialog.showModal(); dialog.scrollTop = 0;
      (panel.querySelector(".wb-close") as HTMLElement).focus({ preventScroll: true });
      if (calm()) gsap.fromTo([panel, scrim], { opacity: 0 }, { opacity: 1, duration: 0.2, clearProps: "opacity" });
      else { gsap.fromTo(panel, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "power2.out", clearProps: "all" }); gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.25 }); }
    },
    close() {
      if (!dialog.open) return;
      gsap.to([panel, scrim], { opacity: 0, y: calm() ? 0 : 16, duration: 0.18, onComplete: () => { dialog.close(); gsap.set([panel, scrim], { clearProps: "all" }); back?.focus({ preventScroll: true }); } });
    },
  };
}

export function footer() {
  return el("footer", { class: "foot" }, el("div", { class: "shell foot-in" },
    el("div", { class: "foot-brand" }, leaf(20), el("span", { class: "brand-name" }, "Maple Flips")),
    el("div", { class: "foot-text" },
      el("p", { class: "foot-credit" }, credit(), " · ", COPY.caveat),
      el("p", {}, COPY.read1),
      el("p", {}, COPY.ingame),
      el("p", {}, COPY.nexon)),
    el("div", { class: "foot-links" }, el("a", { href: "#/about" }, "About & privacy"), gloveToggle())));
}
