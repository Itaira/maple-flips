import time

from .analyze import top_deals
from .config import BASE_URL


def _mesos(value):
    if value is None:
        return "-"
    return f"{value / 1_000_000:.1f}m" if abs(value) >= 1_000_000 else f"{value:,.0f}"


def _percent(value):
    return "-" if value is None else f"{value:+.0%}"


def _days(value):
    return "-" if value is None else f"{value:.1f}d"


def _name(candidate, names):
    return names.get(candidate.item_id) or f"Item #{candidate.item_id}"


def _table(rows, names):
    lines = [
        "| Item | Cheapest now | List at | Profit each | ROI | Sold/day | Supply | Trend | Est. profit/day | Signals |",
        "|---|---|---|---|---|---|---|---|---|---|",
    ]
    for c in rows:
        trend = c.change if c.change is not None else c.trend_24h
        lines.append(
            f"| [{_name(c, names)}]({BASE_URL}/items/{c.item_id}) | {_mesos(c.buy)} | {_mesos(c.list_price)} "
            f"| {_mesos(c.profit)} | {_percent(c.roi)} | {c.day_units:.0f} | {_days(c.days_of_supply)} "
            f"| {_percent(trend)} | {_mesos(c.daily_profit)} | {', '.join(c.signals)} |"
        )
    return lines


def _deal_lines(deals, category, names):
    lines = []
    for deal in top_deals(deals, category):
        item = names.get(deal["item_id"]) or f"Item #{deal['item_id']}"
        units = f" x{deal['units']}" if deal["units"] > 1 else ""
        lines.append(
            f"- {item}{units}: {_mesos(deal['unit_price'])} (usual {_mesos(deal['usual'])}), "
            f"ch {deal['channel'] or '?'}, {deal['room'] or 'room unknown'}, seller {deal['owner'] or '?'}"
        )
    return lines


def _steal_lines(rows, names):
    lines = [
        "| Item | Listed at | Usual | vs avg | vs usual | Flip each | Units | Sold/day (sales) | Where | Listed |",
        "|---|---|---|---|---|---|---|---|---|---|",
    ]
    for r in rows:
        item = names.get(r["item_id"]) or f"Item #{r['item_id']}"
        where = ", ".join(str(x) for x in (f"ch {r['channel']}" if r["channel"] else None, r["room"], r["owner"]) if x)
        listed = time.strftime("%H:%M", time.localtime(r["listed_at"])) if r["listed_at"] else "-"
        lines.append(
            f"| [{item}]({BASE_URL}/items/{r['item_id']}) | {_mesos(r['unit_price'])} | {_mesos(r['usual'])} "
            f"| {_percent(r['vs_avg'])} | {_percent(r['vs_usual'])} | {_mesos(r['profit_each'])} | {r['units']} "
            f"| {r['day_units']:,.0f} ({r['day_sales']:,.0f}) | {where} | {listed} |"
        )
    return lines


def render(category, flip_rows, watch_rows, deals, names, warnings, now=None, steal_rows=()):
    stamp = time.strftime("%Y-%m-%d %H:%M", time.localtime(now))
    lines = [f"# Flip scan: {category}, {stamp}", ""]
    if warnings:
        lines += [f"**Warning:** {w}" for w in warnings] + [""]
    lines += ["## Best flips", ""]
    lines += _table(flip_rows, names) if flip_rows else ["Nothing clears the filters right now."]
    lines += ["", "## Fresh steals", ""]
    lines += _steal_lines(steal_rows, names) if steal_rows else ["No recent listing on a busy item is far under its usual price."]
    lines += ["", "## Worth watching", ""]
    lines += _table(watch_rows, names) if watch_rows else ["Nothing stands out."]
    deal_lines = _deal_lines(deals, category, names)
    lines += ["", "## Live deals", ""]
    lines += deal_lines if deal_lines else ["None in this category."]
    lines += [
        "",
        "Profit includes the 3% Free Market fee. List at is the lowest of the 3-day average, 3-day median and 24-hour median sale. "
        "Est. profit/day assumes you win 20% of daily sales. Stores are scanned about hourly, so a price may be gone.",
        "",
        "Fresh steals are listings from the last 6 hours on items selling at least 10 units a day across 5 or more sales. "
        "Usual is the lowest of the average sale, median sale and the 25th-percentile asking price.",
        "",
        f"Prices from [maplestory.market]({BASE_URL}).",
    ]
    return "\n".join(lines) + "\n"
