// App state shared by the views. Data rules come from src/core (never re-implemented here).
import { CATEGORIES, ChanceScanner, EMPTY, categoryData, prefs } from "./core";
import type { CategoryData, CategoryKey, Chance, Flip, Market, SortKey } from "./core";

const saved = prefs.get<string>("category", "cash");
export const state = {
  market: null as Market | null,
  error: null as string | null,
  limited: false,
  category: (CATEGORIES.some(([k]) => k === saved) ? saved : "cash") as CategoryKey,
  data: EMPTY as CategoryData,
  sort: "daily_profit" as SortKey,
  desc: true,
  query: "",
  hideFalling: true,
  showAll: false,
  view: (prefs.get<string>("view", "cards") === "list" ? "list" : "cards") as "cards" | "list",
  pickIndex: 0,
  stealsAll: false,
  /** When the hourly steals feed was fetched (null: using the market's own steals). */
  liveAt: null as number | null,
  chances: {} as Record<number, Chance>,
};

type Listener = () => void;
const listeners: Record<string, Listener[]> = {};
export const on = (topic: string, fn: Listener) => { (listeners[topic] ??= []).push(fn); };
export const emit = (topic: string) => { for (const fn of listeners[topic] ?? []) fn(); };

export const scanner = new ChanceScanner(chances => { state.chances = chances; emit("chances"); });
state.chances = scanner.chances;

export function setCategory(c: CategoryKey) {
  state.category = c;
  state.showAll = false;
  state.pickIndex = 0;
  state.stealsAll = false;
  prefs.set("category", c);
  if (state.market) state.data = categoryData(state.market, c);
  emit("category");
}

/** The flip row for an item: this category first, then All, then any category. */
export function findFlip(id: number): Flip | undefined {
  const m = state.market;
  if (!m) return;
  const look = (d?: CategoryData) => d && [...d.flips, ...d.watch, ...d.rising].find(r => r.item_id === id);
  return look(state.data) ?? look(m.categories.all) ?? Object.values(m.categories).map(look).find(Boolean);
}
/** Name for an item that might only appear as a deal or steal. */
export function findName(id: number): string | undefined {
  const m = state.market;
  if (!m) return;
  for (const d of Object.values(m.categories)) {
    const hit = [...d.deals, ...d.steals].find(x => x.item_id === id);
    if (hit) return hit.name;
  }
}
/** Every live deal and steal for an item, across categories, cheapest first. */
export function listingsFor(id: number) {
  const m = state.market;
  if (!m) return [];
  const seen = new Set<string>();
  const out = Object.values(m.categories).flatMap(d => [...d.steals, ...d.deals]).filter(d => {
    const key = `${d.item_id}:${d.channel}:${d.room}:${d.owner}:${d.unit_price}`;
    if (d.item_id !== id || seen.has(key)) return false;
    seen.add(key); return true;
  });
  return out.sort((a, b) => a.unit_price - b.unit_price);
}

/** Hours since the market data was captured, when it's older than 4 h (the CDN refreshes every 3 h). */
export function staleHours(): number | null {
  const at = state.market?.fetched_at;
  if (!at) return null;
  const h = (Date.now() / 1000 - at) / 3600;
  return h > 4 ? Math.round(h) : null;
}
export const staleNote = (h: number) => `Prices are from ${h} hours ago; they refresh on the next visit after 3 hours.`;
