import tempfile
import unittest
from pathlib import Path

from flipbot.cli import run_scan
from flipbot.config import Settings
from flipbot.store import Store

DATA = {
    "/api/items": [{"item_id": 2040001, "min_unit_price": 800, "total_units": 20},
                   {"item_id": 2000005, "min_unit_price": 100, "total_units": 20},
                   {"item_id": 1002000, "min_unit_price": 100, "total_units": 20}],
    "/api/prices": [{"item_id": 2040001, "reference": {"unit_price": 1000, "basis": "sold", "samples": 30},
                     "sold": {"day_units": 50}},
                    {"item_id": 2000005, "reference": {"unit_price": 200, "basis": "sold", "samples": 30},
                     "sold": {"day_units": 50}}],
    "/api/market/overview": {"movers": [], "items": [{"item_id": 1002000, "cash": True}]},
    "/api/deals": [{"item_id": 2040001, "under_baseline": True, "unit_price": 800,
                    "baseline": {"unit_price": 1000, "basis": "sold", "samples": 30}, "store": {"channel": 2, "owner_name": "Someone"}}],
}


class FakeClient:
    def get(self, endpoint, max_age=0):
        return DATA[endpoint]


class Scan(unittest.TestCase):
    def test_writes_a_report_for_the_chosen_category(self):
        store = Store(":memory:")
        with tempfile.TemporaryDirectory() as folder:
            settings = Settings("k", 6, Path(":memory:"), Path(folder))
            text, path = run_scan("scrolls", settings, store, FakeClient(),
                                  names={2040001: "Dark Scroll"})
            self.assertTrue(path.exists())
        self.assertIn("Dark Scroll", text)
        self.assertNotIn("Item #2000005", text)
        self.assertIn("seller Someone", text)
        self.assertIn("ch 2", text)
        self.assertIn("Prices from [maplestory.market]", text)
        self.assertEqual(store.db.execute("SELECT COUNT(*) FROM snapshots").fetchone()[0], 3)

    def test_bad_format_warns_and_keeps_no_snapshot(self):
        store = Store(":memory:")

        class Empty:
            def get(self, endpoint, max_age=0):
                return {}

        with tempfile.TemporaryDirectory() as folder:
            settings = Settings("k", 6, Path(":memory:"), Path(folder))
            text, _ = run_scan("scrolls", settings, store, Empty(), names={})
        self.assertIn("Warning", text)
        self.assertEqual(store.db.execute("SELECT COUNT(*) FROM snapshots").fetchone()[0], 0)
