// Dashboard rules ported from the pre-redesign page (old-site/flipbot/static/index.html). Don't change the thresholds here
// without updating docs/market-scanner.md.
import type { CategoryKey, CategoryData, Chance, Flip, ItemStats, Market, Signal } from "./types";
import { hourLabel, mesos } from "./format";

export const CATEGORIES: [CategoryKey, string][] = [
  ["cash", "NX"], ["scrolls", "Scrolls"], ["potions", "Use"], ["projectiles", "Ammo"],
  ["materials", "Etc"], ["weapons", "Weapons"], ["armor", "Equips"], ["other", "Other"], ["all", "All"],
];
export const SIGNAL_KIND: Partial<Record<Signal, "good" | "bad">> = {
  underpriced: "good", "wide spread": "good", rising: "good", "tight supply": "good", falling: "bad", oversupplied: "bad",
};
/** Plain-language explanations, for tooltips and the "how to read this" layer (from docs/market-scanner.md). */
export const SIGNAL_HELP: Record<Signal, string> = {
  underpriced: "Cheapest listing is at 80% or less of the established price.",
  "wide spread": "At least 10% return after the 3% Free Market fee.",
  "tight supply": "Less than a day of stock at the current sales rate.",
  oversupplied: "More than 7 days of stock at the current sales rate.",
  rising: "Price up at least 10% over the market's window.",
  falling: "Price down at least 10% over the market's window.",
  "low confidence": "Fewer than 5 sales, or based on asking prices only.",
};
export const PAGE = 25;
export const EMPTY: CategoryData = { flips: [], watch: [], rising: [], deals: [], steals: [], scanned: 0 };

export const move = (r: Flip) => r.change ?? r.trend_24h;
export const categoryData = (m: Market, c: CategoryKey) => m.categories[c] ?? EMPTY;
export const isRough = (c: CategoryKey) => c === "weapons" || c === "armor";
export const ROUGH_NOTE = "Prices here mix copies with different stats, so check each item's stats before buying.";

/** Highest est. profit/day with a real margin, a steady price and no flood of stock. `flips` arrive sorted by daily_profit. */
export function topPick(flips: Flip[]): Flip | undefined {
  return flips.find(r => r.signals.includes("wide spread") && !r.signals.includes("falling")
    && !r.signals.includes("oversupplied") && (move(r) ?? 0) >= -0.05);
}

/** The market's busiest hour in the viewer's time zone, or null. */
export function busiestHour(m: Market): number | null {
  const activity = m.activity.slice(0, -1); // the newest hour is still filling up
  if (!activity.length) return null;
  const totals = Array(24).fill(0);
  for (const a of activity) totals[new Date(a.hour * 1000).getHours()] += a.sales || 0;
  return totals.indexOf(Math.max(...totals));
}
export const busiestHourLabel = (m: Market) => { const h = busiestHour(m); return h === null ? "–" : hourLabel(h); };
export const salesChange = (m: Market) => (m.totals?.previous_sales ? (m.totals.sales ?? 0) / m.totals.previous_sales - 1 : null);

export type SortKey = keyof Flip | "move";
export function sortFlips(rows: Flip[], key: SortKey, desc: boolean): Flip[] {
  const value = (r: Flip) => (key === "move" ? move(r) : (r as any)[key]);
  return [...rows].sort((a, b) => {
    const x = value(a), y = value(b);
    if (x === null || x === undefined) return 1;
    if (y === null || y === undefined) return -1;
    const order = typeof x === "string" ? x.localeCompare(y) : x - y;
    return desc ? -order : order;
  });
}
export function filterFlips(rows: Flip[], { query = "", hideFalling = true }: { query?: string; hideFalling?: boolean }) {
  const q = query.trim().toLowerCase();
  return rows.filter(r => (!hideFalling || !r.signals.includes("falling")) && (!q || r.name.toLowerCase().includes(q)));
}

/** Share of visible sales above break-even × turnover. Null until scanned or when too thin. */
export const flipChance = (r: Flip, c?: Chance) =>
  c && c.above_break_even !== null && r.turnover !== null ? c.above_break_even * r.turnover : null;

/** Where to buy and sell a rising item, as structured parts plus a sentence. */
export function route(c?: Chance) {
  if (!c) return { state: "waiting" as const, text: "Waiting to scan" };
  if (c.above_break_even === null) return { state: "thin" as const, text: `Too few sales to score (${c.sales})` };
  const buyAt = [c.buy_channel ? "Ch " + c.buy_channel : null, c.buy_room].filter(Boolean).join(", ");
  const sellAt = c.sell_channel ? `Ch ${c.sell_channel.channel}` : null;
  return {
    state: "ready" as const, buyAt, sellAt, buy: c.buy, profit: c.profit,
    text: `Buy ${mesos(c.buy)} on ${buyAt} · Sell on ${c.sell_channel ? `Ch ${c.sell_channel.channel} (${c.sell_channel.sales} sales)` : "no reliable channel"}`,
  };
}

/** Rising items ordered: scored first (by chance), then thin, then not yet scanned. */
export function risingByChance(rising: Flip[], chances: Record<number, Chance>) {
  const rows = rising.map(r => ({ r, c: chances[r.item_id], chance: flipChance(r, chances[r.item_id]) }));
  const score = (x: (typeof rows)[number]) => (x.c ? x.chance ?? -1 : -2);
  return rows.sort((a, b) => score(b) - score(a));
}

/** Summary of an item's stats: units by hour of day (viewer's time), best room/channel/hours. */
export function summarizeItem(data: ItemStats) {
  const byHour: number[] = Array(24).fill(0);
  for (const h of data.hourly) byHour[new Date(h.hour * 1000).getHours()] += h.units;
  const soldUnits = byHour.reduce((a, b) => a + b, 0);
  const bestHours = byHour.map((units, hour) => ({ units, hour })).filter(h => h.units).sort((a, b) => b.units - a.units).slice(0, 3);
  const bestRoom = data.rooms.find(p => p.place.startsWith("FM ") && p.place !== "FM entrance");
  const bestChannel = data.channels[0];
  return { byHour, soldUnits, bestHours, bestRoom, bestChannel };
}
export const PLACES_NOTE = (n: number) =>
  `Rooms and channels come from ${n.toLocaleString("en-US")} sold-out listings still visible, so they show where sales happened, not why. Busy rooms also have more sellers competing.`;

/** Y-domain for price charts: drops junk outliers beyond 3x / one third of the median. */
export function priceDomain(values: number[]): [number, number] {
  const ordered = [...values].sort((a, b) => a - b);
  const middle = ordered[ordered.length >> 1];
  const kept = ordered.filter(v => v <= middle * 3 && v >= middle / 3);
  return [Math.min(...kept), Math.max(...kept)];
}

/** Dashboard steals: listed within the last hour by the clock. Older ones (up to 6 h) are on the See all page. */
export const FRESH_STEAL_SECONDS = 3600;
export function splitSteals<T extends { listed_at: number }>(rows: T[], now = Date.now() / 1000) {
  const fresh = rows.filter(r => now - r.listed_at <= FRESH_STEAL_SECONDS);
  const earlier = rows.filter(r => now - r.listed_at > FRESH_STEAL_SECONDS);
  return { fresh, earlier };
}
