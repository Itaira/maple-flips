// Best flips: a grid of item cards by default (sprite plate, buy → list, profit/day, signals, ★), or a compact sortable table.
import { PAGE, SIGNAL_HELP, days, filterFlips, mesos, move, number, percent, prefs, sortFlips } from "../core";
import type { Flip, SortKey } from "../core";
import { el } from "../dom";
import { enter, flipReorder, tilt } from "../motion";
import { emit, on, state } from "../state";
import { head, pending, setSee, skeletons } from "./sections";
import { chips, plate, sparkline, sprite, star, trend } from "./bits";

type Open = (id: number, from?: HTMLElement | null) => void;

const SORTS: [SortKey, string][] = [
  ["daily_profit", "Est. profit/day"], ["profit", "Profit each"], ["roi", "Return"], ["day_units", "Sold/day"],
  ["buy", "Buy at"], ["list_price", "List at"], ["days_of_supply", "Stock"], ["move", "Trend"], ["name", "Name"],
];
const ASCENDING = new Set<SortKey>(["name", "days_of_supply", "buy"]);
const COLUMNS: { key: SortKey | null; label: string; cls?: string; title?: string }[] = [
  { key: "name", label: "Item", cls: "left" },
  { key: "buy", label: "Buy at" }, { key: "list_price", label: "List at" }, { key: "profit", label: "Profit each" },
  { key: "roi", label: "Return" }, { key: "day_units", label: "Sold/day" },
  { key: "days_of_supply", label: "Stock", title: "Days of stock at the current sales rate" },
  { key: "move", label: "Trend" }, { key: "daily_profit", label: "Est. profit/day", title: "Assumes you win 20% of daily sales at today's cheapest price" },
  { key: null, label: "★" },
];

export function bestFlips(openItem: Open, full = false) {
  const sub = el("p", { class: "sec-sub", id: "flips-sub" });
  const grid = el("ul", { class: "cards", role: "list", "aria-label": "Best flips" });
  const tableWrap = el("div", { class: "table-wrap", tabindex: 0, role: "region", "aria-label": "Best flips table" });
  const more = el("div", { class: "more" });
  const empty = el("p", { class: "empty", hidden: true });

  // Controls
  const viewBtns = (["cards", "list"] as const).map(v => el("button", {
    class: "seg", type: "button", "aria-pressed": String(state.view === v), "data-view": v,
    onclick: () => { if (state.view === v) return; state.view = v; prefs.set("view", v); viewBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === v))); render(false, true); emit("filters"); },
  }, el("span", { class: "seg-ico", "aria-hidden": "true" }, v === "cards" ? "▦" : "☰"), v === "cards" ? "Cards" : "List"));
  const sortSelect = el("select", { id: "sort", "aria-label": "Sort by" }, SORTS.map(([k, l]) => el("option", { value: k }, l)));
  const dirBtn = el("button", { class: "icon-btn", type: "button", id: "sort-dir" });
  const search = el("input", { type: "search", id: "flip-search", placeholder: "Filter this list", "aria-label": "Filter this list", autocomplete: "off" });
  const falling = el("button", { class: "toggle", type: "button", id: "hide-falling", "aria-pressed": String(state.hideFalling) }, el("span", { class: "toggle-box", "aria-hidden": "true" }), "Hide falling");

  const syncSort = () => {
    sortSelect.value = String(state.sort);
    dirBtn.textContent = state.desc ? "↓" : "↑";
    dirBtn.setAttribute("aria-label", state.desc ? "Sorted high to low. Switch to low to high" : "Sorted low to high. Switch to high to low");
  };
  const setSort = (key: SortKey) => {
    if (state.sort === key) state.desc = !state.desc;
    else { state.sort = key; state.desc = !ASCENDING.has(key); }
    syncSort(); render(true); emit("filters");
  };
  sortSelect.addEventListener("change", () => { state.sort = sortSelect.value as SortKey; state.desc = !ASCENDING.has(state.sort); syncSort(); render(true); emit("filters"); });
  dirBtn.addEventListener("click", () => { state.desc = !state.desc; syncSort(); render(true); emit("filters"); });
  // The dashboard and #/flips share one set of filters: keep the other copy's controls in step.
  const syncControls = () => {
    syncSort();
    if (search.value !== state.query) search.value = state.query;
    falling.setAttribute("aria-pressed", String(state.hideFalling));
    viewBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === state.view)));
  };
  let typing: number | undefined;
  search.addEventListener("input", () => { clearTimeout(typing); typing = window.setTimeout(() => { state.query = search.value; render(true); emit("filters"); }, 90); });
  falling.addEventListener("click", () => { state.hideFalling = !state.hideFalling; falling.setAttribute("aria-pressed", String(state.hideFalling)); render(true); emit("filters"); });
  syncSort();

  const sfx = full ? "-page" : "";
  const section = el("section", { class: "flips shell", id: "flips" + sfx, "aria-labelledby": "flips-title" + sfx, tabindex: -1 },
    head("flips-title" + sfx, "Best flips", sub, full, "#/flips"),
    el("div", { class: "controls" },
      el("label", { class: "search-box" }, el("span", { class: "sr" }, "Filter this list"), search),
      el("div", { class: "sort-box" }, el("label", { for: "sort", class: "sort-lbl" }, "Sort"), sortSelect, dirBtn),
      falling,
      el("div", { class: "views", role: "group", "aria-label": "View" }, viewBtns)),
    grid, tableWrap, empty, more);

  // Cached per category, so reorders move the same elements (and Flip can glide them).
  let cards = new Map<number, HTMLElement>();
  let rows = new Map<number, HTMLTableRowElement>();
  let topDaily = 1;

  const card = (r: Flip) => {
    let c = cards.get(r.item_id);
    if (c) return c;
    const p = plate(r.item_id, "card", { flip: `card-${r.item_id}` });
    const fill = el("i", { style: { transform: `scaleX(${Math.max(0.02, r.daily_profit / topDaily)})` } });
    const inner = el("article", { class: "card-in" },
      el("div", { class: "card-art" }, p.el),
      el(full ? "h2" : "h3", { class: "card-name" }, el("button", { class: "card-open", type: "button", onclick: () => openItem(r.item_id, p.el) }, r.name)),
      chips(r.signals, true),
      el("p", { class: "card-price num", "aria-label": `Buy at ${mesos(r.buy)}, list at ${mesos(r.list_price)}` },
        mesos(r.buy), el("span", { class: "arrow", "aria-hidden": "true" }, " → "), mesos(r.list_price)),
      el("p", { class: "card-gain num" }, el("b", {}, "+" + mesos(r.profit)), " each · ", percent(r.roi)),
      el("dl", { class: "card-facts" },
        el("div", { class: "est" }, el("dt", {}, "Est. profit/day"), el("dd", { class: "num" }, mesos(r.daily_profit)), el("span", { class: "meter", "aria-hidden": "true" }, fill)),
        el("div", {}, el("dt", {}, "Sold/day"), el("dd", { class: "num" }, number(r.day_units))),
        el("div", {}, el("dt", {}, "Stock"), el("dd", { class: "num" }, days(r.days_of_supply)))),
      el("div", { class: "card-trend" }, sparkline(r.daily), trend(move(r))));
    c = el("li", { class: "card", "data-id": r.item_id }, inner, star(r.item_id, r.name, "card-star"));
    tilt(c, inner);
    cards.set(r.item_id, c);
    return c;
  };

  const row = (r: Flip) => {
    let tr = rows.get(r.item_id);
    if (tr) return tr;
    const icon = sprite(r.item_id, "list");
    const fill = el("i", { style: { transform: `scaleX(${Math.max(0.02, r.daily_profit / topDaily)})` } });
    tr = el("tr", { onclick: (e: Event) => { if (!(e.target as Element).closest("button, a")) openItem(r.item_id, icon); } },
      el("th", { scope: "row", class: "left" }, el("div", { class: "t-item" }, icon,
        el("div", {}, el("button", { class: "t-name", type: "button", onclick: () => openItem(r.item_id, icon) }, r.name),
          r.signals.length ? el("div", { class: "t-sig", title: r.signals.map(s => SIGNAL_HELP[s]).join(" ") }, r.signals.map(s => s[0].toUpperCase() + s.slice(1)).join(" · ")) : null))),
      el("td", { class: "num" }, mesos(r.buy)), el("td", { class: "num" }, mesos(r.list_price)),
      el("td", { class: "num gain" }, "+" + mesos(r.profit)), el("td", { class: "num" }, percent(r.roi)),
      el("td", { class: "num" }, number(r.day_units)), el("td", { class: "num" }, days(r.days_of_supply)),
      el("td", { class: "num t-trend" }, sparkline(r.daily, 48, 18), trend(move(r))),
      el("td", { class: "num t-est" }, mesos(r.daily_profit), el("span", { class: "meter", "aria-hidden": "true" }, fill)),
      el("td", {}, star(r.item_id, r.name, "small")));
    rows.set(r.item_id, tr);
    return tr;
  };

  const tableHead = () => el("thead", {}, el("tr", {}, COLUMNS.map(c => {
    const active = c.key !== null && state.sort === c.key;
    return el("th", { scope: "col", class: c.cls ?? "", title: c.title, "aria-sort": active ? (state.desc ? "descending" : "ascending") : c.key ? "none" : null },
      c.key ? el("button", { type: "button", class: "th-btn", onclick: () => setSort(c.key!) }, c.label, el("span", { class: "th-arrow", "aria-hidden": "true" }, active ? (state.desc ? " ↓" : " ↑") : "")) :
        el("span", { class: "sr" }, "Favourite"), c.key ? null : el("span", { "aria-hidden": "true" }, "★"));
  })));

  let tbody = el("tbody");
  function render(reorder: boolean, viewChange = false) {
    const wait = pending();
    if (wait) {
      sub.textContent = wait === "loading" ? "Loading prices…" : "";
      grid.hidden = wait !== "loading"; tableWrap.hidden = true; more.replaceChildren();
      grid.replaceChildren(...(wait === "loading" ? skeletons(full ? 10 : 5, "skel-card") : []));
      empty.hidden = wait === "loading";
      empty.textContent = "Prices didn't load, so there's nothing to show here yet.";
      return;
    }
    const all = state.data.flips;
    const list = sortFlips(filterFlips(all, { query: state.query, hideFalling: state.hideFalling }), state.sort, state.desc);
    const hidden = all.filter(r => r.signals.includes("falling")).length;
    sub.textContent = state.market?.fetched_at
      ? `${list.length} shown${state.hideFalling && hidden ? `, ${hidden} falling hidden` : ""}, from ${number(state.data.scanned)} items for sale`
      : "";
    const shown = full ? list : list.slice(0, PAGE);
    setSee(section, list.length);
    empty.hidden = !!list.length;
    empty.textContent = !state.market?.fetched_at ? "Nothing to show yet." : state.query.trim() ? "No item matches that search." : "Nothing clears the filters in this category right now.";
    grid.hidden = state.view !== "cards" || !list.length;
    tableWrap.hidden = state.view !== "list" || !list.length;
    section.classList.toggle("is-list", state.view === "list");

    if (state.view === "cards") {
      const update = () => grid.replaceChildren(...shown.map(card));
      if (reorder && !viewChange) flipReorder(grid, update); else { update(); if (viewChange) enter([...grid.children]); }
    } else {
      const update = () => tbody.replaceChildren(...shown.map(row));
      const table = tableWrap.querySelector("table");
      if (!table) { tbody = el("tbody"); tableWrap.replaceChildren(el("table", { class: "ftable" }, el("caption", { class: "sr" }, "Best flips, sortable"), tableHead(), tbody)); }
      else table.querySelector("thead")!.replaceWith(tableHead());
      if (reorder && !viewChange) flipReorder(tbody, update); else update();
    }
    more.replaceChildren();
  }

  const reset = (animate: boolean) => {
    cards = new Map(); rows = new Map();
    topDaily = Math.max(...state.data.flips.map(f => f.daily_profit), 1);
    tableWrap.replaceChildren();
    render(false);
    if (animate) enter([...(state.view === "cards" ? grid.children : tbody.children)]);
  };
  on("filters", () => { if (!section.isConnected) { syncControls(); render(false); } });
  on("market", () => reset(false));
  on("category", () => reset(true));
  reset(false);
  return section;
}
