import threading
from pathlib import Path
from tempfile import gettempdir

from .api import Client
from .catalog import DEFAULT_VERSION, load_icon
from .config import load_settings
from .market import fresh_live, fresh_view, item_chance, item_stats
from .store import Store

HOUR = 3600


class CloudApp:
    """The dashboard on Vercel. It keeps nothing: the CDN holds each answer, so visits cost no API requests."""

    local = False
    cache = {
        "page": "public, max-age=0, s-maxage=300",
        # An update every 3 hours costs about 1.3 of the key's 6 requests an hour.
        "market": f"public, max-age=0, s-maxage={3 * HOUR}, stale-while-revalidate={24 * HOUR}",
        # Fresh steals and live deals: hourly, matching the site's store rescans. Costs 2 requests an hour.
        "steals": f"public, max-age=0, s-maxage={HOUR - 5 * 60}, stale-while-revalidate={HOUR}",
        # With steals hourly, the page scans one rising item every 30 minutes (2 requests an hour), so the key's
        # 6 an hour average out at about 5.3. Too few sales is worth retrying sooner.
        "chance": f"public, max-age=0, s-maxage={12 * HOUR}",
        "chance_thin": f"public, max-age=0, s-maxage={3 * HOUR}",
        "item": f"public, max-age=0, s-maxage={HOUR}, stale-while-revalidate={HOUR}",
        "icon": f"public, max-age={24 * HOUR}, s-maxage={7 * 24 * HOUR}",
    }

    def __init__(self):
        self.settings = load_settings()
        self.store = Store(":memory:")
        self.client = Client(self.settings, self.store)
        self.lock = threading.RLock()
        self.icons = Path(gettempdir()) / "maple-icons"

    def market(self):
        with self.lock:
            return fresh_view(self.client, self.store, self.settings)

    def steals(self):
        with self.lock:
            return fresh_live(self.client, self.store)

    def item(self, item_id):
        with self.lock:
            return item_stats(self.client, item_id)

    def chance(self, item_id):
        with self.lock:
            return item_chance(self.client, item_id)

    def icon(self, item_id):
        return load_icon(item_id, self.icons, DEFAULT_VERSION)
