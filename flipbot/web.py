import json
import re
import threading
import time
import traceback
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from .api import ApiError, BudgetExceeded
from .catalog import DEFAULT_VERSION, load_icon
from .market import fetch_market, item_chance, item_stats, saved_live, saved_view

STATIC = Path(__file__).parent / "static"
ICON_PATH = re.compile(r"^/icons/(\d{1,9})\.png$")
ITEM_PATH = re.compile(r"^/api/item/(\d{1,9})$")
CHANCE_PATH = re.compile(r"^/api/chance/(\d{1,9})$")
HOURLY = 60 * 60


class App:
    """The dashboard on this computer, with saved data and an hourly refresh."""

    local = True
    cache = {}

    def __init__(self, settings, store, client):
        self.settings = settings
        self.store = store
        self.client = client
        self.lock = threading.RLock()  # one SQLite connection, shared across threads
        self.icons = settings.db_path.parent / "icons"

    def market(self):
        with self.lock:
            return saved_view(self.store, self.settings)

    def steals(self):
        with self.lock:
            return saved_live(self.store)

    def item(self, item_id):
        with self.lock:
            return item_stats(self.client, item_id)

    def chance(self, item_id):
        with self.lock:
            return item_chance(self.client, item_id)

    def refresh(self):
        """Updates the data if it's old enough, within the key's limit."""
        with self.lock:
            try:
                fetch_market(self.client, self.store)
            except ApiError as error:
                print(error)

    def icon(self, item_id):
        with self.lock:
            version = self.store.get_meta("catalog_version") or DEFAULT_VERSION
        return load_icon(item_id, self.icons, version)

    def refresh_forever(self):
        while True:
            self.refresh()
            time.sleep(HOURLY)


def make_handler(app):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def _send(self, status, body, content_type, cache=None):
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Cache-Control", cache or "no-store")
            self.end_headers()
            self.wfile.write(body)

        def _json(self, data, status=200, cache=None):
            self._send(status, json.dumps(data).encode(), "application/json", cache)

        def _allowed(self):
            """On this computer, stops other websites reaching the app through the browser."""
            host = (self.headers.get("Host") or "").rsplit(":", 1)[0]
            if not app.local or host in ("127.0.0.1", "localhost"):
                return True
            self._json({"error": "forbidden"}, 403)
            return False

        def do_GET(self):
            if not self._allowed():
                return
            path = urlparse(self.path).path
            try:
                if path == "/":
                    self._send(200, (STATIC / "index.html").read_bytes(), "text/html; charset=utf-8", app.cache.get("page"))
                elif path == "/api/market":
                    self._json(app.market(), cache=app.cache.get("market"))
                elif path == "/api/steals":
                    self._json(app.steals(), cache=app.cache.get("steals"))
                elif match := ITEM_PATH.match(path):
                    self._json(app.item(int(match.group(1))), cache=app.cache.get("item"))
                elif match := CHANCE_PATH.match(path):
                    chance = app.chance(int(match.group(1)))
                    self._json(chance, cache=app.cache.get("chance" if chance["above_break_even"] is not None else "chance_thin"))
                elif match := ICON_PATH.match(path):
                    body = app.icon(int(match.group(1)))
                    if body is None:
                        return self._send(404, b"", "image/png")
                    self._send(200, body, "image/png", app.cache.get("icon"))
                else:
                    self._json({"error": "not found"}, 404)
            except BudgetExceeded as error:
                self._json({"error": str(error), "limit": True}, 429)
            except ApiError as error:
                self._json({"error": str(error)}, 502)
            except BrokenPipeError:
                pass
            except Exception:
                traceback.print_exc()
                self._json({"error": "Something went wrong."}, 500)

    return Handler


def make_server(app, port):
    return ThreadingHTTPServer(("127.0.0.1", port), make_handler(app))


def serve(settings, store, client, port, open_browser):
    app = App(settings, store, client)
    try:
        server = make_server(app, port)
    except OSError:
        print(f"Port {port} is in use. The app may already be open at http://127.0.0.1:{port}")
        return 1
    url = f"http://127.0.0.1:{server.server_port}"
    threading.Thread(target=app.refresh_forever, daemon=True).start()
    print(f"Maple Flips is running at {url}. Press Ctrl+C to stop.")
    if open_browser:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0
