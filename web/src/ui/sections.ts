// Dashboard sections other than the hero and Best flips: favourites shelf, Fresh steals route cards,
// Rising by flip chance, Live deals and Worth watching.
import { ago, favourites, mesos, number, percent, place, risingByChance, splitSteals } from "../core";
import type { Chance, Deal, Flip, Steal } from "../core";
import { mmItem } from "../config";
import { el } from "../dom";
import { enter } from "../motion";
import { findFlip, on, scanner, state } from "../state";
import { plate, sprite, star, trend } from "./bits";

type Open = (id: number, from?: HTMLElement | null) => void;

/**
 * Section heading. On the dashboard: an h2 plus a "See all" link to the section's own page.
 * On a section page (full): a back link and an h1.
 */
export function head(id: string, title: string, sub: Node | string | null, full: boolean, route: string, ...extra: Node[]) {
  const see = full ? null : el("a", { class: "see-all", href: route, "data-see": "" }, "See all", el("span", { "aria-hidden": "true" }, " →"), el("span", { class: "sr" }, ` ${title}`));
  return el("div", { class: "sec-head" },
    el("div", { class: "sec-titles" },
      full ? el("a", { class: "back-link", href: "#/" }, el("span", { "aria-hidden": "true" }, "←"), "Dashboard") : null,
      el(full ? "h1" : "h2", { id, class: full ? "page-title" : "" }, title),
      sub ? el("p", { class: "sec-sub" }, sub) : null),
    ...extra, see);
}
/** Count shown on the "See all" link once the data is known. */
export function setSee(section: HTMLElement, n: number) {
  const a = section.querySelector<HTMLAnchorElement>("[data-see]");
  if (!a) return;
  a.hidden = !n;
  a.firstChild!.textContent = `See all ${n}`;
}
/** "loading" until the market arrives, "error" if it failed, else null. */
export const pending = () => (state.market ? null : state.error ? "error" : "loading");
export const skeletons = (n: number, cls: string) => Array.from({ length: n }, () => el("li", { class: `skel ${cls}`, "aria-hidden": "true" }, el("span", { class: "skel-plate" }), el("span", { class: "skel-line" }), el("span", { class: "skel-line short" })));
const ERROR_NOTE = "Prices didn't load, so there's nothing to show here yet.";

/** Open the workbench (it copes with items that only appear as listings). */
function opener(openItem: Open, id: number, from: () => HTMLElement | null) {
  return () => openItem(id, from());
}

// ---------- Favourites shelf ----------
export function shelf(openItem: Open, full = false) {
  const sfx = full ? "-page" : "";
  const row = el("ul", { class: full ? "shelf-row shelf-grid" : "shelf-row", role: "list" });
  const section = el("section", { class: "shelf shell", id: "favourites" + sfx, "aria-labelledby": "fav-title" + sfx, tabindex: -1 },
    head("fav-title" + sfx, "Favourites", full ? "Starred items with today's numbers. Favourites stay in this browser." : null, full, "#/favourites"), row);
  const render = () => {
    const ids = favourites.all();
    setSee(section, ids.length);
    if (ids.length && pending() === "loading") { row.replaceChildren(...skeletons(Math.min(ids.length, 4), "skel-shelf")); return; }
    if (ids.length && pending() === "error") { row.replaceChildren(el("li", { class: "empty" }, `${ids.length} starred. ${ERROR_NOTE}`)); return; }
    const items = ids.map(id => findFlip(id) ?? { item_id: id, missing: true as const });
    if (!items.length) {
      row.replaceChildren(el("li", { class: "shelf-empty" }, el("span", { class: "shelf-empty-star", "aria-hidden": "true" }, "☆"), "Star ★ an item to keep it here. Favourites stay in this browser."));
      return;
    }
    row.replaceChildren(...items.map(x => {
      if ("missing" in x) {
        return el("li", { class: "shelf-item gone" }, plate(x.item_id, "mini").el,
          el("div", { class: "shelf-text" }, el("span", { class: "shelf-name" }, "Not in today's market data"), el("a", { class: "shelf-meta", href: mmItem(x.item_id), target: "_blank", rel: "noopener" }, `Item ${x.item_id} on maplestory.market ↗`)),
          star(x.item_id, `item ${x.item_id}`, "small"));
      }
      const r = x as Flip;
      const p = plate(r.item_id, "mini", { flip: `shelf-${r.item_id}` });
      return el("li", { class: "shelf-item" },
        el("button", { class: "shelf-open", type: "button", onclick: () => openItem(r.item_id, p.el), "aria-label": `See the numbers for ${r.name}` }),
        p.el,
        el("div", { class: "shelf-text" },
          el("span", { class: "shelf-name" }, r.name),
          el("span", { class: "shelf-meta num" }, `${mesos(r.buy)} → ${mesos(r.list_price)}`),
          el("span", { class: "shelf-meta num" }, el("b", {}, "+" + mesos(r.profit)), " each · ", trend(r.change ?? r.trend_24h))),
        star(r.item_id, r.name, "small"));
    }));
  };
  on("favourites", render); on("market", render); on("category", render);
  render();
  return section;
}

// ---------- Fresh steals: route cards ----------
function stealCard(d: Steal, openItem: Open, level: "h2" | "h3" = "h3") {
  const p = plate(d.item_id, "mini", { flip: `steal-${d.item_id}-${d.listed_at}` });
  const open = opener(openItem, d.item_id, () => p.el);
  const route = [d.channel ? `Ch ${d.channel}` : null, d.room].filter(Boolean).join(", ");
  return el("li", { class: "steal" },
    el("article", { class: "steal-card", "aria-label": d.name },
      el("div", { class: "steal-top" }, p.el,
        el("div", {},
          el(level, { class: "steal-name" }, d.name, d.units > 1 ? el("span", { class: "units" }, ` ×${d.units}`) : null),
          el("p", { class: "steal-ago" }, d.listed_at ? "Listed " + ago(d.listed_at) : ""))),
      el("p", { class: "steal-buy num" }, el("span", { class: "lbl" }, "Buy at"), el("span", { class: "big" }, mesos(d.unit_price))),
      el("dl", { class: "steal-facts" },
        el("div", {}, el("dt", {}, "Usual"), el("dd", { class: "num" }, mesos(d.usual))),
        el("div", {}, el("dt", {}, "vs usual"), el("dd", { class: "num up" }, percent(d.vs_usual))),
        el("div", {}, el("dt", {}, "vs avg"), el("dd", { class: "num" }, percent(d.vs_avg))),
        el("div", {}, el("dt", {}, "Flip each"), el("dd", { class: "num gain" }, "+" + mesos(d.profit_each))),
        d.units > 1 ? el("div", {}, el("dt", {}, `Flip ×${d.units}`), el("dd", { class: "num gain" }, "+" + mesos(d.profit_each * d.units))) : null,
        el("div", {}, el("dt", {}, "Sold/day"), el("dd", { class: "num" }, number(d.day_units), el("small", {}, ` · ${number(d.day_sales)} sales`)))),
      el("div", { class: "route-strip" },
        el("span", { class: "route-pin", "aria-hidden": "true" }),
        el("span", {}, route ? `Head to ${route}` : "Check the listing", d.owner ? el("span", { class: "seller" }, ` · ${d.owner}`) : null)),
      el("div", { class: "steal-actions" },
        el("button", { class: "btn small", type: "button", onclick: open }, "See where to buy"),
        el("a", { class: "link small", href: mmItem(d.item_id), target: "_blank", rel: "noopener" }, "Live listings ↗"))));
}
const STEAL_RULE = "on items selling 10+ a day, furthest under their usual price. They may already be gone.";
export function steals(openItem: Open, full = false) {
  const sfx = full ? "-page" : "";
  const row = el("ul", { class: full ? "steal-row all" : "steal-row", role: "list" });
  const earlierHead = el("h2", { class: "steal-group", id: "steals-earlier" + sfx }, "Earlier, 1 to 6 hours ago");
  const earlierRow = el("ul", { class: "steal-row all", role: "list", "aria-labelledby": "steals-earlier" + sfx });
  const earlier = el("div", { class: "steal-earlier", hidden: true }, earlierHead, earlierRow);
  const fed = el("span", { class: "sec-fed" });
  const sub = el("span", {}, full ? `Listed in the last 6 hours ${STEAL_RULE}` : `Listed in the last hour ${STEAL_RULE}`, " ", fed);
  const section = el("section", { class: "steals shell", id: "steals" + sfx, "aria-labelledby": "steals-title" + sfx, tabindex: -1 },
    head("steals-title" + sfx, "Fresh steals", sub, full, "#/steals"),
    full ? el("h2", { class: "steal-group", id: "steals-fresh" + sfx }, "Last hour") : null,
    row, earlier);
  const render = (animate = false) => {
    const rows = state.data.steals;
    const split = splitSteals(rows);
    setSee(section, rows.length);
    fed.textContent = state.liveAt ? `Listings checked ${ago(state.liveAt)}.` : "";
    const wait = pending();
    if (wait === "loading") { row.replaceChildren(...skeletons(4, "skel-steal")); earlier.hidden = true; return; }
    if (!rows.length) {
      row.replaceChildren(el("li", { class: "empty" }, wait === "error" ? ERROR_NOTE : state.market?.fetched_at ? "No recent listing on a busy item is far under its usual price right now." : "Nothing to show yet."));
      earlier.hidden = true;
      return;
    }
    const nothingNew = () => el("li", { class: "empty" }, "Nothing new in the last hour.",
      split.earlier.length && !full ? el("a", { class: "link small", href: "#/steals" }, ` ${split.earlier.length} from the last 6 hours are in See all →`) : null);
    row.replaceChildren(...(split.fresh.length ? split.fresh.map(d => stealCard(d, openItem, "h3")) : [nothingNew()]));
    if (full) {
      earlier.hidden = !split.earlier.length;
      earlierRow.replaceChildren(...split.earlier.map(d => stealCard(d, openItem, "h3")));
    }
    if (animate) enter([...row.children]);
  };
  on("market", () => render(true)); on("category", () => render(true));
  // Listings age out of "last hour" while the page is open; recheck every 5 minutes (no requests).
  window.setInterval(() => { if (!document.hidden) render(); }, 5 * 60 * 1000);
  render();
  return section;
}

// ---------- Rising, by flip chance ----------
export function rising(openItem: Open, full = false) {
  const sfx = full ? "-page" : "";
  const progress = el("span", { "aria-live": "polite" });
  const list = el("ul", { class: "rise-list", role: "list" });
  const waiting = el("div", { class: "rise-waiting" });
  let open = false;
  const section = el("section", { class: full ? "rising shell" : "rising", id: "rising" + sfx, "aria-labelledby": "rising-title" + sfx, tabindex: -1 },
    head("rising-title" + sfx, "Rising, by flip chance", progress, full, "#/rising"), list, waiting);
  const routeText = (c: Chance) => {
    if (c.above_break_even === null) return `Too few sales to score (${c.sales})`;
    const buyAt = [c.buy_channel ? "Ch " + c.buy_channel : null, c.buy_room].filter(Boolean).join(", ");
    const sell = c.sell_channel && (c.profit ?? 0) > 0 ? ` · Sell on Ch ${c.sell_channel.channel} (${c.sell_channel.sales} sales)` : " · No channel reliably above break-even yet";
    return `Buy ${mesos(c.buy)}${buyAt ? " on " + buyAt : ""}${sell}`;
  };
  const row = (r: Flip, c?: Chance, chance?: number | null) => {
    const pct = chance === null || chance === undefined ? null : Math.round(chance * 100);
    const icon = sprite(r.item_id, "list");
    return el("li", { class: c ? "" : "is-waiting" },
      el("button", { class: "rise", type: "button", onclick: () => openItem(r.item_id, icon) },
        icon,
        el("span", { class: "rise-main" },
          el("span", { class: "rise-name" }, r.name),
          el("span", { class: `rise-route ${c ? (c.above_break_even === null ? "thin" : "ready") : "waiting"}` }, c ? routeText(c) : "Waiting to scan")),
        el("span", { class: "rise-side" },
          pct !== null ? [el("span", { class: "rise-chance num" }, pct + "%", el("span", { class: "sr" }, " flip chance")),
            el("span", { class: "meter", "aria-hidden": "true" }, el("i", { style: { transform: `scaleX(${Math.max(0.03, pct / 100)})` } }))] : null,
          el("span", { class: "rise-meta num" }, c && (c.profit ?? 0) > 0 ? `+${mesos(c.profit)} each · ` : "", trend(r.week_trend)))));
  };
  const render = () => {
    const rows = risingByChance(state.data.rising, state.chances);
    setSee(section, rows.length);
    const wait = pending();
    if (wait) {
      progress.textContent = "Up at least 10% this week.";
      list.replaceChildren(...(wait === "loading" ? skeletons(6, "skel-row") : [el("li", { class: "empty" }, ERROR_NOTE)]));
      waiting.replaceChildren();
      return;
    }
    const done = rows.filter(x => x.c);
    const todo = rows.filter(x => !x.c);
    progress.textContent = rows.length
      ? `Up at least 10% this week. ${done.length} of ${rows.length} scanned, one item every 30 minutes while this page is open.`
      : "Up at least 10% this week.";
    if (!rows.length) { list.replaceChildren(el("li", { class: "empty" }, "Nothing here is rising right now.")); waiting.replaceChildren(); return; }
    // Scanned rows first; everything still waiting folds into one quiet line.
    list.replaceChildren(...done.slice(0, full ? done.length : 10).map(({ r, c, chance }) => row(r, c, chance)));
    if (!todo.length) { waiting.replaceChildren(); return; }
    const toggle = el("button", { class: "rise-waiting-btn", type: "button", "aria-expanded": String(open), "aria-controls": "rising-waiting" + sfx,
      onclick: () => { open = !open; render(); } },
      el("span", { class: "rise-waiting-mark", "aria-hidden": "true" }, open ? "▾" : "▸"),
      `${todo.length} more waiting to scan, one every 30 minutes while this page is open`);
    waiting.replaceChildren(toggle, open ? el("ul", { class: "rise-list quiet", id: "rising-waiting" + sfx, role: "list" }, todo.map(({ r }) => row(r))) : "");
  };
  on("market", render); on("category", () => { open = false; render(); }); on("chances", render);
  render();
  return section;
}
/** Start the flip-chance scan: this category's rising first, then everything rising. */
export function startScan() {
  scanner.start(() => [...state.data.rising, ...(state.market?.categories.all?.rising ?? [])]);
}

// ---------- Live deals ----------
export function deals(openItem: Open, full = false) {
  const sfx = full ? "-page" : "";
  const list = el("ul", { class: full ? "deal-list deal-grid" : "deal-list", role: "list" });
  const more = el("div", { class: "more" });
  const section = el("section", { class: full ? "deals shell" : "deals", id: "deals" + sfx, "aria-labelledby": "deals-title" + sfx, tabindex: -1 },
    head("deals-title" + sfx, "Live deals", "Listings under their usual price. They may already be gone.", full, "#/deals"), list, more);
  const render = () => {
    const rows: Deal[] = state.data.deals;
    setSee(section, rows.length);
    const wait = pending();
    if (wait === "loading") { list.replaceChildren(...skeletons(6, "skel-row")); return; }
    if (!rows.length) { list.replaceChildren(el("li", { class: "empty" }, wait === "error" ? ERROR_NOTE : "No trustworthy deals in this category.")); more.replaceChildren(); return; }

    list.replaceChildren(...rows.slice(0, full ? rows.length : 8).map(d => {
      const row = findFlip(d.item_id);
      const falling = row?.signals.includes("falling");
      const icon = sprite(d.item_id, "list");
      return el("li", {}, el("button", { class: "deal", type: "button", onclick: opener(openItem, d.item_id, () => icon) },
        icon,
        el("span", { class: "deal-main" }, el("span", { class: "deal-name" }, d.name, d.units > 1 ? ` ×${d.units}` : ""), el("span", { class: "deal-place" }, place(d) || "–")),
        el("span", { class: "deal-side num" }, el("b", {}, mesos(d.unit_price)),
          el("span", { class: "deal-meta" }, falling ? el("span", { class: "down" }, "▼ Falling") : `usual ${mesos(d.usual)}`,
            d.listed_at ? ` · ${ago(d.listed_at)}` : ""))));
    }));
  };
  on("market", render); on("category", render);
  render();
  return section;
}

// ---------- Worth watching ----------
export function watch(openItem: Open, full = false) {
  const sfx = full ? "-page" : "";
  const list = el("ul", { class: "watch-row", role: "list" });
  const more = el("div", { class: "more" });
  const section = el("section", { class: "watch shell", id: "watch" + sfx, "aria-labelledby": "watch-title" + sfx, tabindex: -1 },
    head("watch-title" + sfx, "Worth watching", "Rising or short on stock, but no profit at today's prices.", full, "#/watch"), list, more);
  const render = () => {
    const rows = state.data.watch;
    setSee(section, rows.length);
    const wait = pending();
    if (wait === "loading") { list.replaceChildren(...skeletons(4, "skel-watch")); return; }
    if (!rows.length) { list.replaceChildren(el("li", { class: "empty" }, wait === "error" ? ERROR_NOTE : "Nothing stands out.")); more.replaceChildren(); return; }

    list.replaceChildren(...rows.slice(0, full ? rows.length : 8).map(r => {
      const p = plate(r.item_id, "mini", { flip: `watch-${r.item_id}` });
      return el("li", {}, el("button", { class: "watch-item", type: "button", onclick: () => openItem(r.item_id, p.el) },
        p.el,
        el("span", { class: "watch-text" },
          el("span", { class: "watch-name" }, r.name),
          el("span", { class: "watch-meta" }, r.signals.map(s => s[0].toUpperCase() + s.slice(1)).join(" · ") || "–"),
          el("span", { class: "watch-meta num" }, trend(r.change ?? r.trend_24h), ` · ${number(r.day_units)} sold/day`))));
    }));
  };
  on("market", render); on("category", render);
  render();
  return section;
}

