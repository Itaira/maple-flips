import io
import json
import tempfile
import time
import unittest
import urllib.error
from pathlib import Path

from flipbot.api import ApiError, BudgetExceeded, Client
from flipbot.config import Settings, load_settings
from flipbot.store import Store


class Response(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()


def settings(key="mm_test", limit=6):
    return Settings(api_key=key, rate_limit=limit, db_path=Path(":memory:"), reports_dir=Path("."))


class Opener:
    def __init__(self, error=None):
        self.requests, self.error = [], error

    def __call__(self, request, timeout=None):
        self.requests.append(request)
        if self.error:
            raise self.error
        return Response(json.dumps([{"item_id": 1}]).encode())


class ClientTests(unittest.TestCase):
    def setUp(self):
        self.store = Store(":memory:")
        self.opener = Opener()

    def client(self, **kwargs):
        return Client(settings(**kwargs), self.store, self.opener)

    def test_sends_the_key_and_says_who_it_is(self):
        self.client().get("/api/items")
        request = self.opener.requests[0]
        self.assertEqual(request.get_header("Authorization"), "Bearer mm_test")
        self.assertIn("maple-flipbot", request.get_header("User-agent"))

    def test_no_key_makes_no_request(self):
        with self.assertRaises(ApiError):
            self.client(key=None).get("/api/items")
        self.assertEqual(self.opener.requests, [])

    def test_never_exceeds_the_hourly_limit(self):
        client = self.client(limit=2)
        client.get("/a"), client.get("/b")
        with self.assertRaises(BudgetExceeded):
            client.get("/c")
        self.assertEqual(len(self.opener.requests), 2)

    def test_budget_survives_between_runs(self):
        self.client(limit=1).get("/a")
        with self.assertRaises(BudgetExceeded):
            self.client(limit=1).get("/b")

    def test_old_requests_free_up_the_budget(self):
        self.store.record_request(now=time.time() - 3700)
        self.client(limit=1).get("/a")
        self.assertEqual(len(self.opener.requests), 1)

    def test_fresh_cache_costs_no_request(self):
        client = self.client()
        client.get("/a", max_age=600), client.get("/a", max_age=600)
        self.assertEqual(len(self.opener.requests), 1)

    def test_429_waits_for_retry_after(self):
        error = urllib.error.HTTPError("u", 429, "slow", {"Retry-After": "120"}, None)
        self.opener.error = error
        client = self.client()
        with self.assertRaises(BudgetExceeded):
            client.get("/a")
        self.opener.error = None
        with self.assertRaises(BudgetExceeded):
            client.get("/a")
        self.assertEqual(len(self.opener.requests), 1)


class SettingsTests(unittest.TestCase):
    def test_reads_env_file(self):
        with tempfile.TemporaryDirectory() as folder:
            Path(folder, ".env").write_text("MM_API_KEY=mm_abc\nMM_RATE_LIMIT=60\n")
            loaded = load_settings(Path(folder))
        self.assertEqual((loaded.api_key, loaded.rate_limit), ("mm_abc", 60))
