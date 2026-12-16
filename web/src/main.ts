// Maple Flips, direction C "Pixel Atelier": a collector's workbench at dusk in Henesys.
import "./styles.css";
import { LimitError, ROUGH_NOTE, ago, categoryData, fetchLive, fetchMarket, isRough } from "./core";
import type { LiveFeed, Market } from "./core";
import { $, calm, el } from "./dom";
import { ScrollTrigger, gsap, installSquish } from "./motion";
import { frameSlice, stepFrame } from "./pixel";
import { emit, on, staleHours, staleNote, state } from "./state";
import { COPY, aboutSheet, footer, initGlove } from "./ui/about";
import { workbench } from "./ui/detail";
import { bestFlips } from "./ui/flips";
import { header } from "./ui/header";
import { holds } from "./ui/holds";
import { hero } from "./ui/hero";
import { deals, rising, shelf, startScan, steals, watch } from "./ui/sections";
import { notFound } from "./ui/views";

// Stepped pixel frames for plates and buttons, generated once from the palette.
const root = document.documentElement.style;
root.setProperty("--frame-plate", stepFrame("#201829", "#3a2d47", "#2b2136"));
root.setProperty("--frame-plate-hover", stepFrame("#2b2136", "#5a4670", "#36293f"));
root.setProperty("--frame-raised", stepFrame("#2b2136", "#4a3a5a", "#36293f"));
root.setProperty("--frame-maple", stepFrame("#ff7a45", "#ffb08a", "#ff9a6e", "small"));
root.setProperty("--frame-ghost", stepFrame("#201829", "#5a4670", null, "small"));
root.setProperty("--frame-ghost-hover", stepFrame("#2b2136", "#8a74a0", null, "small"));
root.setProperty("--frame-gold", stepFrame("#2b2136", "#ffc94d", "#36293f"));
root.setProperty("--slice-big", String(frameSlice("big")));
root.setProperty("--slice-small", String(frameSlice("small")));
initGlove();
installSquish();
// Preview captures only: ?slowmo slows every GSAP animation 5× so frames of the plate morph can be recorded.
if (/[?&]slowmo\b/.test(location.search)) gsap.globalTimeline.timeScale(0.2);

// ---------- Routing (hash routes; Back, forward and deep links work) ----------
// Views fill <main>: the dashboard, a section page or the 404. #/item/<id> and #/about open over whichever view is showing.
let pendingSource: HTMLElement | null = null;
function openItem(id: number, source?: HTMLElement | null) {
  pendingSource = source ?? null;
  const target = `#/item/${id}`;
  if (location.hash !== target) history.pushState({ app: true }, "", target);
  route();
}
function requestClose() {
  if (history.state?.app) history.back();
  else { history.replaceState(null, "", baseHash); route(); }
}
const wb = workbench(requestClose);
const about = aboutSheet(requestClose);
const lost = notFound();

type PageKey = "flips" | "steals" | "rising" | "deals" | "watch" | "favourites" | "holds";
const BUILDERS: Record<PageKey, () => HTMLElement> = {
  flips: () => bestFlips(openItem, true), steals: () => steals(openItem, true), rising: () => rising(openItem, true),
  deals: () => deals(openItem, true), watch: () => watch(openItem, true), favourites: () => shelf(openItem, true),
  holds: () => holds(),
};
const pages = new Map<string, HTMLElement>();
let current = "", baseHash = "#/", dashScroll = 0;

function show(key: string, hash: string) {
  if (key === current) return;
  const leaving = current;
  if (leaving === "dashboard") dashScroll = scrollY;
  let view: HTMLElement;
  if (key === "dashboard") view = dash;
  else if (key === "404") { lost.show(hash); view = lost.view; }
  else { if (!pages.has(key)) pages.set(key, el("div", { class: "page" }, BUILDERS[key as PageKey]())); view = pages.get(key)!; }
  panel.replaceChildren(view);
  current = key;
  document.title = key === "dashboard" ? "Maple Flips" : key === "404" ? "Not found · Maple Flips" : `${view.querySelector("h1")?.textContent ?? ""} · Maple Flips`;
  scrollTo({ top: key === "dashboard" ? dashScroll : 0, behavior: "instant" as ScrollBehavior });
  ScrollTrigger.refresh();
  if (leaving) {
    gsap.fromTo(view, { opacity: 0, y: calm() ? 0 : 10 }, { opacity: 1, y: 0, duration: calm() ? 0.15 : 0.28, ease: "power2.out", clearProps: "all" });
    if (key !== "dashboard") view.querySelector<HTMLElement>("h1")?.setAttribute("tabindex", "-1");
    (key === "dashboard" ? $("main") : view.querySelector<HTMLElement>("h1"))?.focus({ preventScroll: true });
  }
}

function route() {
  const h = location.hash && location.hash !== "#" ? location.hash : "#/";
  const item = h.match(/^#\/item\/(\d+)$/);
  if (item) {
    about.close();
    if (!current) show("dashboard", "#/");
    if (!state.market) return; // opened once the market arrives
    const id = Number(item[1]);
    if (wb.currentId() !== id) wb.open(id, pendingSource);
    pendingSource = null;
    return;
  }
  if (wb.isOpen()) wb.close();
  if (h === "#/about") { if (!current) show("dashboard", "#/"); about.open(); return; }
  about.close();
  const key = h === "#/" ? "dashboard" : (h.slice(2) in BUILDERS ? h.slice(2) : "404");
  baseHash = key === "404" ? "#/" : h;
  show(key, h);
}
addEventListener("hashchange", route);
document.addEventListener("click", e => {
  const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target) return;
  const href = a.getAttribute("href")!;
  if (href === "#main") return;
  e.preventDefault();
  if (location.hash !== href) history.pushState({ app: true }, "", href);
  route();
});

// ---------- Notices: one reserved strip, so warnings never shift the layout ----------
const notices = el("div", { class: "notices shell", id: "notices", "aria-live": "polite" });
function renderNotices() {
  const notes: { text: string; kind: string }[] = [];
  if (state.error) notes.push({ text: state.error, kind: state.limited ? "limit" : "error" });
  for (const w of state.market?.warnings ?? []) notes.push({ text: w, kind: "warn" });
  const stale = staleHours();
  if (stale !== null) notes.push({ text: staleNote(stale), kind: "stale" });
  if (isRough(state.category)) notes.push({ text: ROUGH_NOTE, kind: "rough" });
  notices.replaceChildren(...(notes.length ? notes.map(n => el("p", { class: `notice ${n.kind}` }, el("span", { class: "notice-mark", "aria-hidden": "true" }, "!"), n.text))
    : [el("p", { class: "notice calm" }, state.market?.fetched_at ? el("span", { class: "status-m" }, `Updated ${ago(state.market.fetched_at)}`) : "", el("span", {}, COPY.caveat))]));
}
on("market", renderNotices); on("category", renderNotices);

// ---------- Page ----------
const dash = el("div", { class: "dashboard" },
  hero(openItem), shelf(openItem), steals(openItem), bestFlips(openItem),
  el("div", { class: "shell duo" }, rising(openItem), deals(openItem)),
  watch(openItem));
const panel = el("div", { id: "panel", role: "tabpanel", "aria-labelledby": `tab-${state.category}` });
on("category", () => panel.setAttribute("aria-labelledby", `tab-${state.category}`));
renderNotices();
$("app").replaceWith(
  el("a", { class: "skip", href: "#main", onclick: (e: Event) => { e.preventDefault(); e.stopPropagation(); $("main").focus(); } }, "Skip to main content"),
  header(openItem), notices,
  el("main", { id: "main", tabindex: -1 }, panel),
  footer(), wb.dialog, about.dialog);

// ---------- Data: one /api/market per load (CDN-cached); "Try again" only after a failed load ----------
async function load() {
  state.error = null; state.limited = false;
  if (state.market) return;
  emit("market");
  try {
    const [m, live] = await Promise.all([fetchMarket(), fetchLive()]);
    if (live) useLive(m, live);
    state.market = m;
    state.data = categoryData(m, state.category);
    emit("market");
    startScan();
    route();
  } catch (e) {
    state.error = (e as Error).message || "Couldn't load the data.";
    state.limited = e instanceof LimitError;
    emit("market");
  }
}
/** Swap in the hourly feed's steals and deals; the market's own (up to 3 h older) stay as the fallback. */
function useLive(m: Market, live: LiveFeed) {
  for (const [key, feed] of Object.entries(live.categories)) {
    const c = m.categories[key as keyof Market["categories"]];
    if (c && feed) { c.steals = feed.steals; c.deals = feed.deals; }
  }
  state.liveAt = live.fetched_at;
}
on("retry", load);
route();
load();
