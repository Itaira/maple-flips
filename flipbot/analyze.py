import collections
import statistics
from dataclasses import dataclass, field

from .config import FM_FEE

MIN_DAY_UNITS = 3       # fewer sold per day than this and the price isn't trustworthy
MIN_SAMPLES = 5         # the site itself calls under 5 samples "low" confidence
MARKET_SHARE = 0.2      # the share of an item's daily sales we assume one flipper can win
FALLING = -0.095        # anything that displays as down 10%
RISING = 0.10
UNDERPRICED = 0.80      # the site's own "deal" line: 80% or less of the established price
GOOD_ROI = 0.10
TIGHT_SUPPLY_DAYS = 1
OVERSUPPLY_DAYS = 7
FALLING_PENALTY = 0.5
MIN_COMPARE_SALES = 5   # sales needed on both days to compare medians
MIN_TREND_DAYS = 4      # days with real sales needed to call a week's trend
MIN_CHANNEL_SALES = 3   # sales needed before a channel's price means anything
MIN_CHANNEL_SELLERS = 2 # one seller's high price says more about the seller than the channel
TOP_SELLER_SHARE = 0.6


def category_of(item_id, cash=False):
    """The site's own item grouping."""
    if cash:
        return "cash"
    group = item_id // 10000
    if 130 <= group < 180:
        return "weapons"
    if 100 <= group < 130:
        return "armor"
    if 200 <= group < 203:
        return "potions"
    if 204 <= group < 205:
        return "scrolls"
    if group in (206, 207, 233):
        return "projectiles"
    if 400 <= group < 500:
        return "materials"
    if 500 <= group < 600:
        return "cash"
    return "other"


def _rows(payload, *keys):
    if isinstance(payload, list):
        return payload
    if isinstance(payload, dict):
        for key in keys:
            if isinstance(payload.get(key), list):
                return payload[key]
    return []


@dataclass
class Candidate:
    item_id: int
    category: str
    buy: float | None
    reference: float | None
    list_price: float | None
    basis: str | None
    samples: int
    day_units: float
    listed_units: float | None
    change: float | None
    trend_24h: float | None
    profit: float | None = None
    roi: float | None = None
    days_of_supply: float | None = None
    daily_profit: float = 0.0
    signals: list = field(default_factory=list)
    daily: list = field(default_factory=list)
    week_trend: float | None = None
    turnover: float | None = None


def merge(items, prices, overview):
    """Joins the API's three views into one row per item, for the local snapshot."""
    price_by_id = {r["item_id"]: r for r in _rows(prices, "prices", "items") if "item_id" in r}
    change_by_id = {}
    day_by_id = {}
    if isinstance(overview, dict):
        for row in overview.get("movers") or []:
            if "item_id" in row and row.get("change") is not None:
                change_by_id[row["item_id"]] = row["change"]
        day_by_id = {r["item_id"]: r for r in overview.get("items") or [] if "item_id" in r}

    merged = []
    for row in _rows(items, "items"):
        if "item_id" not in row:
            continue
        item_id = row["item_id"]
        price = price_by_id.get(item_id, {})
        reference = price.get("reference") or {}
        sold = price.get("sold") or {}
        day = day_by_id.get(item_id, {})
        change = change_by_id.get(item_id)
        if (change is None and day.get("median_unit_price") and day.get("previous_median_unit_price")
                and (day.get("sales") or 0) >= MIN_COMPARE_SALES
                and (day.get("previous_sales") or 0) >= MIN_COMPARE_SALES):
            change = day["median_unit_price"] / day["previous_median_unit_price"] - 1
        merged.append({
            "item_id": item_id,
            "cash": bool(day.get("cash")),
            "buy": row.get("min_unit_price"),
            "reference": reference.get("unit_price"),
            "list_price": _list_price(reference.get("unit_price"), sold.get("median_unit_price"),
                                      day.get("median_unit_price") if (day.get("sales") or 0) >= MIN_DAY_UNITS else None),
            "basis": reference.get("basis"),
            "samples": reference.get("samples") or 0,
            "day_units": sold.get("day_units") or 0,
            "listed_units": row.get("total_units"),
            "daily": [{"day": d.get("day"), "median": d.get("median_unit_price"), "units": d.get("units")}
                      for d in day.get("daily") or []],
            "change": change,
        })
    return merged


def _list_price(*prices):
    """The lowest of the recent price figures: an average can be pulled up by a few big sales."""
    known = [p for p in prices if p]
    return min(known) if known else None


def schema_warnings(merged):
    """Says so when the API's fields aren't the ones this code expects."""
    if not merged:
        return ["The API returned no items. Its response format may differ from what this code expects."]
    total = len(merged)
    warnings = []
    for name, label in (("buy", "cheapest price"), ("reference", "established price"),
                        ("listed_units", "units for sale")):
        missing = sum(1 for row in merged if row[name] is None)
        if missing / total > 0.5:
            warnings.append(f"{missing} of {total} items have no {label}. Results may be unreliable.")
    if not any(row["day_units"] for row in merged):
        warnings.append("No item has any daily sales. The API's format may differ from what this code expects.")
    if not any(row["cash"] for row in merged):
        warnings.append("No item is marked as NX, so NX equips may be counted as armor or weapons.")
    return warnings


def analyze(merged, category, previous_reference=None, include_equips=False, share=MARKET_SHARE):
    previous_reference = previous_reference or {}
    candidates = []
    for row in merged:
        item_category = category_of(row["item_id"], row["cash"])
        if category != "all" and item_category != category:
            continue
        # A median across all rolls says little about one weapon or armor piece.
        if item_category in ("weapons", "armor") and not include_equips and category == "all":
            continue
        candidates.append(_score(row, item_category, previous_reference, share))
    return sorted(candidates, key=lambda c: c.daily_profit, reverse=True)


def _score(row, category, previous_reference, share):
    buy, reference, list_price = row["buy"], row["reference"], row["list_price"]
    previous = previous_reference.get(row["item_id"])
    candidate = Candidate(
        item_id=row["item_id"], category=category, buy=buy, reference=reference, list_price=list_price,
        basis=row["basis"], samples=row["samples"], day_units=row["day_units"],
        listed_units=row["listed_units"], change=row["change"],
        trend_24h=reference / previous - 1 if reference and previous else None,
        daily=row.get("daily", []), week_trend=week_trend(row.get("daily", [])),
    )
    if candidate.listed_units is not None and candidate.day_units > 0:
        candidate.days_of_supply = candidate.listed_units / candidate.day_units
        candidate.turnover = candidate.day_units / (candidate.day_units + candidate.listed_units)

    liquid = candidate.day_units >= MIN_DAY_UNITS
    trusted = candidate.samples >= MIN_SAMPLES and candidate.basis == "sold"
    moves = [m for m in (candidate.change, candidate.trend_24h) if m is not None]
    falling = any(m <= FALLING for m in moves)
    rising = bool(moves) and not falling and any(m >= RISING for m in moves)

    if buy and list_price:
        candidate.profit = list_price * (1 - FM_FEE) - buy
        candidate.roi = candidate.profit / buy

    if liquid and trusted and candidate.profit is not None and candidate.profit > 0:
        candidate.daily_profit = candidate.profit * candidate.day_units * share
        if falling:
            candidate.daily_profit *= FALLING_PENALTY
        if buy <= list_price * UNDERPRICED:
            candidate.signals.append("underpriced")
        if candidate.roi >= GOOD_ROI:
            candidate.signals.append("wide spread")
    if liquid and candidate.days_of_supply is not None:
        if candidate.days_of_supply < TIGHT_SUPPLY_DAYS:
            candidate.signals.append("tight supply")
        if candidate.days_of_supply > OVERSUPPLY_DAYS:
            candidate.signals.append("oversupplied")
    if liquid and rising:
        candidate.signals.append("rising")
    if falling:
        candidate.signals.append("falling")
    if not trusted:
        candidate.signals.append("low confidence")
    return candidate


def top_deals(deals, category, limit=15):
    """Trustworthy listings under their usual price, best first, one row per seller and price."""
    grouped = {}
    for deal in deals if isinstance(deals, list) else []:
        baseline = deal.get("baseline") or {}
        cash = bool((deal.get("equip") or {}).get("cash"))
        # Weapons and armor compare across rolls here, so a "deal" on one may not be one.
        if (not deal.get("under_baseline") or "item_id" not in deal or baseline.get("basis") != "sold"
                or (baseline.get("samples") or 0) < MIN_SAMPLES or not deal.get("unit_price")):
            continue
        item_category = category_of(deal["item_id"], cash)
        if item_category in ("weapons", "armor") or (category != "all" and item_category != category):
            continue
        store = deal.get("store") or {}
        key = (deal["item_id"], store.get("player_id"), store.get("channel"), deal["unit_price"])
        units = (deal.get("quantity") or 1) * (deal.get("per_bundle") or 1)
        if key in grouped:
            grouped[key]["units"] += units
            continue
        grouped[key] = {
            "item_id": deal["item_id"],
            "unit_price": deal["unit_price"],
            "usual": baseline["unit_price"],
            "profit_each": baseline["unit_price"] * (1 - FM_FEE) - deal["unit_price"],
            "units": units,
            "channel": store.get("channel"),
            "room": room_name(store.get("map_id")),
            "owner": store.get("owner_name"),
            "store": store.get("name"),
            "listed_at": deal.get("listed_at"),
        }
    rows = sorted(grouped.values(), key=lambda d: d["profit_each"], reverse=True)
    return rows[:limit]


STEAL_HOURS = 6          # how recent a listing must be
STEAL_DAY_UNITS = 10     # traffic: units sold per day
STEAL_BUYERS = 5         # separate sales per day, so a single bulk buyer can't fake demand
STEAL_SALES = 10         # sales behind the average
STEAL_MIN_PROFIT = 1000  # mesos across the seller's units, so penny items don't crowd the list
STEAL_LIMIT = 100        # a safety cap; 15 used to hide most of them (89 qualified on 2026-11-02)


def steals(deals, prices, category, now, limit=STEAL_LIMIT):
    """Recent listings on busy items, furthest below their usual price. One row per item."""
    price_by_id = {r["item_id"]: r for r in _rows(prices, "prices", "items") if "item_id" in r}
    by_item = collections.defaultdict(list)
    for deal in deals if isinstance(deals, list) else []:
        if (deal.get("sold_out") or "item_id" not in deal or not deal.get("unit_price")
                or now - (deal.get("listed_at") or 0) > STEAL_HOURS * 3600):
            continue
        item_category = category_of(deal["item_id"], bool((deal.get("equip") or {}).get("cash")))
        # Weapons and armor compare across rolls, so a "steal" on one may not be one.
        if item_category in ("weapons", "armor") or (category != "all" and item_category != category):
            continue
        by_item[deal["item_id"]].append(deal)

    rows = []
    for item_id, listings in by_item.items():
        price = price_by_id.get(item_id) or {}
        sold, seen = price.get("sold") or {}, price.get("seen") or {}
        if ((sold.get("day_units") or 0) < STEAL_DAY_UNITS or (sold.get("day_sales") or 0) < STEAL_BUYERS
                or (sold.get("sales") or 0) < STEAL_SALES):
            continue
        # An average can be pulled up by a few big sales, and current asking prices show it.
        usual = _list_price(sold.get("avg_unit_price"), sold.get("median_unit_price"), seen.get("p25_unit_price"))
        best = min(listings, key=lambda d: (d["unit_price"], -(d.get("listed_at") or 0)))
        store = best.get("store") or {}
        units = sum((d.get("quantity") or 1) * (d.get("per_bundle") or 1) for d in listings
                    if d["unit_price"] == best["unit_price"] and (d.get("store") or {}).get("player_id") == store.get("player_id"))
        profit = usual * (1 - FM_FEE) - best["unit_price"] if usual else 0
        if profit * units < STEAL_MIN_PROFIT:
            continue
        rows.append({
            "item_id": item_id,
            "unit_price": best["unit_price"],
            "avg": sold.get("avg_unit_price"),
            "median": sold.get("median_unit_price"),
            "usual": usual,
            "vs_avg": best["unit_price"] / sold["avg_unit_price"] - 1 if sold.get("avg_unit_price") else None,
            "vs_usual": best["unit_price"] / usual - 1,
            "profit_each": profit,
            "units": units,
            "day_units": sold.get("day_units"),
            "day_sales": sold.get("day_sales"),
            "channel": store.get("channel"),
            "room": room_name(store.get("map_id")),
            "owner": store.get("owner_name"),
            "store": store.get("name"),
            "listed_at": best.get("listed_at"),
        })
    rows.sort(key=lambda r: r["vs_usual"])
    return rows[:limit]


def week_trend(daily):
    """The later half of the week's daily medians against the earlier half, so one odd day can't decide it."""
    medians = [d["median"] for d in daily if d.get("median") and (d.get("units") or 0) >= MIN_DAY_UNITS]
    if len(medians) < MIN_TREND_DAYS:
        return None
    middle = len(medians) // 2
    return statistics.median(medians[middle:]) / statistics.median(medians[:middle]) - 1


def rising(candidates, top=48):
    """Items climbing over the week that sell often enough to flip, biggest markets first."""
    rows = [c for c in candidates
            if c.week_trend is not None and c.week_trend >= RISING and c.day_units >= MIN_DAY_UNITS
            and c.category not in ("weapons", "armor") and "falling" not in c.signals]
    return sorted(rows, key=lambda c: c.day_units * (c.list_price or 0), reverse=True)[:top]


def _sell_channel(sold):
    """The highest-priced channel backed by several sellers, if there is one above the usual price."""
    by_channel = collections.defaultdict(list)
    for row in sold:
        channel = (row.get("store") or {}).get("channel")
        if channel:
            by_channel[channel].append(row)
    best = None
    for channel, rows in by_channel.items():
        sellers = collections.Counter((r.get("store") or {}).get("player_id") for r in rows)
        if (len(rows) < MIN_CHANNEL_SALES or len(sellers) < MIN_CHANNEL_SELLERS
                or max(sellers.values()) / len(rows) > TOP_SELLER_SHARE):
            continue
        price = statistics.median(r["unit_price"] for r in rows)
        if best is None or price > best["price"]:
            best = {"channel": channel, "price": price, "sales": len(rows), "sellers": len(sellers)}
    usual = statistics.median(r["unit_price"] for r in sold)
    return best if best and best["price"] > usual else None


def flip_chance(detail):
    """Where to trade one item, and the share of its visible sales above break-even on the cheapest listing.

    Multiply that share by the market's turnover for the flip chance. The count of visible sold listings
    can't stand in for turnover: it swung from 364 to 15 within hours for one item.
    """
    priced = [r for r in detail.get("listings") or [] if r.get("unit_price")]
    sold = [r for r in priced if r.get("sold_out")]
    open_now = [r for r in priced if not r.get("sold_out")]
    result = {"sales": len(sold), "buy": None, "buy_channel": None, "buy_room": None,
              "above_break_even": None, "usual": None, "sell_channel": None, "profit": None}
    if not open_now or len(sold) < MIN_SAMPLES:
        return result
    cheapest = min(open_now, key=lambda r: r["unit_price"])
    buy = cheapest["unit_price"]
    store = cheapest.get("store") or {}
    above = sum(r["unit_price"] * (1 - FM_FEE) > buy for r in sold) / len(sold)
    usual = statistics.median(r["unit_price"] for r in sold)
    channel = _sell_channel(sold)
    result.update(
        buy=buy, buy_channel=store.get("channel"), buy_room=room_name(store.get("map_id")),
        above_break_even=above, usual=usual, sell_channel=channel,
        profit=(channel["price"] if channel else usual) * (1 - FM_FEE) - buy,
    )
    return result


def room_name(map_id):
    if map_id and 80002000 < map_id < 80002100:
        return f"FM {map_id - 80002000}"
    return "FM entrance" if map_id == 80002000 else None


def flips(candidates, top=20):
    return [c for c in candidates if c.daily_profit > 0][:top]


def watch_list(candidates, top=10):
    """Worth watching but not a flip yet: demand is moving ahead of the price."""
    wanted = {"rising", "tight supply"}
    rows = [c for c in candidates
            if c.daily_profit == 0 and wanted & set(c.signals) and "falling" not in c.signals]
    return sorted(rows, key=lambda c: c.day_units * (c.list_price or 0), reverse=True)[:top]
