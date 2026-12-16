// Scheduled every 6 hours (vercel.json "hold-alerts"). Private: only Vercel's scheduler can call it.
// Fetches the whole market (2 API requests), saves a compact snapshot to Blob so history builds up,
// checks the hold signals in alerts/signals.mjs, saves the dashboard's Hold ideas board (state/board.json)
// and sends anything new to Telegram.
import { handleSchedule } from "@vercel/schedules";
import { get, list, put } from "@vercel/blob";
import { compactSnapshot, detectSignals, formatMessage, freshSignals, DAY } from "../alerts/signals.mjs";
import { EVENTS } from "../alerts/events.mjs";
import { buildBoard } from "../alerts/board.mjs";

const API = "https://maplestory.market";
const USER_AGENT = "maple-flipbot/0.1 (personal flipping tool)";
const HISTORY_DAYS = 8;

async function api(path) {
  const response = await fetch(API + path, {
    headers: { Authorization: `Bearer ${process.env.MM_API_KEY}`, Accept: "application/json", "User-Agent": USER_AGENT },
  });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.json();
}

async function readJson(pathname) {
  const result = await get(pathname, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200) return null;
  return new Response(result.stream).json();
}

const writeJson = (pathname, data) =>
  put(pathname, JSON.stringify(data), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });

async function history(now) {
  const paths = [];
  let cursor;
  do {
    const page = await list({ prefix: "snapshots/", cursor });
    paths.push(...page.blobs.map((b) => b.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const recent = paths.filter((p) => now - Number(p.match(/(\d+)\.json$/)?.[1] || 0) <= HISTORY_DAYS * DAY);
  return (await Promise.all(recent.map(readJson))).filter(Boolean);
}

// Item names from maplestory.io, the same data the dashboard uses, refreshed weekly.
async function names(now) {
  const cached = await readJson("state/names.json");
  if (cached && now - cached.t < 7 * DAY) return cached.names;
  try {
    const opts = { headers: { "User-Agent": USER_AGENT } };
    const versions = (await (await fetch("https://maplestory.io/api/wz", opts)).json())
      .filter((v) => v.region === "MCW" && v.isReady && v.mapleVersionId)
      .map((v) => String(v.mapleVersionId));
    const numeric = versions.filter((v) => /^\d+$/.test(v)).map(Number);
    const version = numeric.length ? Math.max(...numeric) : versions[0];
    const items = await (await fetch(`https://maplestory.io/api/MCW/${version}/item`, opts)).json();
    const table = Object.fromEntries(items.filter((i) => i.name).map((i) => [i.id, i.name]));
    await writeJson("state/names.json", { t: now, names: table });
    return table;
  } catch (error) {
    console.warn("names unavailable:", error.message);
    return cached?.names || {};
  }
}

async function telegram(text) {
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat } = process.env;
  if (!token || !chat) {
    console.log("TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set; would have sent:\n" + text);
    return false;
  }
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text: text.slice(0, 4096), parse_mode: "HTML", disable_web_page_preview: true }),
  });
  if (!response.ok) throw new Error(`Telegram answered ${response.status}: ${await response.text()}`);
  return true;
}

export async function run({ executionId = "manual" } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const state = (await readJson("state/sent.json")) || { sent: {} };
  if (executionId !== "manual" && state.lastExecution === executionId) return { skipped: "duplicate delivery" };

  let overview, prices;
  try {
    [overview, prices] = await Promise.all([api("/api/market/overview"), api("/api/prices")]);
  } catch (error) {
    // Usually the key's 6-an-hour limit, shared with the dashboard. The next run is in 6 hours.
    console.warn("market fetch failed, skipping this run:", error.message);
    return { skipped: error.message };
  }

  const snapshot = compactSnapshot(prices, overview, now);
  const past = await history(now);
  await writeJson(`snapshots/${now}.json`, snapshot);

  const all = detectSignals(snapshot, past, EVENTS, now);
  const table = await names(now);
  // The dashboard's "Hold ideas" page (served by api/holds.mjs).
  await writeJson("state/board.json", buildBoard(snapshot, past, all, table, now));

  const { kept, log } = freshSignals(all, state.sent, now);
  const sent = kept.length ? await telegram(formatMessage(kept, table, process.env.MM_REF || "")) : false;
  // Only remember what actually reached Telegram, so nothing is lost while it isn't set up yet.
  await writeJson("state/sent.json", { lastExecution: executionId, sent: sent ? log : state.sent });
  return { items: snapshot.rows.length, history: past.length, signals: kept.length, sent };
}

export const POST = handleSchedule(async (metadata) => {
  console.log("hold-alerts", JSON.stringify(await run({ executionId: metadata.executionId })));
});
