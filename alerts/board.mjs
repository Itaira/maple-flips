// Builds the "Hold ideas" board (state/board.json) from the latest snapshot, saved history and the theses.
// Pure: the scheduled job (api/hold-alerts.mjs) saves it and api/holds.mjs serves it to the dashboard.
import { readFileSync } from "node:fs";
import { AVOID, THESES } from "./theses.mjs";
import { CRATE_ID, DAY, RULES, usualPrice } from "./signals.mjs";

const BASELINE = JSON.parse(readFileSync(new URL("./baseline-2026-10-30.json", import.meta.url), "utf8"));

const byId = (snapshot) => new Map(snapshot.rows.map((r) => [r[0], r]));

function itemView(row, names, past, now) {
  const [id, , med, sales, dayUnits, listings, ask, ref] = row;
  const base = BASELINE.reference[id];
  const weekAgo = usualPrice(id, past, now, { from: 5 * DAY, to: 8 * DAY, minPoints: 1 });
  return {
    id,
    name: names[id] || `Item ${id}`,
    price: med || null,
    ask: ask || null,
    sales,
    day_units: dayUnits,
    stock_days: dayUnits ? Math.round((listings / dayUnits) * 10) / 10 : null,
    since_oct30: base && ref ? ref / base - 1 : null,
    change_7d: weekAgo && med ? med / weekAgo - 1 : null,
    // Median sold price at each saved snapshot, oldest first, for a sparkline.
    trend: [...past, { t: now, index: new Map([[id, row]]) }]
      .map((s) => s.index.get(id))
      .filter((r) => r && r[2] > 0 && r[3] >= RULES.pointMinSales)
      .map((r) => r[2]),
  };
}

function pick(rule, current) {
  if (rule.ids) return rule.ids.map((id) => current.get(id)).filter(Boolean);
  if (rule.rule === "scrollSqueeze") {
    return [...current.values()]
      .filter((r) => r[0] >= 2040000 && r[0] < 2050000 && r[2] > 0 && r[3] >= RULES.minSales && r[4] >= 10)
      .sort((a, b) => a[5] / a[4] - b[5] / b[4])
      .slice(0, rule.limit);
  }
  return [];
}

export function buildBoard(snapshot, history, signals, names, now = snapshot.t) {
  const past = history.filter((s) => s.t < snapshot.t).map((s) => ({ t: s.t, index: byId(s) })).sort((a, b) => a.t - b.t);
  const current = byId(snapshot);
  const view = (row) => itemView(row, names, past, now);

  const theses = THESES.map((t, i) => {
    const items = pick(t.items, current).map(view);
    // Fixed lists show the busiest first; the live squeeze list keeps its stock order.
    if (t.items.ids) items.sort((a, b) => b.day_units - a.day_units);
    const { items: _, ...text } = t;
    return { rank: i + 1, ...text, items };
  });

  const crate = current.get(CRATE_ID);
  const crateWeek = usualPrice(CRATE_ID, past, now, RULES.nx);
  const crateOct = BASELINE.reference[CRATE_ID];

  const named = (s) => ({ ...s, name: names[s.id] || `Item ${s.id}` });
  return {
    generated_at: now,
    history: { snapshots: past.length + 1, since: past[0]?.t ?? now },
    nx: crate
      ? {
          crate_price: crate[2],
          since_oct30: crateOct && crate[7] ? crate[7] / crateOct - 1 : null,
          change_7d: crateWeek ? crate[2] / crateWeek - 1 : null,
        }
      : null,
    // The best-supported buy from each idea: its busiest item (or, for the live squeeze list, the tightest).
    top_picks: theses
      .filter((t) => t.items.length)
      .map((t) => ({ thesis: t.id, title: t.title, strength: t.strength, catalyst: t.catalyst, item: t.items[0] })),
    theses,
    signals: signals.filter((s) => s.kind === "dip" || s.kind === "rising").map(named),
    avoid: AVOID,
  };
}
