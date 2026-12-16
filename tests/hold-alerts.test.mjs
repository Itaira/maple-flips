// node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  compactSnapshot, detectSignals, freshSignals, formatMessage, holdCategory, CRATE_ID, DAY, RULES,
} from "../alerts/signals.mjs";

const NOW = 1_800_000_000;
// row: [id, cash, median, sales, day_units, listings, p25_ask]
const snap = (t, rows) => ({ t, rows });
const days = (n) => NOW - n * DAY;

test("compactSnapshot takes the cash flag from the overview and skips unpriced items", () => {
  const prices = [
    { item_id: 1057295, sold: { median_unit_price: 88000, sales: 16, day_units: 16 }, seen: { listings: 39, p25_unit_price: 88888 }, reference: { unit_price: 90100.4 } },
    { item_id: 1002000, sold: {}, seen: {} },
  ];
  const s = compactSnapshot(prices, { items: [{ item_id: 1057295, cash: true }] }, NOW);
  assert.deepEqual(s.rows, [[1057295, 1, 88000, 16, 16, 39, 88888, 90100]]);
});

test("only NX goods and scrolls are hold categories", () => {
  assert.equal(holdCategory([1057295, 1]), "NX");
  assert.equal(holdCategory([5222000, 0]), "NX");
  assert.equal(holdCategory([2430045, 0]), "NX");
  assert.equal(holdCategory([2043201, 0]), "scroll");
  assert.equal(holdCategory([1302000, 0]), null); // a sword
  assert.equal(holdCategory([2000001, 0]), null); // a potion
});

test("a dip fires when price and cheapest asks are well under the week's usual", () => {
  const history = [2, 3, 4, 5].map((d) => snap(days(d), [[2043201, 0, 30000, 6, 6, 40, 31000]]));
  const current = snap(NOW, [[2043201, 0, 22000, 6, 6, 40, 23000]]);
  const [s] = detectSignals(current, history, [], NOW);
  assert.equal(s.kind, "dip");
  assert.equal(s.usual, 30000);
  assert.equal(s.price, 22000);
});

test("no dip without enough history, or when asks stay high", () => {
  const thin = [2, 3].map((d) => snap(days(d), [[2043201, 0, 30000, 6, 6, 40, 31000]]));
  assert.deepEqual(detectSignals(snap(NOW, [[2043201, 0, 22000, 6, 6, 40, 23000]]), thin, [], NOW), []);
  const full = [2, 3, 4, 5].map((d) => snap(days(d), [[2043201, 0, 30000, 6, 6, 40, 31000]]));
  assert.deepEqual(detectSignals(snap(NOW, [[2043201, 0, 22000, 6, 6, 40, 29000]]), full, [], NOW), []);
});

test("illiquid and non-hold items never signal", () => {
  const history = [2, 3, 4, 5].map((d) => snap(days(d), [[2043201, 0, 30000, 6, 6, 40, 31000], [1302000, 0, 30000, 9, 9, 5, 30000]]));
  const current = snap(NOW, [[2043201, 0, 20000, 4, 4, 40, 20000], [1302000, 0, 10000, 9, 9, 5, 10000]]);
  assert.deepEqual(detectSignals(current, history, [], NOW), []);
});

test("rising needs a 15% move and under 2 days of stock", () => {
  const history = [2.5, 3.5].map((d) => snap(days(d), [[1057295, 1, 80000, 10, 10, 15, 80000]]));
  const thinStock = snap(NOW, [[1057295, 1, 95000, 10, 10, 15, 95000]]);
  assert.equal(detectSignals(thinStock, history, [], NOW)[0].kind, "rising");
  const lotsOfStock = snap(NOW, [[1057295, 1, 95000, 10, 10, 40, 95000]]);
  assert.deepEqual(detectSignals(lotsOfStock, history, [], NOW), []);
});

test("the crate's price a week ago gives the NX-vs-mesos signal", () => {
  const history = [6, 7].map((d) => snap(days(d), [[CRATE_ID, 1, 100000, 3, 3, 400, 100000]]));
  const up = detectSignals(snap(NOW, [[CRATE_ID, 1, 120000, 3, 3, 400, 120000]]), history, [], NOW);
  assert.equal(up[0].kind, "nx_up");
  const down = detectSignals(snap(NOW, [[CRATE_ID, 1, 85000, 3, 3, 400, 85000]]), history, [], NOW);
  assert.equal(down[0].kind, "nx_down");
});

test("events remind within their window with current prices of their items", () => {
  const event = { id: "crate", date: new Date((NOW + 2.5 * DAY) * 1000).toISOString(), remindDays: 3, title: "T", advice: "A", items: [1057295, 999] };
  const [s] = detectSignals(snap(NOW, [[1057295, 1, 88000, 16, 16, 39, 88888]]), [], [event], NOW);
  assert.equal(s.kind, "event");
  assert.equal(s.daysLeft, 3);
  assert.deepEqual(s.items, [{ id: 1057295, price: 88000, dayUnits: 16 }]);
  const early = { ...event, remindDays: 1 };
  assert.deepEqual(detectSignals(snap(NOW, []), [], [early], NOW), []);
});

test("freshSignals drops repeats within 72 hours and caps each kind", () => {
  const dips = Array.from({ length: 12 }, (_, i) => ({ kind: "dip", id: i, change: -0.2 - i / 100 }));
  const { kept, log } = freshSignals(dips, { "dip:11": NOW - 3600 }, NOW);
  assert.equal(kept.length, RULES.maxPerKind);
  assert.ok(!kept.some((s) => s.id === 11));
  assert.equal(kept[0].id, 10); // strongest first
  assert.equal(log["dip:10"], NOW);
  const later = freshSignals(dips, log, NOW + 73 * 3600);
  assert.equal(later.kept.length, RULES.maxPerKind);
});

test("formatMessage escapes names and links items", () => {
  const text = formatMessage([{ kind: "dip", id: 2043201, category: "scroll", price: 22000, usual: 30000, change: -0.27, dayUnits: 6 }], { 2043201: "A <b> & C" }, "abc");
  assert.match(text, /A &lt;b&gt; &amp; C/);
  assert.match(text, /items\/2043201\?ref=abc/);
  assert.match(text, /22,000, usually 30,000 \(-27%\)/);
});

import { buildBoard } from "../alerts/board.mjs";
import { THESES } from "../alerts/theses.mjs";

test("buildBoard ranks the theses, fills live numbers and picks a top item from each", () => {
  const rows = [
    [1077234, 1, 130000, 21, 21, 87, 129999, 130000],
    [1057295, 1, 88000, 16, 16, 39, 88888, 90000],
    [CRATE_ID, 1, 120000, 96, 96, 99, 109091, 120000],
    [2040001, 0, 20000, 30, 30, 15, 19000, 21000], // tight scroll
    [2040002, 0, 20000, 30, 30, 300, 19000, 21000], // plenty of stock
  ];
  const history = [
    snap(days(7), [[CRATE_ID, 1, 100000, 90, 90, 99, 100000, 100000]]),
    snap(days(6), [[CRATE_ID, 1, 100000, 90, 90, 99, 100000, 100000], [1057295, 1, 80000, 10, 10, 30, 80000, 80000]]),
  ];
  const board = buildBoard(snap(NOW, rows), history, [{ kind: "dip", id: 1057295, change: -0.2 }], { 1057295: "Black Snowboard Overall" }, NOW);
  assert.deepEqual(board.theses.map((t) => t.rank), THESES.map((_, i) => i + 1));
  const crate = board.theses.find((t) => t.id === "winter-crate");
  assert.deepEqual(crate.items.map((i) => i.id), [1077234, 1057295]); // busiest first
  const overall = crate.items[1];
  assert.equal(overall.name, "Black Snowboard Overall");
  assert.equal(overall.stock_days, 2.4);
  assert.ok(Math.abs(overall.change_7d - 0.1) < 1e-9);
  assert.deepEqual(overall.trend, [80000, 88000]);
  assert.ok(Math.abs(board.nx.change_7d - 0.2) < 1e-9);
  assert.deepEqual(board.theses.find((t) => t.id === "scroll-squeeze").items.map((i) => i.id), [2040001, 2040002]);
  assert.equal(board.top_picks[0].item.id, 1077234);
  assert.equal(board.signals[0].name, "Black Snowboard Overall");
  assert.equal(board.history.snapshots, 3);
});
