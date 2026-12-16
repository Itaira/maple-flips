// Shapes of the dashboard API (flipbot/web.py). Keep in sync with flipbot/market.py.
export type CategoryKey = "cash" | "scrolls" | "potions" | "projectiles" | "materials" | "weapons" | "armor" | "other" | "all";
export type Signal = "underpriced" | "wide spread" | "tight supply" | "oversupplied" | "rising" | "falling" | "low confidence";

export interface DailyPoint { day: number; median: number | null; units: number }

export interface Flip {
  item_id: number; name: string; url: string; category: string;
  buy: number; list_price: number; reference: number | null; basis: "sold" | "asked" | string;
  profit: number; roi: number; daily_profit: number;
  day_units: number; listed_units: number; days_of_supply: number | null; samples: number;
  change: number | null; trend_24h: number | null; week_trend: number | null; turnover: number | null;
  signals: Signal[]; daily: DailyPoint[];
}

export interface Deal {
  item_id: number; name: string; url: string; unit_price: number; usual: number; profit_each: number;
  units: number; channel: number | null; room: string | null; owner: string | null; store: string | null; listed_at: number;
}

export interface Steal extends Deal { avg: number; median: number; vs_avg: number; vs_usual: number; day_units: number; day_sales: number }

export interface CategoryData { flips: Flip[]; watch: Flip[]; rising: Flip[]; deals: Deal[]; steals: Steal[]; scanned: number }

export interface Market {
  fetched_at: number | null; has_key: boolean; warnings: string[];
  categories: Partial<Record<CategoryKey, CategoryData>>;
  totals: { sales: number | null; previous_sales: number | null } | null;
  activity: { hour: number; sales: number | null }[];
}

export interface Place { place: string; sold: number; open: number }
export interface ItemStats {
  item_id: number; sample?: boolean;
  hourly: { hour: number; asked: number | null; sold: number | null; units: number }[];
  recent_sales: number | null; sold_listings: number; rooms: Place[]; channels: Place[];
}

export interface Chance {
  item_id: number; sales: number; buy: number | null; buy_channel: number | null; buy_room: string | null;
  above_break_even: number | null; usual: number | null;
  sell_channel: { channel: number; sales: number; median?: number; sellers?: number } | null;
  profit: number | null; at: number; // `at`: when this browser got it (ms)
}

/** /api/steals: fresh steals and live deals, refreshed hourly (flipbot/market.py build_live). */
export interface LiveFeed { fetched_at: number | null; categories: Partial<Record<CategoryKey, { steals: Steal[]; deals: Deal[] }>> }
