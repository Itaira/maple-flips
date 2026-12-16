// Talks to the dashboard backend. Every call here is budget-aware: the API key allows 6 requests an hour,
// market updates use ~4 every 3 hours, fresh steals 2 an hour, and the flip-chance scan at most 1 every 30 minutes.
import type { Board, Chance, Flip, ItemStats, LiveFeed, Market } from "./types";

export class LimitError extends Error { limit = true; }

export async function fetchMarket(): Promise<Market> {
  const res = await fetch("/api/market");
  const body = await res.json();
  if (!res.ok) throw body.limit ? new LimitError("The API's hourly limit is used up, so prices will update shortly.") : new Error(body.error || "Couldn't load the data.");
  return body;
}

/** Fresh steals and live deals, CDN-cached for an hour (2 API requests an hour). Null when unavailable: the page then
 *  keeps the market's own (older) steals and deals. */
export async function fetchLive(): Promise<LiveFeed | null> {
  try {
    const res = await fetch("/api/steals");
    if (!res.ok) return null;
    const body: LiveFeed = await res.json();
    return body.fetched_at ? body : null;
  } catch { return null; }
}

/** Costs 2 API requests on a cache miss. Throws LimitError when over the hourly limit. */
export async function fetchItem(itemId: number): Promise<ItemStats> {
  const res = await fetch(`/api/item/${itemId}`);
  const body = await res.json();
  if (!res.ok) throw body.limit ? new LimitError("Hourly prices and best places aren't available right now because the API's hourly limit is used up. Try again in a while.") : new Error(body.error || "Couldn't load hourly prices and best places.");
  return body;
}

/** The Hold ideas board. Costs no API requests: the scheduled job builds it every 6 hours. */
export async function fetchHolds(): Promise<Board> {
  const res = await fetch("/api/holds");
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status === 404 && body.error ? body.error : "Hold ideas are only on the hosted site, and they didn't load.");
  return body;
}

export const iconUrl = (id: number) => `/icons/${id}.png`;

const SCAN_GAP = 30 * 60 * 1000; // 2 an hour, leaving room for the hourly steals feed
const CHANCE_FOR = 12 * 3600 * 1000;
const THIN_FOR = 3 * 3600 * 1000;
const fresh = (c?: Chance) => !!c && Date.now() - c.at < (c.above_break_even === null ? THIN_FOR : CHANCE_FOR);

function read<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }

/**
 * Walks rising items one at a time (1 API request each, CDN-cached 12h), at most one uncached request per 30 minutes
 * across all open tabs (shared via localStorage). Same behaviour as the pre-redesign page; uses the same storage keys.
 */
export class ChanceScanner {
  chances: Record<number, Chance> = read("chances", {});
  private scanAfter = Number(read("scanAfter", 0)) || 0;
  private timer: number | undefined;
  private queue: () => Flip[] = () => [];
  constructor(private onUpdate: (chances: Record<number, Chance>) => void) {}

  /** `queue` returns items to scan in priority order (current category's rising first, then all). */
  start(queue: () => Flip[]) { this.queue = queue; this.tick(); }
  stop() { clearTimeout(this.timer); }
  get scannedCount() { return Object.keys(this.chances).length; }

  private schedule(ms: number) { clearTimeout(this.timer); this.timer = window.setTimeout(() => this.tick(), ms); }

  private async tick() {
    this.scanAfter = Math.max(this.scanAfter, Number(read("scanAfter", 0)) || 0);
    const wait = this.scanAfter - Date.now();
    if (wait > 0) return this.schedule(wait);
    const next = this.queue().find(r => !fresh(this.chances[r.item_id]));
    if (!next) return this.schedule(SCAN_GAP);
    try {
      const res = await fetch(`/api/chance/${next.item_id}`);
      if (res.ok) {
        this.chances[next.item_id] = { ...(await res.json()), at: Date.now() };
        if (res.headers.get("x-vercel-cache") !== "HIT") this.scanAfter = Date.now() + SCAN_GAP;
      } else this.scanAfter = Date.now() + SCAN_GAP;
    } catch { this.scanAfter = Date.now() + SCAN_GAP; }
    write("chances", this.chances); write("scanAfter", this.scanAfter);
    this.onUpdate(this.chances);
    this.schedule(Math.max(this.scanAfter - Date.now(), 1000));
  }
}

/** Favourites / watchlist, stored per browser. */
export const favourites = {
  all: (): number[] => read("favourites", []),
  has: (id: number) => favourites.all().includes(id),
  toggle(id: number) { const s = new Set(favourites.all()); s.has(id) ? s.delete(id) : s.add(id); write("favourites", [...s]); return s.has(id); },
};
export const prefs = { get: <T>(k: string, d: T) => read<T>("pref:" + k, d), set: (k: string, v: unknown) => write("pref:" + k, v) };
