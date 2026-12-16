// Header: logo, the 9 category tabs (a tablist with arrow keys), the jump-to-item search (⌘K or "/"), status, ★ and About.
import { CATEGORIES, ago, favourites, mesos } from "../core";
import type { Flip } from "../core";
import { $, el } from "../dom";
import { leaf } from "../pixel";
import { on, setCategory, staleHours, staleNote, state } from "../state";
import { sprite } from "./bits";

export function header(openItem: (id: number, from?: HTMLElement | null) => void) {
  const tabs = el("div", { class: "tabs", role: "tablist", "aria-label": "Category" });
  const renderTabs = () => tabs.replaceChildren(...CATEGORIES.map(([key, label]) => {
    const selected = key === state.category;
    return el("button", {
      class: "tab", role: "tab", type: "button", id: `tab-${key}`, "aria-selected": String(selected), "aria-controls": "panel",
      tabindex: selected ? 0 : -1, onclick: () => { if (key !== state.category) setCategory(key); },
    }, label);
  }));
  tabs.addEventListener("keydown", e => {
    const keys = CATEGORIES.map(([k]) => k);
    const i = keys.indexOf(state.category);
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? keys.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    setCategory(keys[(next + keys.length) % keys.length]);
    $(`tab-${state.category}`)?.focus();
  });
  renderTabs();
  on("category", renderTabs);

  // Jump to an item: a combobox over this category's items (then All).
  const input = el("input", {
    id: "find", type: "search", placeholder: "Find an item", autocomplete: "off", spellcheck: "false",
    role: "combobox", "aria-expanded": "false", "aria-controls": "find-list", "aria-autocomplete": "list", "aria-label": "Find an item",
  });
  const list = el("ul", { id: "find-list", role: "listbox", class: "find-list", hidden: true, "aria-label": "Matching items" });
  let matches: Flip[] = [], active = -1;
  const pool = () => {
    const m = state.market;
    if (!m) return [];
    const seen = new Set<number>();
    return [state.data, m.categories.all].flatMap(d => d ? [...d.flips, ...d.watch, ...d.rising] : []).filter(r => !seen.has(r.item_id) && seen.add(r.item_id));
  };
  const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); active = -1; };
  const paint = () => {
    list.querySelectorAll("[role=option]").forEach((o, i) => o.setAttribute("aria-selected", String(i === active)));
    if (active >= 0) input.setAttribute("aria-activedescendant", `find-${matches[active].item_id}`); else input.removeAttribute("aria-activedescendant");
  };
  const choose = (r: Flip) => { close(); input.value = ""; openItem(r.item_id, null); };
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    if (!q) return close();
    matches = pool().filter(r => r.name.toLowerCase().includes(q)).slice(0, 7);
    active = matches.length ? 0 : -1;
    list.replaceChildren(...(matches.length ? matches.map(r => el("li", {
      id: `find-${r.item_id}`, role: "option", "aria-selected": "false", class: "find-option",
      onpointerdown: (e: Event) => { e.preventDefault(); choose(r); },
    }, sprite(r.item_id, "list"), el("span", { class: "find-name" }, r.name), el("span", { class: "find-price num" }, mesos(r.buy) + " → " + mesos(r.list_price))))
      : [el("li", { class: "find-empty", role: "presentation" }, "No item matches that search.")]));
    list.hidden = false; input.setAttribute("aria-expanded", "true"); paint();
  });
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!matches.length) return; e.preventDefault(); active = (active + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length; paint(); }
    else if (e.key === "Enter") { if (matches[active]) { e.preventDefault(); choose(matches[active]); } }
    else if (e.key === "Escape") { if (!list.hidden) { e.preventDefault(); close(); } else input.blur(); }
  });
  input.addEventListener("blur", () => setTimeout(close, 120));
  addEventListener("keydown", e => {
    const typing = (e.target as HTMLElement).closest?.("input, textarea, select, [contenteditable]");
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
      if (document.querySelector("dialog[open]")) return;
      e.preventDefault(); input.focus(); input.select();
    }
  });

  const status = el("p", { class: "status", id: "status" }, "Loading prices…");
  const favCount = el("span", { class: "num" }, String(favourites.all().length));
  const favLink = el("a", { class: "head-btn", href: "#/favourites" }, el("span", { "aria-hidden": "true" }, "★"), el("span", { class: "sr" }, "Favourites: "), favCount);
  on("favourites", () => { favCount.textContent = String(favourites.all().length); });
  const renderStatus = () => {
    const m = state.market;
    status.textContent = state.error && !m ? (state.limited ? "Waiting for prices" : "Couldn't load prices") : !m ? "Loading prices…" : m.fetched_at ? `Updated ${ago(m.fetched_at)}` : "Waiting for the first update";
    const stale = staleHours();
    status.classList.toggle("stale", stale !== null);
    status.title = stale !== null ? staleNote(stale) : "";
  };
  on("market", renderStatus);

  return el("header", { class: "top", id: "top" },
    el("div", { class: "shell top-row" },
      el("a", { class: "brand", href: "#/", "aria-label": "Maple Flips, home" }, leaf(24), el("span", { class: "brand-name" }, "Maple Flips")),
      el("div", { class: "find" }, el("span", { class: "find-key", "aria-hidden": "true" }, "/"), input, list),
      status,
      el("nav", { class: "head-links", "aria-label": "Site" }, el("a", { class: "head-btn hold-btn", href: "#/holds" }, el("span", { "aria-hidden": "true" }, "📈 "), "Hold ideas"), favLink, el("a", { class: "head-btn", href: "#/about" }, "About"))),
    el("nav", { class: "shell tab-row", "aria-label": "Categories" }, tabs));
}
