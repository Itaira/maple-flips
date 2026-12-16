"""Serves design fixtures on the dashboard's real routes. Makes no API requests.

/api/steals has its times shifted to look 5 minutes old, so the "last hour" split can be seen in dev.

    python3 design/fixture_server.py [port]   (default 8799)

Items without their own fixture get item-5051001.json / chance-5051001.json with the id swapped
(sample data, marked with "sample": true).
"""
import json, re, sys, time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIX = ROOT / "design" / "fixtures"
ICONS = ROOT / "data" / "icons"

def fixture(kind, item_id):
    path = FIX / f"{kind}-{item_id}.json"
    data = json.loads((path if path.exists() else FIX / f"{kind}-5051001.json").read_text())
    if not path.exists():
        data.update(item_id=item_id, sample=True)
    return data

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send(self, status, body, ctype):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/":  # the current page, for comparison
            return self.send(200, (ROOT / "flipbot" / "static" / "index.html").read_bytes(), "text/html; charset=utf-8")
        if path == "/api/market":
            return self.send(200, (FIX / "market.json").read_bytes(), "application/json")
        if path == "/api/steals":  # times shifted so the saved feed looks just fetched ("last hour" works in dev)
            data = json.loads((FIX / "steals.json").read_text())
            shift = time.time() - 300 - (data["fetched_at"] or 0)
            data["fetched_at"] = (data["fetched_at"] or 0) + shift
            for c in data["categories"].values():
                for row in c["steals"] + c["deals"]:
                    if row.get("listed_at"): row["listed_at"] += shift
            return self.send(200, json.dumps(data).encode(), "application/json")
        if path == "/api/holds":  # Hold ideas board, made by design/make_holds_fixture.mjs from saved responses
            return self.send(200, (FIX / "holds.json").read_bytes(), "application/json")
        if m := re.match(r"^/api/(item|chance)/(\d+)$", path):
            return self.send(200, json.dumps(fixture(m[1], int(m[2]))).encode(), "application/json")
        if m := re.match(r"^/icons/(\d+)\.png$", path):
            icon = ICONS / f"{m[1]}.png"
            return self.send(200, icon.read_bytes(), "image/png") if icon.exists() else self.send(404, b"", "image/png")
        self.send(404, b'{"error":"not found"}', "application/json")

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8799
    print(f"fixtures on http://127.0.0.1:{port}")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
