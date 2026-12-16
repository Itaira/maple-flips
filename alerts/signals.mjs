// Buy-and-hold signals for Telegram alerts. Pure functions, no I/O: see api/hold-alerts.mjs for the job
// and docs/hold-alerts.md for why each rule exists (evidence in docs/investing-research.md).

export const HOUR = 3600;
export const DAY = 24 * HOUR;

export const CRATE_ID = 5222000; // Mystery Fashion Crate: fixed NX price, so its meso price tracks mesos per NX
const NX_BACKED_USE = new Set([2430045]); // Mystery Palette Exchange Coupon

export const RULES = {
  minSales: 5, // sales in the API's window
  minDayUnits: 5, // units sold per day
  dip: { below: 0.8, askBelow: 0.9, from: 1 * DAY, to: 7 * DAY, minPoints: 4 },
  rising: { above: 1.15, maxStockDays: 2, from: 2 * DAY, to: 4 * DAY, minPoints: 2 },
  nx: { move: 0.1, from: 5 * DAY, to: 8 * DAY, minPoints: 2 },
  pointMinSales: 3, // a past snapshot only counts toward "usual" with this many sales
  repeatAfter: 72 * HOUR, // don't send the same item and signal again within this
  maxPerKind: 8,
};

// Row layout of a compact snapshot: [item_id, cash, median_sold, sales, day_units, listings, p25_ask, reference]
// (reference = the API's reference price, comparable with alerts/baseline-2026-10-30.json; added 2026-12-07)
export function compactSnapshot(prices, overview, takenAt) {
  const cash = new Set((overview?.items || []).filter((i) => i.cash).map((i) => i.item_id));
  const rows = [];
  for (const p of prices || []) {
    const sold = p.sold || {};
    const seen = p.seen || {};
    if (!sold.median_unit_price && !seen.p25_unit_price) continue;
    rows.push([
      p.item_id,
      cash.has(p.item_id) ? 1 : 0,
      sold.median_unit_price || 0,
      sold.sales || 0,
      sold.day_units || 0,
      seen.listings || 0,
      seen.p25_unit_price || 0,
      Math.round(p.reference?.unit_price || 0),
    ]);
  }
  return { t: takenAt, rows };
}

const byId = (snapshot) => new Map(snapshot.rows.map((r) => [r[0], r]));

// Cash/NX goods and scrolls are the only categories that rose from Oct 30 to Dec 7; gear, potions and
// materials fell as players farm more of them.
export function holdCategory(row) {
  const [id, cash] = row;
  if (cash || (id >= 5000000 && id < 6000000) || NX_BACKED_USE.has(id)) return "NX";
  if (id >= 2040000 && id < 2050000) return "scroll";
  return null;
}

const median = (values) => {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Median of an item's sold medians in snapshots aged between `from` and `to` seconds before `now`.
export function usualPrice(id, history, now, { from, to, minPoints }) {
  const points = [];
  for (const snap of history) {
    const age = now - snap.t;
    if (age < from || age > to) continue;
    const row = snap.index.get(id);
    if (row && row[2] > 0 && row[3] >= RULES.pointMinSales) points.push(row[2]);
  }
  return points.length >= minPoints ? median(points) : null;
}

export function detectSignals(current, history, events = [], now = current.t) {
  const past = history.filter((s) => s.t < current.t).map((s) => ({ t: s.t, index: byId(s) }));
  const signals = [];

  for (const row of current.rows) {
    const [id, , med, sales, dayUnits, listings, ask] = row;
    const category = holdCategory(row);
    if (!category || med <= 0 || sales < RULES.minSales || dayUnits < RULES.minDayUnits) continue;

    const usual = usualPrice(id, past, now, RULES.dip);
    if (usual && med <= usual * RULES.dip.below && ask > 0 && ask <= usual * RULES.dip.askBelow) {
      signals.push({ kind: "dip", id, category, price: Math.min(med, ask), usual, change: med / usual - 1, dayUnits });
    }

    const base = usualPrice(id, past, now, RULES.rising);
    const stockDays = listings / dayUnits;
    if (base && med >= base * RULES.rising.above && stockDays <= RULES.rising.maxStockDays) {
      signals.push({ kind: "rising", id, category, price: med, base, change: med / base - 1, dayUnits, stockDays });
    }
  }

  const crate = byId(current).get(CRATE_ID);
  const crateBase = usualPrice(CRATE_ID, past, now, RULES.nx);
  if (crate && crate[2] > 0 && crateBase) {
    const change = crate[2] / crateBase - 1;
    if (Math.abs(change) >= RULES.nx.move) {
      signals.push({ kind: change > 0 ? "nx_up" : "nx_down", id: CRATE_ID, price: crate[2], base: crateBase, change });
    }
  }

  const index = byId(current);
  for (const event of events) {
    const at = Date.parse(event.date) / 1000;
    const daysLeft = Math.ceil((at - now) / DAY);
    if (!(at > now && daysLeft <= event.remindDays)) continue;
    const items = (event.items || [])
      .map((id) => index.get(id))
      .filter(Boolean)
      .map((r) => ({ id: r[0], price: r[2] || r[6], dayUnits: r[4] }));
    signals.push({ kind: "event", id: event.id, event, daysLeft, items });
  }

  return signals;
}

export const signalKey = (s) => (s.kind === "event" ? `event:${s.id}:${s.daysLeft}` : `${s.kind}:${s.id}`);

// Drops signals sent within RULES.repeatAfter, keeps the strongest few of each kind, and returns the
// updated sent-log (old entries pruned).
export function freshSignals(signals, sent, now) {
  const log = Object.fromEntries(Object.entries(sent || {}).filter(([, t]) => now - t < 14 * DAY));
  const strength = (s) => Math.abs(s.change ?? 0);
  const kept = [];
  for (const kind of ["event", "nx_up", "nx_down", "dip", "rising"]) {
    kept.push(
      ...signals
        .filter((s) => s.kind === kind && !(now - (log[signalKey(s)] ?? -Infinity) < RULES.repeatAfter))
        .sort((a, b) => strength(b) - strength(a))
        .slice(0, RULES.maxPerKind),
    );
  }
  for (const s of kept) log[signalKey(s)] = now;
  return { kept, log };
}

const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const mesos = (n) => Math.round(n).toLocaleString("en-US");
const pct = (x) => `${x > 0 ? "+" : ""}${Math.round(x * 100)}%`;

export function formatMessage(signals, names = {}, ref = "") {
  const link = (id) => {
    const name = esc(names[id] || `Item ${id}`);
    return `<a href="https://maplestory.market/items/${id}${ref ? `?ref=${encodeURIComponent(ref)}` : ""}">${name}</a>`;
  };
  const lines = ["<b>🍁 Maple Flips: hold ideas</b>"];
  const section = (title, list, line) => {
    if (!list.length) return;
    lines.push("", `<b>${title}</b>`, ...list.map(line));
  };
  const of = (kind) => signals.filter((s) => s.kind === kind);

  section("📅 Coming up", of("event"), (s) => {
    const when = s.daysLeft <= 1 ? "tomorrow" : `in ${s.daysLeft} days`;
    const items = s.items.map((i) => `  • ${link(i.id)}: ${mesos(i.price)} (${i.dayUnits}/day)`);
    return [`${esc(s.event.title)} ${when}. ${esc(s.event.advice)}`, ...items].join("\n");
  });
  section("💱 NX vs mesos", [...of("nx_up"), ...of("nx_down")], (s) =>
    s.kind === "nx_up"
      ? `NX is getting dearer: crate ${mesos(s.price)} vs ${mesos(s.base)} a week ago (${pct(s.change)}). NX goods are still rising with it.`
      : `⚠️ NX is getting cheaper: crate ${mesos(s.price)} vs ${mesos(s.base)} a week ago (${pct(s.change)}). NX holds are losing value; think about selling.`,
  );
  section("📉 Dips in hold categories", of("dip"), (s) =>
    `• ${link(s.id)} (${s.category}): ${mesos(s.price)}, usually ${mesos(s.usual)} (${pct(s.change)}), ${s.dayUnits}/day`,
  );
  section("📈 Rising with thin stock", of("rising"), (s) =>
    `• ${link(s.id)} (${s.category}): ${mesos(s.price)}, was ${mesos(s.base)} (${pct(s.change)}), ${s.stockDays.toFixed(1)} days of stock`,
  );
  lines.push("", "<i>Ideas from market captures, not advice. Check live listings before buying. Prices from maplestory.market.</i>");
  return lines.join("\n");
}
