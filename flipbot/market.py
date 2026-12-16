import collections
import time
from dataclasses import asdict

from . import analyze as an
from .catalog import load_names
from .config import BASE_URL

FRESH_FOR = 55 * 60  # the site rescans stores about once an hour
SNAPSHOT_EVERY = 30 * 60
HISTORY_DAYS = 7
ENDPOINTS = ("/api/items", "/api/prices", "/api/market/overview", "/api/deals")
CATEGORIES = ("cash", "scrolls", "potions", "projectiles", "materials", "weapons", "armor", "other", "all")


def fetch_market(client, store):
    """Gets fresh data, reusing what's recent, and records a snapshot for the 24-hour trend."""
    items, prices, overview, deals = [client.get(e, max_age=FRESH_FOR) for e in ENDPOINTS]
    merged = an.merge(items, prices, overview)
    warnings = an.schema_warnings(merged)
    previous = store.reference_a_day_ago()
    last = store.last_snapshot_at()
    if not warnings and (last is None or time.time() - last >= SNAPSHOT_EVERY):
        store.add_snapshot(merged)
    return merged, deals, warnings, previous


def _row(candidate, names):
    row = asdict(candidate)
    row["name"] = names.get(candidate.item_id) or f"Item #{candidate.item_id}"
    row["url"] = f"{BASE_URL}/items/{candidate.item_id}"
    return row


def _named(rows, names):
    for row in rows:
        row["name"] = names.get(row["item_id"]) or f"Item #{row['item_id']}"
        row["url"] = f"{BASE_URL}/items/{row['item_id']}"
    return rows


def build_view(merged, deals, prices, overview, warnings, previous, names, fetched_at):
    """Everything the dashboard shows, for every category at once."""
    categories = {}
    for category in CATEGORIES:
        candidates = an.analyze(merged, category, previous)
        deal_rows = _named(an.top_deals(deals, category), names)
        categories[category] = {
            "flips": [_row(c, names) for c in an.flips(candidates, top=len(candidates))],
            "watch": [_row(c, names) for c in an.watch_list(candidates, top=12)],
            "rising": [_row(c, names) for c in an.rising(candidates)],
            "deals": deal_rows,
            # The dashboard gets steals from the hourly /api/steals; these are the fallback.
            "steals": _named(an.steals(deals, prices, category, fetched_at, limit=15), names),
            "scanned": len(candidates),
        }
    overview = overview if isinstance(overview, dict) else {}
    totals = overview.get("totals") or {}
    return {
        "fetched_at": fetched_at,
        "warnings": warnings,
        "categories": categories,
        "totals": {"sales": totals.get("sales"), "previous_sales": totals.get("previous_sales")} if totals else None,
        "activity": [{"hour": a.get("hour"), "sales": a.get("sales")} for a in overview.get("activity") or []],
    }


def saved_view(store, settings):
    """The dashboard's data from saved responses. Makes no API requests."""
    saved = {e: store.latest(e) for e in ENDPOINTS}
    fetched = [at for at, _ in saved.values() if at]
    if len(fetched) < len(ENDPOINTS):
        return {"fetched_at": None, "has_key": bool(settings.api_key), "warnings": [], "categories": {},
                "totals": None, "activity": []}
    items, prices, overview, deals = [saved[e][1] for e in ENDPOINTS]
    merged = an.merge(items, prices, overview)
    view = build_view(merged, deals, prices, overview, an.schema_warnings(merged), store.reference_a_day_ago(),
                      load_names(store), max(fetched))
    view["has_key"] = True
    return view


def fresh_view(client, store, settings):
    """The dashboard's data straight from the API, for a host with no saved state."""
    merged, deals, warnings, previous = fetch_market(client, store)
    overview = store.latest("/api/market/overview")[1]
    prices = store.latest("/api/prices")[1]
    view = build_view(merged, deals, prices, overview, warnings, previous, load_names(store), time.time())
    view["has_key"] = bool(settings.api_key)
    return view


def build_live(deals, prices, names, fetched_at):
    """Fresh steals and live deals for every category, from the newest listings."""
    return {
        "fetched_at": fetched_at,
        "categories": {c: {"steals": _named(an.steals(deals, prices, c, fetched_at), names),
                           "deals": _named(an.top_deals(deals, c), names)} for c in CATEGORIES},
    }


def saved_live(store):
    """Steals and deals from saved responses. Makes no API requests."""
    deals_at, deals = store.latest("/api/deals")
    prices_at, prices = store.latest("/api/prices")
    if deals_at is None or prices_at is None:
        return {"fetched_at": None, "categories": {}}
    return build_live(deals, prices, load_names(store), deals_at)


def fresh_live(client, store):
    """Steals and deals straight from the API. Costs two requests (/api/deals, /api/prices) when not cached."""
    deals = client.get("/api/deals", max_age=FRESH_FOR)
    prices = client.get("/api/prices", max_age=FRESH_FOR)
    return build_live(deals, prices, load_names(store), time.time())


def _room_label(map_id):
    return an.room_name(map_id) or "Elsewhere"


def _places(rows, label):
    sold, open_now = collections.Counter(), collections.Counter()
    for row in rows:
        place = label(row.get("store") or {})
        if place is not None:
            (sold if row.get("sold_out") else open_now)[place] += 1
    return [{"place": place, "sold": count, "open": open_now[place]} for place, count in sold.most_common()]


def item_chance(client, item_id):
    """One item's flip chance and where to trade it. Costs one API request."""
    return {"item_id": item_id, **an.flip_chance(client.get(f"/api/items/{item_id}", max_age=FRESH_FOR))}


def item_stats(client, item_id, now=None):
    """One item's hourly prices and where it sells. Costs two API requests."""
    since = int((time.time() if now is None else now) - HISTORY_DAYS * 86400)
    detail = client.get(f"/api/items/{item_id}", max_age=FRESH_FOR)
    history = client.get(f"/api/items/{item_id}/history?since={since // 3600 * 3600}", max_age=FRESH_FOR)
    listings = detail.get("listings") or []
    hourly = []
    for bucket in history:
        seen, sold = bucket.get("seen") or {}, bucket.get("sold") or {}
        hourly.append({
            "hour": bucket.get("hour"),
            "asked": seen.get("median_unit_price"),
            "sold": sold.get("median_unit_price"),
            "units": sold.get("units") or 0,
        })
    return {
        "item_id": item_id,
        "hourly": hourly,
        "recent_sales": detail.get("recent_sales"),
        "sold_listings": sum(1 for row in listings if row.get("sold_out")),
        "rooms": _places(listings, lambda store: _room_label(store.get("map_id"))),
        "channels": _places(listings, lambda store: f"Ch {store['channel']}" if store.get("channel") else None),
    }
