// Builds design/fixtures/holds.json (the Hold ideas board) from the saved /api/prices and /api/market/overview
// in data/market.sqlite3. No API requests. Run: node design/make_holds_fixture.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { compactSnapshot, detectSignals, DAY } from "../alerts/signals.mjs";
import { EVENTS } from "../alerts/events.mjs";
import { buildBoard } from "../alerts/board.mjs";

const db = new URL("../data/market.sqlite3", import.meta.url).pathname;
const saved = (e) => JSON.parse(execFileSync("sqlite3", [db, `select body from cache where endpoint='${e}'`], { maxBuffer: 1 << 28 }).toString());
const now = Math.floor(Date.now() / 1000);
const current = compactSnapshot(saved("/api/prices"), saved("/api/market/overview"), now);
// Two made-up earlier snapshots (prices 10% and 5% lower) so the sparklines and weekly change have something to draw.
const past = [7, 3].map((d, i) => ({ t: now - d * DAY, rows: current.rows.map((r) => [r[0], r[1], r[2] * (0.9 + i * 0.05), r[3], r[4], r[5], r[6], r[7]]) }));
const board = buildBoard(current, past, detectSignals(current, past, EVENTS, now), saved("names:MCW"), now);
writeFileSync(new URL("./fixtures/holds.json", import.meta.url), JSON.stringify(board));
console.log("theses", board.theses.map((t) => `${t.id}:${t.items.length}`).join(" "), "signals", board.signals.length);
