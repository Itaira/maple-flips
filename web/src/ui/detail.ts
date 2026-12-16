// Item details: the centered "workbench" modal (#/item/<id>). The item's plate flies in from wherever it was clicked
// (GSAP Flip, 420 ms back.out(1.4)) and flies back on close. Reduced motion: a crossfade.
import { LimitError, PLACES_NOTE, days, fetchItem, flipChance, hourLabel, mesos, move, number, percent, place, route, summarizeItem } from "../core";
import type { Flip, ItemStats } from "../core";
import { mmItem } from "../config";
import { calm, el } from "../dom";
import { Flip as GFlip, MORPH, gsap } from "../motion";
import { still } from "../pixel";
import { findFlip, findName, listingsFor, state } from "../state";
import { chips, plate, star, trend } from "./bits";
import { sellSide } from "./hero";
import type { Plate } from "./bits";
import { dailyPrice, dailyUnits, hourBars, hourlyChart, placeBars } from "./charts";

const cache = new Map<number, ItemStats>();

export function workbench(requestClose: () => void) {
  const scrim = el("div", { class: "wb-scrim", onclick: requestClose });
  const panel = el("div", { class: "wb" });
  const dialog = el("dialog", { class: "workbench", id: "workbench", "aria-labelledby": "wb-name" }, scrim, panel);
  dialog.addEventListener("cancel", e => { e.preventDefault(); requestClose(); });

  let current: { id: number; plate: Plate; source: HTMLElement | null; ro?: ResizeObserver } | null = null;
  let returnFocus: HTMLElement | null = null;
  let busy: gsap.core.Animation | null = null;

  const inView = (n: HTMLElement | null) => {
    if (!n || !n.isConnected) return false;
    const b = n.getBoundingClientRect();
    return b.width > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth;
  };

  function build(id: number) {
    const r = findFlip(id);
    const name = r?.name ?? findName(id) ?? `Item ${id}`;
    const c = state.chances[id];
    const p = plate(id, "detail", { animated: true, flip: "wb-plate" });
    const listings = listingsFor(id);

    // Not anywhere in today's data: say so, link out, and spend no API requests.
    if (!r && !listings.length && !findName(id)) {
      panel.replaceChildren(
        el("button", { class: "wb-close", type: "button", "aria-label": "Close", onclick: requestClose }, "×"),
        el("div", { class: "wb-grid wb-missing" },
          el("div", { class: "wb-bench" }, el("div", { class: "wb-plate-slot" }, p.el)),
          el("div", { class: "wb-info", "data-fade": "" },
            el("p", { class: "eyebrow" }, el("b", {}, `Item ${id}`)),
            el("div", { class: "wb-title" }, el("h2", { id: "wb-name" }, "Not in today's market data")),
            el("p", { class: "wb-note" }, "Maple Flips doesn't have prices for this item right now. It may not have sold recently, or the link may be for an item that isn't traded."),
            el("div", { class: "actions" },
              el("a", { class: "btn primary", href: mmItem(id), target: "_blank", rel: "noopener" }, "Check it on maplestory.market ↗"),
              el("button", { class: "btn ghost", type: "button", onclick: requestClose }, "Back")))));
      return { p, load: () => {}, ro: new ResizeObserver(() => {}), observe: () => {} };
    }

    // Route: scanned chance first, then the cheapest live listing.
    const rt = route(c);
    let routeLine: (Node | string)[];
    // Either a route or the waiting line, never both.
    if (rt.state === "ready") {
      routeLine = ["Buy at ", el("b", { class: "num" }, mesos(rt.buy)), rt.buyAt ? [" on ", el("b", {}, rt.buyAt)] : "", ...sellSide(c!)] as (Node | string)[];
    } else if (listings[0]) {
      const d = listings[0];
      routeLine = ["Cheapest listing ", el("b", { class: "num" }, mesos(d.unit_price)), d.units > 1 ? ` ×${d.units}` : "", " on ", el("b", {}, place(d) || "the market"), "."];
    } else routeLine = [rt.text];
    const waitingOnly = rt.state !== "ready" && !listings[0];

    const fact = (label: string, value: Node | string, title?: string) => el("div", { class: "fact", title }, el("dt", {}, label), el("dd", { class: "num" }, value));
    const chance = r ? flipChance(r, c) : null;
    const facts = r ? el("dl", { class: "facts" },
      fact("Buy at", mesos(r.buy)), fact("List at", mesos(r.list_price)),
      fact("Profit each", "+" + mesos(r.profit)), fact("Return", percent(r.roi)),
      fact("Sold/day", number(r.day_units)), fact("Stock", days(r.days_of_supply), "Days of stock at the current sales rate"),
      fact("For sale", number(r.listed_units)), fact("Trend", trend(move(r))),
      chance !== null && c ? [
        fact("Flip chance", Math.round(chance * 100) + "%"), fact("Above break-even", Math.round((c.above_break_even ?? 0) * 100) + "%"),
        fact("Turnover", Math.round((r.turnover ?? 0) * 100) + "%"), fact("Usual sale", mesos(c.usual))] : null)
      : el("p", { class: "caption" }, "This item isn't in today's flip list, so only its live listings and hourly prices are shown.");

    const stats = el("div", { class: "wb-stats", "aria-live": "polite" }, el("p", { class: "caption loading" }, el("span", { class: "dots", "aria-hidden": "true" }), "Loading hourly prices and best places to sell…"));
    const dailyBox = el("div", { class: "wb-daily" });
    const sampleSlot = el("span", { class: "sample-slot" });
    const bestSlot = el("div", { class: "best-slot", "aria-live": "polite" });
    const routeExtra = el("p", { class: "route-extra" });
    const routeLineEl = el("p", { class: "route-line" }, routeLine);

    const info = el("div", { class: "wb-info", "data-fade": "" },
      el("div", { class: "wb-title" }, el("h2", { id: "wb-name" }, name), star(id, name)),
      sampleSlot,
      r ? chips(r.signals) : null,
      facts,
      bestSlot,
      el("a", { class: "btn ghost wb-link", href: mmItem(id), target: "_blank", rel: "noopener" }, "Check live listings on maplestory.market ↗"));
    const bench = el("div", { class: "wb-bench" },
      el("div", { class: "wb-plate-slot" }, p.el),
      el("div", { class: "route-card wb-route", "data-fade": "" },
        el("p", { class: "route-head" }, el("span", { class: "route-pin", "aria-hidden": "true" }), "Route"),
        routeLineEl, routeExtra));
    const more = el("div", { class: "wb-more", "data-fade": "" },
      stats,
      r ? el("div", { class: "wb-block" }, el("h3", { class: "wb-h" }, "Last week, day by day"), dailyBox) : null,
      listings.length ? el("div", { class: "wb-block" }, el("h3", { class: "wb-h" }, "Live deals"),
        el("ul", { class: "wb-deals", role: "list" }, listings.map(d => el("li", {}, el("span", {}, place(d) || "–"), el("b", { class: "num" }, mesos(d.unit_price) + (d.units > 1 ? ` ×${d.units}` : "")))))) : null);

    panel.replaceChildren(
      el("button", { class: "wb-close", type: "button", "aria-label": "Close", onclick: requestClose }, "×"),
      el("div", { class: "wb-grid" }, bench, info), more);

    // Charts are drawn at the real width, and redrawn when it changes.
    let data: ItemStats | null = null, range = 168;
    const drawDaily = () => {
      if (!r) return;
      const w = Math.floor(dailyBox.clientWidth);
      if (!w) return;
      const half = w > 620 ? Math.floor((w - 24) / 2) : w;
      dailyBox.replaceChildren(
        el("figure", {}, el("figcaption", { class: "chart-title" }, "Median sale price by day"), dailyPrice(r.daily, half)),
        el("figure", {}, el("figcaption", { class: "chart-title" }, "Units sold by day"), dailyUnits(r.daily, half)));
    };
    const drawStats = () => {
      if (!data) return;
      const w = Math.floor(stats.clientWidth) || 600;
      const s = summarizeItem(data);
      const box = (label: string, value: string | undefined) => value ? el("div", { class: "best-tile" }, el("span", {}, label), el("b", {}, value)) : null;
      const rangeBtns = ([[24, "24h"], [168, "7d"]] as const).map(([h, label]) => el("button", {
        class: "seg", type: "button", "aria-pressed": String(h === range),
        onclick: () => { range = h; drawStats(); (stats.querySelector(`[data-range="${h}"]`) as HTMLElement | null)?.focus(); }, "data-range": h,
      }, label));
      bestSlot.replaceChildren(el("h3", { class: "wb-h" }, "Best place and time"),
        el("div", { class: "best" }, box("Best room", s.bestRoom?.place), box("Best channel", s.bestChannel?.place),
          box("Best hour", s.bestHours.length ? hourLabel(s.bestHours[0].hour) : undefined)));
      if (waitingOnly && (s.bestRoom || s.bestChannel)) {
        routeLineEl.textContent = `Sold most in ${[s.bestRoom?.place, s.bestChannel?.place].filter(Boolean).join(" on ")}${s.bestHours.length ? `, around ${hourLabel(s.bestHours[0].hour)}` : ""}.`;
      }
      stats.replaceChildren(
        el("div", { class: "wb-block" },
          el("div", { class: "chart-head" }, el("h3", { class: "wb-h" }, "Hourly price"), el("div", { class: "segs", role: "group", "aria-label": "Range" }, rangeBtns)),
          hourlyChart(data.hourly, range, w)),
        el("div", { class: "wb-block" },
          el("h3", { class: "wb-h" }, "Units sold by hour of day, your time"),
          s.soldUnits ? [hourBars(s.byHour, new Set(s.bestHours.map(h => h.hour)), w),
            el("p", { class: "caption" }, "▲ Best hours: " + s.bestHours.map(h => hourLabel(h.hour)).join(", "))] : el("p", { class: "caption" }, "No sales seen in the last 7 days.")),
        el("div", { class: "wb-block" },
          el("h3", { class: "wb-h" }, "Rooms and channels"),
          el("div", { class: "place-grid" }, placeBars("Sold in FM room", data.rooms), placeBars("Sold on channel", data.channels)),
          el("p", { class: "caption" }, PLACES_NOTE(data.sold_listings))));
    };
    const load = async () => {
      try {
        data = cache.get(id) ?? await fetchItem(id);
        cache.set(id, data);
        if (current?.id !== id) return;
        sampleSlot.replaceChildren(data.sample ? el("span", { class: "sample-tag", title: "Dev fixture: this item uses a shared sample of hourly data" }, "sample data") : "");
        drawStats();
      } catch (e) {
        if (current?.id !== id) return;
        const limit = e instanceof LimitError;
        stats.replaceChildren(el("div", { class: "notice-box" },
          el("p", {}, limit ? (e as Error).message : "Couldn't load hourly prices and best places."),
          el("button", { class: "btn small", type: "button", onclick: () => { stats.replaceChildren(el("p", { class: "caption loading" }, "Loading hourly prices and best places to sell…")); load(); } }, "Try again")));
      }
    };
    const ro = new ResizeObserver(() => { drawDaily(); drawStats(); });
    return { p, load, ro, observe: () => { ro.observe(more); drawDaily(); } };
  }

  function open(id: number, source: HTMLElement | null) {
    busy?.progress(1); busy = null;
    if (current) teardown();
    returnFocus = (document.activeElement as HTMLElement) ?? null;
    const b = build(id);
    const src = source && inView(source) ? source : null;
    current = { id, plate: b.p, source: src, ro: b.ro };
    const morph = !calm() && src;
    let flipState: ReturnType<typeof GFlip.getState> | null = null;
    if (morph) { src!.dataset.flipId = "wb-plate"; flipState = GFlip.getState(src!); }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    b.observe();
    b.load();
    (panel.querySelector(".wb-close") as HTMLElement).focus({ preventScroll: true });
    const fades = [...panel.querySelectorAll<HTMLElement>("[data-fade]")];
    if (morph && flipState) {
      src!.style.visibility = "hidden";
      const tl = gsap.timeline({ onComplete: () => { src!.style.visibility = ""; busy = null; } });
      tl.add(GFlip.from(flipState, { targets: b.p.el, ...MORPH, scale: true }), 0)
        .fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power2.out" }, 0)
        .fromTo(panel, { "--wb-bg": 0 }, { "--wb-bg": 1, duration: 0.25 }, 0)
        .fromTo(fades, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", stagger: 0.05, clearProps: "transform,opacity" }, 0.12);
      busy = tl;
    } else {
      busy = gsap.fromTo([scrim, panel], { opacity: 0 }, { opacity: 1, duration: 0.2, clearProps: "opacity", onComplete: () => { busy = null; } });
    }
  }

  function teardown() {
    if (!current) return;
    current.ro?.disconnect();
    still(current.plate.halo);
    if (current.source) { current.source.style.visibility = ""; delete current.source.dataset.flipId; }
    current = null;
  }

  function close() {
    if (!dialog.open || !current) return;
    busy?.progress(1);
    const cur = current;
    const src = cur.source && inView(cur.source) ? cur.source : null;
    const done = () => {
      dialog.close();
      gsap.set([scrim, panel, cur.plate.el], { clearProps: "all" });
      teardown();
      panel.replaceChildren();
      busy = null;
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    };
    const plateBox = cur.plate.el.getBoundingClientRect();
    const plateVisible = plateBox.bottom > 0 && plateBox.top < innerHeight;
    if (!calm() && src && plateVisible) {
      const fades = [...panel.querySelectorAll<HTMLElement>("[data-fade], .wb-close")];
      const tl = gsap.timeline({ onComplete: () => { src.style.visibility = ""; done(); } });
      src.style.visibility = "hidden";
      tl.to(fades, { opacity: 0, duration: 0.16, ease: "power1.in" }, 0)
        .to(panel, { "--wb-bg": 0, duration: 0.22 }, 0.05)
        .to(scrim, { opacity: 0, duration: 0.3, ease: "power2.in" }, 0.05)
        .add(GFlip.fit(cur.plate.el, src, { scale: true, duration: 0.36, ease: "back.in(1.1)" }) as gsap.core.Tween, 0);
      busy = tl;
    } else {
      busy = gsap.to([scrim, panel], { opacity: 0, duration: 0.18, onComplete: done });
    }
  }

  return { dialog, open, close, isOpen: () => dialog.open, currentId: () => current?.id ?? null };
}

export type Workbench = ReturnType<typeof workbench>;
export type { Flip };
