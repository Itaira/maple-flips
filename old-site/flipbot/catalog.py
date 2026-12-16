import json
import urllib.error
import urllib.request

from .config import USER_AGENT

WZ_URL = "https://maplestory.io/api/wz"
ITEMS_URL = "https://maplestory.io/api/{version}/item"
ICON_URLS = (  # some cash weapons only have the raw icon
    "https://maplestory.io/api/{version}/item/{item_id}/icon",
    "https://maplestory.io/api/{version}/item/{item_id}/iconRaw",
)
REGION = "MCW"  # MapleStory Classic, as the market site reads it
DEFAULT_VERSION = "MCW/1"
ONE_WEEK = 7 * 24 * 3600


def _fetch(url, opener):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with opener(request, timeout=120) as response:
        return json.load(response)


def load_names(store, opener=urllib.request.urlopen):
    """Item names from maplestory.io, as the site gets them. Empty if that's unavailable."""
    cached = store.cached("names:" + REGION, ONE_WEEK)
    if cached is not None:
        return {int(item_id): name for item_id, name in cached.items()}
    try:
        versions = [v["mapleVersionId"] for v in _fetch(WZ_URL, opener)
                    if v.get("region") == REGION and v.get("isReady") and v.get("mapleVersionId")]
        numeric = [int(v) for v in versions if str(v).isdigit()]
        version = f"{REGION}/{max(numeric) if numeric else versions[0]}"
        names = {i["id"]: i["name"] for i in _fetch(ITEMS_URL.format(version=version), opener) if i.get("name")}
    except (OSError, ValueError, KeyError, IndexError):
        return {}
    store.set_meta("catalog_version", version)
    store.put_cache("names:" + REGION, names)
    return names


def load_icon(item_id, folder, version=DEFAULT_VERSION, opener=urllib.request.urlopen):
    """An item's PNG, saved after the first fetch. None if maplestory.io doesn't have it."""
    path = folder / f"{item_id}.png"
    if path.exists():
        return path.read_bytes()
    for url in ICON_URLS:
        request = urllib.request.Request(url.format(version=version, item_id=item_id),
                                         headers={"User-Agent": USER_AGENT})
        try:
            with opener(request, timeout=30) as response:
                body = response.read()
        except (OSError, urllib.error.URLError):
            continue
        folder.mkdir(parents=True, exist_ok=True)
        path.write_bytes(body)
        return body
    return None
