"""Builds design fixtures from saved API responses. Makes no API requests."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from flipbot.config import load_settings
from flipbot.store import Store
from flipbot import market

settings = load_settings()
store = Store(settings.db_path)
out = ROOT / "design" / "fixtures"
view = market.saved_view(store, settings)
(out / "market.json").write_text(json.dumps(view))
(out / "steals.json").write_text(json.dumps(market.saved_live(store)))

class Offline:
    def get(self, endpoint, max_age=0):
        hit = store.latest(endpoint)
        if hit[0] is None and "/history" in endpoint:
            hit = store.latest("/api/items/5051001/history?since=1792775936")
        if hit[0] is None:
            raise LookupError(endpoint)
        return hit[1]

ids = [5051001, 2000001, 4010001, 2070001, 2041008, 5150000, 2040000, 5680001]
for i in ids:
    (out / f"item-{i}.json").write_text(json.dumps(market.item_stats(Offline(), i)))
    (out / f"chance-{i}.json").write_text(json.dumps(market.item_chance(Offline(), i)))
print("categories:", list(view["categories"]), "fetched_at:", view["fetched_at"])
