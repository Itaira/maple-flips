import json
import sqlite3
import time

SCHEMA = """
CREATE TABLE IF NOT EXISTS requests (ts REAL NOT NULL);
CREATE TABLE IF NOT EXISTS meta (name TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS cache (
    endpoint TEXT PRIMARY KEY, fetched_at REAL NOT NULL, body TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS snapshots (
    taken_at REAL NOT NULL, item_id INTEGER NOT NULL,
    buy REAL, reference REAL, day_units REAL, listed_units REAL,
    PRIMARY KEY (taken_at, item_id)
);
CREATE INDEX IF NOT EXISTS snapshots_item ON snapshots (item_id, taken_at);
"""


class Store:
    def __init__(self, path):
        if str(path) != ":memory:":
            path.parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(path, check_same_thread=False)  # the app guards it with a lock
        self.db.executescript(SCHEMA)

    def requests_in_last_hour(self, now=None):
        now = time.time() if now is None else now
        return self.db.execute(
            "SELECT COUNT(*) FROM requests WHERE ts > ?", (now - 3600,)
        ).fetchone()[0]

    def record_request(self, now=None):
        self.db.execute("INSERT INTO requests VALUES (?)", (time.time() if now is None else now,))
        self.db.commit()

    def get_meta(self, name):
        row = self.db.execute("SELECT value FROM meta WHERE name = ?", (name,)).fetchone()
        return row[0] if row else None

    def set_meta(self, name, value):
        self.db.execute("INSERT OR REPLACE INTO meta VALUES (?, ?)", (name, str(value)))
        self.db.commit()

    def cached(self, endpoint, max_age, now=None):
        now = time.time() if now is None else now
        row = self.db.execute(
            "SELECT fetched_at, body FROM cache WHERE endpoint = ?", (endpoint,)
        ).fetchone()
        return json.loads(row[1]) if row and now - row[0] < max_age else None

    def latest(self, endpoint):
        """The last saved response, however old, with when it was fetched."""
        row = self.db.execute(
            "SELECT fetched_at, body FROM cache WHERE endpoint = ?", (endpoint,)
        ).fetchone()
        return (row[0], json.loads(row[1])) if row else (None, None)

    def put_cache(self, endpoint, data, now=None):
        self.db.execute(
            "INSERT OR REPLACE INTO cache VALUES (?, ?, ?)",
            (endpoint, time.time() if now is None else now, json.dumps(data)),
        )
        self.db.commit()

    def add_snapshot(self, rows, now=None):
        now = time.time() if now is None else now
        self.db.executemany(
            "INSERT OR REPLACE INTO snapshots VALUES (?, ?, ?, ?, ?, ?)",
            [(now, r["item_id"], r["buy"], r["reference"], r["day_units"], r["listed_units"]) for r in rows],
        )
        self.db.commit()

    def last_snapshot_at(self):
        return self.db.execute("SELECT MAX(taken_at) FROM snapshots").fetchone()[0]

    def reference_a_day_ago(self, now=None):
        """Each item's reference price from the newest snapshot at least 20 hours old."""
        now = time.time() if now is None else now
        rows = self.db.execute(
            """SELECT item_id, reference, MAX(taken_at) FROM snapshots
               WHERE taken_at <= ? AND reference IS NOT NULL GROUP BY item_id""",
            (now - 20 * 3600,),
        )
        return {item_id: reference for item_id, reference, _ in rows}
