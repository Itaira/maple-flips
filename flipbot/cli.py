import argparse
import sys
import time

from . import analyze as an
from .api import ApiError, BudgetExceeded, Client
from .catalog import load_names
from .market import fetch_market
from .config import CATEGORY_ALIASES, load_settings
from .report import render
from .store import Store
from .web import serve


def run_scan(category, settings, store, client, include_equips=False, top=20, names=None):
    merged, deals, warnings, previous = fetch_market(client, store)
    candidates = an.analyze(merged, category, previous, include_equips)
    names = load_names(store) if names is None else names
    prices = store.latest("/api/prices")[1]
    steal_rows = an.steals(deals, prices, category, store.latest("/api/deals")[0] or time.time())
    text = render(category, an.flips(candidates, top), an.watch_list(candidates), deals,
                  names, warnings, steal_rows=steal_rows)

    settings.reports_dir.mkdir(parents=True, exist_ok=True)
    path = settings.reports_dir / f"{time.strftime('%Y-%m-%d-%H%M')}-{category}.md"
    path.write_text(text)
    return text, path


def main(argv=None):
    parser = argparse.ArgumentParser(prog="flipbot", description="Find items worth flipping.")
    commands = parser.add_subparsers(dest="command", required=True)

    scan = commands.add_parser("scan", help="scan a category once")
    watch = commands.add_parser("watch", help="scan on a schedule until stopped")
    for command in (scan, watch):
        command.add_argument("category", choices=sorted(CATEGORY_ALIASES))
        command.add_argument("--include-equips", action="store_true",
                             help="include weapons and armor when scanning all categories")
        command.add_argument("--top", type=int, default=20)
    watch.add_argument("--every", type=int, default=60, help="minutes between scans (at least 60)")
    commands.add_parser("status", help="check the key and show requests used")
    app = commands.add_parser("app", help="open the dashboard")
    app.add_argument("--port", type=int, default=8765)
    app.add_argument("--no-browser", action="store_true")

    args = parser.parse_args(argv)
    settings = load_settings()
    store = Store(settings.db_path)
    client = Client(settings, store)

    try:
        if args.command == "app":
            return serve(settings, store, client, args.port, not args.no_browser)
        if args.command == "status":
            status = client.get("/api/status")
            print(f"Key works. Latest capture: {status}")
            print(f"Requests this hour: {store.requests_in_last_hour()} of {settings.rate_limit}")
            return 0
        category = CATEGORY_ALIASES[args.category]
        while True:
            try:
                text, path = run_scan(category, settings, store, client, args.include_equips, args.top)
                print(text)
                print(f"Saved to {path}")
            except BudgetExceeded as error:
                print(error, file=sys.stderr)
                if args.command == "scan":
                    return 1
            if args.command == "scan":
                return 0
            time.sleep(max(args.every, 60) * 60)
    except ApiError as error:
        print(error, file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 0
