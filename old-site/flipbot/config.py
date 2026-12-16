import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE_URL = "https://maplestory.market"
USER_AGENT = "maple-flipbot/0.1 (personal flipping tool)"
FM_FEE = 0.03  # the Free Market's fee on a resale, as the site calculates profit

# What you might call a category -> the site's category name.
CATEGORY_ALIASES = {
    "all": "all",
    "weapons": "weapons", "weapon": "weapons",
    "equips": "armor", "equip": "armor", "armor": "armor",
    "use": "potions", "potions": "potions", "potion": "potions",
    "scrolls": "scrolls", "scroll": "scrolls",
    "ammo": "projectiles", "projectiles": "projectiles",
    "etc": "materials", "materials": "materials",
    "cash": "cash", "nx": "cash",
    "other": "other",
}


@dataclass(frozen=True)
class Settings:
    api_key: str | None
    rate_limit: int
    db_path: Path
    reports_dir: Path


def _read_env_file(path):
    values = {}
    if path.exists():
        for line in path.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                name, value = line.split("=", 1)
                values[name.strip()] = value.strip().strip("'\"")
    return values


def load_settings(root=ROOT):
    file_values = _read_env_file(root / ".env")
    get = lambda name, default=None: os.environ.get(name) or file_values.get(name) or default
    return Settings(
        api_key=get("MM_API_KEY"),
        rate_limit=int(get("MM_RATE_LIMIT", "6")),
        db_path=root / "data" / "market.sqlite3",
        reports_dir=root / "reports",
    )
