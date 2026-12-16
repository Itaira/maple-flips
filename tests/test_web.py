import http.client
import io
import json
import tempfile
import threading
import unittest
import urllib.error
from pathlib import Path

from flipbot.api import BudgetExceeded
from flipbot.catalog import load_icon
from flipbot.cloud import CloudApp
from flipbot.config import Settings
from flipbot.market import item_stats
from flipbot.store import Store
from flipbot.web import App, make_server

ITEMS = [{"item_id": 5051001, "listings": 5, "sold_out": 1, "total_units": 5, "min_unit_price": 70000}]
PRICES = [{"item_id": 5051001, "reference": {"unit_price": 82000, "basis": "sold", "samples": 30},
           "sold": {"day_units": 60, "median_unit_price": 80000}}]
OVERVIEW = {"movers": [], "totals": {"sales": 10, "previous_sales": 5},
            "items": [{"item_id": 5051001, "cash": False, "sales": 60, "median_unit_price": 80000,
                       "previous_sales": 50, "previous_median_unit_price": 78000,
                       "daily": [{"day": 1, "units": 50, "median_unit_price": 78000}]},
                      {"item_id": 1002000, "cash": True}]}
DEALS = [{"item_id": 5051001, "unit_price": 70000, "under_baseline": True,
          "baseline": {"unit_price": 82000, "basis": "sold", "samples": 30},
          "store": {"player_id": 1, "channel": 3, "map_id": 80002002, "owner_name": "<b>x</b>"}}]


class Response(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()


class Icons(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)

    def test_falls_back_to_the_raw_icon_and_saves_it(self):
        asked = []

        def opener(request, timeout=None):
            asked.append(request.full_url)
            if request.full_url.endswith("/icon"):
                raise urllib.error.URLError("missing")
            return Response(b"raw")

        self.assertEqual(load_icon(1702326, self.folder, opener=opener), b"raw")
        self.assertEqual(len(asked), 2)
        self.assertEqual(load_icon(1702326, self.folder, opener=opener), b"raw")
        self.assertEqual(len(asked), 2)

    def test_missing_everywhere_is_none(self):
        def opener(request, timeout=None):
            raise urllib.error.URLError("missing")

        self.assertIsNone(load_icon(1, self.folder, opener=opener))


class FakeClient:
    def __init__(self):
        self.asked = []

    def get(self, endpoint, max_age=0):
        self.asked.append(endpoint)
        if endpoint.startswith("/api/items/5051001/history"):
            return [{"hour": 3600, "seen": {"median_unit_price": 90}, "sold": {"median_unit_price": 80, "units": 2}},
                    {"hour": 7200, "seen": None, "sold": None}]
        if endpoint == "/api/items/5051001":
            def row(room, channel, sold_out):
                return {"sold_out": sold_out, "store": {"map_id": 80002000 + room, "channel": channel}}
            return {"recent_sales": {"sales": 3}, "listings": [row(7, 15, True), row(7, 15, True), row(1, 2, True), row(7, 3, False)]}
        raise BudgetExceeded("over the limit")


class ItemStats(unittest.TestCase):
    def test_counts_where_it_sold_and_keeps_hourly_prices(self):
        stats = item_stats(FakeClient(), 5051001, now=100000)
        self.assertEqual(stats["rooms"][0], {"place": "FM 7", "sold": 2, "open": 1})
        self.assertEqual(stats["channels"][0], {"place": "Ch 15", "sold": 2, "open": 0})
        self.assertEqual(stats["sold_listings"], 3)
        self.assertEqual(stats["hourly"][0], {"hour": 3600, "asked": 90, "sold": 80, "units": 2})
        self.assertEqual(stats["hourly"][1]["units"], 0)


class Web(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        root = Path(self.folder.name)
        self.settings = Settings("mm_secret_key", 6, root / "m.sqlite3", root / "r")
        self.store = Store(self.settings.db_path)
        for endpoint, data in (("/api/items", ITEMS), ("/api/prices", PRICES),
                               ("/api/market/overview", OVERVIEW), ("/api/deals", DEALS)):
            self.store.put_cache(endpoint, data)
        self.store.put_cache("names:MCW", {"5051001": "SP Reset Scroll"})
        self.app = App(self.settings, self.store, client=FakeClient())
        self.server = make_server(self.app, 0)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def get(self, path, host=None, method="GET"):
        connection = http.client.HTTPConnection("127.0.0.1", self.server.server_port)
        connection.request(method, path, headers={"Host": host} if host else {})
        response = connection.getresponse()
        body = response.read()
        connection.close()
        return response.status, body

    def test_market_has_every_category(self):
        status, body = self.get("/api/market")
        data = json.loads(body)
        self.assertEqual(status, 200)
        cash = data["categories"]["cash"]
        self.assertEqual(cash["flips"][0]["name"], "SP Reset Scroll")
        self.assertEqual(cash["flips"][0]["daily"][0]["median"], 78000)
        self.assertEqual(cash["deals"][0]["room"], "FM 2")
        self.assertEqual(data["categories"]["scrolls"]["flips"], [])
        self.assertEqual(data["totals"]["previous_sales"], 5)

    def test_the_key_never_reaches_the_page(self):
        for path in ("/", "/api/market", "/api/item/5051001"):
            self.assertNotIn(b"mm_secret_key", self.get(path)[1])

    def test_item_stats_route(self):
        data = json.loads(self.get("/api/item/5051001")[1])
        self.assertEqual(data["rooms"][0]["place"], "FM 7")

    def test_chance_route(self):
        status, body = self.get("/api/chance/5051001")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)["item_id"], 5051001)
        self.assertEqual(self.get("/api/chance/x")[0], 404)

    def test_item_over_the_limit_says_so_and_is_never_cached(self):
        status, body = self.get("/api/item/99")
        self.assertEqual(status, 429)
        self.assertTrue(json.loads(body)["limit"])

    def test_steals_route_comes_from_saved_listings(self):
        status, body = self.get("/api/steals")
        data = json.loads(body)
        self.assertEqual(status, 200)
        self.assertIsNotNone(data["fetched_at"])
        self.assertEqual(set(data["categories"]), set(json.loads(self.get("/api/market")[1])["categories"]))
        self.assertEqual(set(data["categories"]["cash"]), {"steals", "deals"})
        self.assertEqual(data["categories"]["cash"]["deals"][0]["room"], "FM 2")

    def test_requests_from_other_hosts_are_refused(self):
        self.assertEqual(self.get("/api/market", host="evil.example")[0], 403)

    def test_nothing_can_force_an_update(self):
        self.assertEqual(self.get("/api/refresh", method="POST")[0], 501)

    def test_icon_comes_from_the_local_copy(self):
        icons = Path(self.folder.name) / "icons"
        icons.mkdir()
        (icons / "5051001.png").write_bytes(b"png")
        self.assertEqual(self.get("/icons/5051001.png"), (200, b"png"))

    def test_icon_path_only_accepts_item_numbers(self):
        self.assertEqual(self.get("/icons/..%2f..%2fsecret.png")[0], 404)

    def test_no_data_yet_is_not_an_error(self):
        self.store.db.execute("DELETE FROM cache")
        self.store.db.commit()
        data = json.loads(self.get("/api/market")[1])
        self.assertIsNone(data["fetched_at"])


class Cloud(unittest.TestCase):
    def test_answers_are_cached_by_the_cdn_and_errors_are_not(self):
        self.assertIn("s-maxage=10800", CloudApp.cache["market"])
        self.assertIn("s-maxage=43200", CloudApp.cache["chance"])
        self.assertIn("s-maxage=10800", CloudApp.cache["chance_thin"])
        self.assertIn("s-maxage=3600", CloudApp.cache["item"])
        # Steals refresh hourly: 2 requests an hour, which is why the flip-chance scan waits 30 minutes.
        self.assertIn("s-maxage=3300", CloudApp.cache["steals"])
        self.assertFalse(CloudApp.local)
