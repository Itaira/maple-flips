import json
import time
import urllib.error
import urllib.request

from .config import BASE_URL, USER_AGENT


class ApiError(Exception):
    pass


class BudgetExceeded(ApiError):
    pass


class Client:
    """Reads the keyed API. Stays inside the key's hourly limit, across runs."""

    def __init__(self, settings, store, opener=urllib.request.urlopen):
        self.settings = settings
        self.store = store
        self.opener = opener

    def get(self, endpoint, max_age=0):
        if max_age:
            cached = self.store.cached(endpoint, max_age)
            if cached is not None:
                return cached
        if not self.settings.api_key:
            raise ApiError("No API key. Put yours in .env as MM_API_KEY (see docs/market-scanner.md).")
        self._check_budget(endpoint)
        request = urllib.request.Request(
            BASE_URL + endpoint,
            headers={
                "Authorization": f"Bearer {self.settings.api_key}",
                "Accept": "application/json",
                "User-Agent": USER_AGENT,
            },
        )
        self.store.record_request()
        try:
            with self.opener(request, timeout=60) as response:
                data = json.load(response)
        except urllib.error.HTTPError as error:
            if error.code == 429:
                wait = int(error.headers.get("Retry-After") or 3600)
                self.store.set_meta("blocked_until", time.time() + wait)
                raise BudgetExceeded(f"The API says we're over the limit. Try again in {wait // 60 + 1} min.")
            if error.code == 401:
                raise ApiError("The API refused the key (401). Check MM_API_KEY, or see your Account page.")
            raise ApiError(f"{endpoint} answered {error.code}.")
        self.store.put_cache(endpoint, data)
        return data

    def _check_budget(self, endpoint):
        blocked_until = float(self.store.get_meta("blocked_until") or 0)
        if time.time() < blocked_until:
            raise BudgetExceeded(f"Waiting out the API's limit for {int(blocked_until - time.time()) // 60 + 1} more min.")
        used = self.store.requests_in_last_hour()
        if used >= self.settings.rate_limit:
            raise BudgetExceeded(f"Skipped {endpoint}: {used} of {self.settings.rate_limit} requests used this hour.")
