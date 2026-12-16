import unittest

from flipbot import analyze as an


def row(item_id=2040001, buy=800, reference=1000, day_units=50, listed=20, basis="sold",
        samples=30, change=None, cash=False, list_price=None):
    return {"item_id": item_id, "cash": cash, "buy": buy, "reference": reference,
            "list_price": list_price or reference, "basis": basis,
            "samples": samples, "day_units": day_units, "listed_units": listed, "change": change}


class Categories(unittest.TestCase):
    def test_matches_the_sites_grouping(self):
        cases = {1302000: "weapons", 1002000: "armor", 2000005: "potions", 2040001: "scrolls",
                 2070000: "projectiles", 4000000: "materials", 5000000: "cash", 3010000: "other"}
        for item_id, expected in cases.items():
            self.assertEqual(an.category_of(item_id), expected)

    def test_nx_equips_count_as_cash(self):
        self.assertEqual(an.category_of(1002000, cash=True), "cash")


class Scoring(unittest.TestCase):
    def one(self, **kwargs):
        return an.analyze([row(**kwargs)], "all")[0]

    def test_profit_includes_the_fee(self):
        candidate = self.one()
        self.assertAlmostEqual(candidate.profit, 170)  # 1000 * 0.97 - 800
        self.assertAlmostEqual(candidate.daily_profit, 170 * 50 * 0.2)

    def test_profit_uses_the_list_price_not_the_average(self):
        self.assertAlmostEqual(self.one(list_price=900).profit, 900 * 0.97 - 800)

    def test_gap_smaller_than_the_fee_is_no_flip(self):
        candidate = self.one(buy=980)
        self.assertLess(candidate.profit, 0)
        self.assertEqual(candidate.daily_profit, 0)

    def test_thin_market_is_not_a_flip(self):
        self.assertEqual(self.one(day_units=1).daily_profit, 0)

    def test_asking_prices_alone_are_not_trusted(self):
        candidate = self.one(basis="listed")
        self.assertEqual(candidate.daily_profit, 0)
        self.assertIn("low confidence", candidate.signals)

    def test_falling_items_score_lower_and_are_flagged(self):
        steady, falling = self.one(), self.one(change=-0.2)
        self.assertAlmostEqual(falling.daily_profit, steady.daily_profit / 2)
        self.assertIn("falling", falling.signals)

    def test_signals(self):
        self.assertIn("underpriced", self.one(buy=800).signals)
        self.assertIn("wide spread", self.one(buy=800).signals)
        self.assertIn("tight supply", self.one(listed=10).signals)
        self.assertIn("oversupplied", self.one(listed=500).signals)
        self.assertIn("rising", self.one(change=0.2).signals)

    def test_ranks_by_money_per_day_not_margin(self):
        fast = row(item_id=2040001, buy=950, reference=1000, day_units=500, samples=30)
        slow = row(item_id=2040002, buy=500, reference=1000, day_units=3, samples=30)
        self.assertEqual(an.analyze([slow, fast], "all")[0].item_id, 2040001)

    def test_own_history_gives_a_trend(self):
        candidate = an.analyze([row()], "all", previous_reference={2040001: 800})[0]
        self.assertAlmostEqual(candidate.trend_24h, 0.25)


class Filtering(unittest.TestCase):
    def test_category_filter(self):
        rows = [row(item_id=2040001), row(item_id=2000005)]
        self.assertEqual([c.item_id for c in an.analyze(rows, "scrolls")], [2040001])

    def test_equips_left_out_of_all_unless_asked(self):
        rows = [row(item_id=1302000)]
        self.assertEqual(an.analyze(rows, "all"), [])
        self.assertEqual(len(an.analyze(rows, "all", include_equips=True)), 1)
        self.assertEqual(len(an.analyze(rows, "weapons")), 1)

    def test_watch_list_skips_flips_and_falling(self):
        rising = row(item_id=1, buy=1000, reference=1000, change=0.3)
        falling = row(item_id=2, buy=1000, reference=1000, listed=1, change=-0.3)
        flip = row(item_id=3)
        ids = [c.item_id for c in an.watch_list(an.analyze([rising, falling, flip], "all"))]
        self.assertEqual(ids, [1])


class Deals(unittest.TestCase):
    def deal(self, item_id=5051001, price=70000, seller="A", basis="sold", samples=30, **extra):
        return {"item_id": item_id, "unit_price": price, "under_baseline": True, "quantity": 1, "per_bundle": 1,
                "baseline": {"unit_price": 80000, "basis": basis, "samples": samples},
                "store": {"player_id": seller, "channel": 2, "map_id": 80002005, "owner_name": seller}, **extra}

    def test_same_seller_and_price_become_one_row(self):
        rows = an.top_deals([self.deal(), self.deal()], "cash")
        self.assertEqual(len(rows), 1)
        self.assertEqual((rows[0]["units"], rows[0]["room"]), (2, "FM 5"))

    def test_biggest_profit_first(self):
        rows = an.top_deals([self.deal(price=75000, seller="A"), self.deal(price=60000, seller="B")], "cash")
        self.assertEqual(rows[0]["owner"], "B")

    def test_leaves_out_untrusted_prices_and_other_categories(self):
        self.assertEqual(an.top_deals([self.deal(basis="listed")], "cash"), [])
        self.assertEqual(an.top_deals([self.deal(samples=2)], "cash"), [])
        self.assertEqual(an.top_deals([self.deal()], "scrolls"), [])

    def test_nx_equip_counts_as_cash_and_rolled_gear_is_left_out(self):
        nx = self.deal(item_id=1002000, equip={"cash": True})
        plain = self.deal(item_id=1002000, equip={"cash": False})
        self.assertEqual(len(an.top_deals([nx], "cash")), 1)
        self.assertEqual(an.top_deals([plain], "all"), [])


class Steals(unittest.TestCase):
    NOW = 1_800_000_000

    def deal(self, item_id=2040506, price=1200, seller="A", hours_ago=1, quantity=1, **extra):
        return {"item_id": item_id, "unit_price": price, "under_baseline": True, "quantity": quantity, "per_bundle": 1,
                "listed_at": self.NOW - hours_ago * 3600, "sold_out": False,
                "baseline": {"unit_price": 13000, "basis": "sold", "samples": 50},
                "store": {"player_id": seller, "channel": 8, "map_id": 80002005, "owner_name": seller}, **extra}

    def price(self, item_id=2040506, avg=13800, median=13000, p25=12900, day_units=900, day_sales=400, sales=1000):
        return {"item_id": item_id, "seen": {"p25_unit_price": p25},
                "sold": {"avg_unit_price": avg, "median_unit_price": median, "day_units": day_units,
                         "day_sales": day_sales, "sales": sales}}

    def steals(self, deals, prices=None, category="all"):
        return an.steals(deals, prices or [self.price()], category, self.NOW)

    def test_scores_against_the_lowest_usual_price(self):
        row = self.steals([self.deal()])[0]
        self.assertEqual(row["usual"], 12900)
        self.assertAlmostEqual(row["vs_avg"], 1200 / 13800 - 1)
        self.assertAlmostEqual(row["vs_usual"], 1200 / 12900 - 1)
        self.assertAlmostEqual(row["profit_each"], 12900 * 0.97 - 1200)

    def test_asking_prices_catch_an_inflated_average(self):
        # Lemons: a few big sales pull the average to 1,960 while everyone lists at 150-200.
        lemon = self.price(item_id=2010004, avg=1960, median=2500, p25=180, day_units=1212, day_sales=40)
        rows = self.steals([self.deal(item_id=2010004, price=170, quantity=100)], [lemon])
        self.assertEqual(rows, [])

    def test_only_recent_listings(self):
        self.assertEqual(self.steals([self.deal(hours_ago=7)]), [])

    def test_needs_traffic_and_buyers(self):
        self.assertEqual(self.steals([self.deal()], [self.price(day_units=9)]), [])
        self.assertEqual(self.steals([self.deal()], [self.price(day_sales=4)]), [])

    def test_small_flips_are_left_out(self):
        cheap = self.price(item_id=4000000, avg=12, median=10, p25=10)
        self.assertEqual(self.steals([self.deal(item_id=4000000, price=3, quantity=10)], [cheap]), [])

    def test_best_listing_per_item_with_the_sellers_units(self):
        rows = self.steals([self.deal(price=3000, seller="B"), self.deal(seller="A"), self.deal(seller="A")])
        self.assertEqual(len(rows), 1)
        self.assertEqual((rows[0]["owner"], rows[0]["units"], rows[0]["unit_price"]), ("A", 2, 1200))

    def test_biggest_discount_first_and_categories_apply(self):
        prices = [self.price(), self.price(item_id=4000049, avg=139, median=145, p25=130, day_units=60000, day_sales=800)]
        deals = [self.deal(price=6000), self.deal(item_id=4000049, price=50, quantity=48)]
        self.assertEqual([r["item_id"] for r in self.steals(deals, prices)], [4000049, 2040506])
        self.assertEqual([r["item_id"] for r in self.steals(deals, prices, "scrolls")], [2040506])

    def test_keeps_every_steal_up_to_the_cap(self):
        # It used to keep only 15, which hid most of them (89 qualified on 2026-11-02).
        ids = range(2040000, 2040040)
        rows = self.steals([self.deal(item_id=i) for i in ids], [self.price(item_id=i) for i in ids])
        self.assertEqual(len(rows), 40)
        self.assertGreaterEqual(an.STEAL_LIMIT, 100)

    def test_rolled_gear_is_left_out(self):
        gear = self.price(item_id=1302000)
        self.assertEqual(self.steals([self.deal(item_id=1302000)], [gear]), [])


class Merging(unittest.TestCase):
    # Shapes as returned by the live API.
    ITEMS = [{"item_id": 2040001, "listings": 4, "sold_out": 2, "total_units": 20, "min_unit_price": 800},
             {"item_id": 1002000, "listings": 1, "sold_out": 0, "total_units": 1, "min_unit_price": 800}]
    PRICES = [{"item_id": 2040001, "reference": {"unit_price": 1000, "basis": "sold", "samples": 30},
               "sold": {"day_units": 50, "day_sales": 9, "median_unit_price": 950}}]
    OVERVIEW = {"movers": [{"item_id": 2040001, "change": 0.15}],
                "items": [{"item_id": 2040001, "cash": False, "sales": 9, "median_unit_price": 900,
                           "previous_sales": 9, "previous_median_unit_price": 800},
                          {"item_id": 1002000, "cash": True, "sales": 9, "median_unit_price": 500,
                           "previous_sales": 10, "previous_median_unit_price": 1000}]}

    def test_joins_the_three_views(self):
        merged = an.merge(self.ITEMS, self.PRICES, self.OVERVIEW)[0]
        self.assertEqual((merged["buy"], merged["reference"], merged["day_units"], merged["change"]),
                         (800, 1000, 50, 0.15))

    def test_nx_flag_comes_from_the_overview(self):
        merged = {r["item_id"]: r for r in an.merge(self.ITEMS, self.PRICES, self.OVERVIEW)}
        self.assertTrue(merged[1002000]["cash"])
        self.assertFalse(merged[2040001]["cash"])

    def test_list_price_is_the_lowest_recent_figure(self):
        self.assertEqual(an.merge(self.ITEMS, self.PRICES, self.OVERVIEW)[0]["list_price"], 900)

    def test_change_falls_back_to_the_daily_medians(self):
        merged = {r["item_id"]: r for r in an.merge(self.ITEMS, self.PRICES, self.OVERVIEW)}
        self.assertAlmostEqual(merged[1002000]["change"], -0.5)

    def test_accepts_rows_wrapped_in_an_object(self):
        self.assertEqual(len(an.merge({"items": self.ITEMS}, {"prices": self.PRICES}, {})), 2)

    def test_good_data_has_no_warnings(self):
        self.assertEqual(an.schema_warnings(an.merge(self.ITEMS, self.PRICES, self.OVERVIEW)), [])

    def test_warns_when_nothing_is_marked_nx(self):
        merged = an.merge(self.ITEMS[:1], self.PRICES, {})
        self.assertTrue(any("NX" in w for w in an.schema_warnings(merged)))

    def test_unexpected_format_warns_instead_of_looking_empty(self):
        self.assertTrue(an.schema_warnings(an.merge({"rows": []}, [], {})))
        unexpected = an.merge([{"item_id": 1, "lowest": 5}], [], {})
        self.assertGreaterEqual(len(an.schema_warnings(unexpected)), 3)


def listing(price, channel=1, seller=1, sold=True):
    return {"unit_price": price, "sold_out": sold, "store": {"channel": channel, "player_id": seller, "map_id": 80002007}}


class WeekTrend(unittest.TestCase):
    def days(self, *medians, units=5):
        return [{"median": m, "units": units} for m in medians]

    def test_compares_the_later_half_with_the_earlier_half(self):
        self.assertAlmostEqual(an.week_trend(self.days(100, 100, 120, 120)), 0.2)

    def test_one_odd_day_does_not_decide_it(self):
        self.assertAlmostEqual(an.week_trend(self.days(100, 100, 100, 100, 100, 900)), 0)

    def test_thin_days_do_not_count(self):
        self.assertIsNone(an.week_trend(self.days(100, 100, 120, 120, units=1)))

    def test_rising_skips_equips_thin_and_falling_items(self):
        week = self.days(100, 100, 150, 150)
        def candidate(item_id, **fields):
            data = row(item_id=item_id, **fields)
            data["daily"] = week
            return an._score(data, an.category_of(item_id), {}, an.MARKET_SHARE)
        kept = candidate(2040001)
        self.assertAlmostEqual(kept.turnover, 50 / 70)
        rows = an.rising([kept, candidate(1302000), candidate(2040002, day_units=1), candidate(2040003, change=-0.2)])
        self.assertEqual(rows, [kept])


class FlipChance(unittest.TestCase):
    def test_counts_sales_above_break_even_on_the_cheapest_listing(self):
        sold = [listing(p) for p in (100, 100, 200, 200, 200, 200)]
        result = an.flip_chance({"listings": sold + [listing(120, channel=9, sold=False), listing(130, sold=False)]})
        self.assertAlmostEqual(result["above_break_even"], 4 / 6)
        self.assertEqual((result["buy"], result["buy_channel"], result["buy_room"]), (120, 9, "FM 7"))

    def test_the_fee_counts_against_break_even(self):
        sold = [listing(103) for _ in range(5)]
        self.assertEqual(an.flip_chance({"listings": sold + [listing(100, sold=False)]})["above_break_even"], 0)

    def test_few_sales_or_nothing_to_buy_gives_no_score(self):
        self.assertIsNone(an.flip_chance({"listings": [listing(100), listing(90, sold=False)]})["above_break_even"])
        self.assertIsNone(an.flip_chance({"listings": [listing(100) for _ in range(5)]})["above_break_even"])

    def test_a_channel_needs_several_sellers(self):
        ordinary = [listing(100, channel=2, seller=s) for s in range(5)]
        lone = [listing(200, channel=3, seller=9) for _ in range(5)]
        result = an.flip_chance({"listings": ordinary + lone + [listing(50, sold=False)]})
        self.assertIsNone(result["sell_channel"])
        self.assertAlmostEqual(result["profit"], result["usual"] * 0.97 - 50)

    def test_names_the_best_channel_several_sellers_back(self):
        ordinary = [listing(100, channel=2, seller=s) for s in range(5)]
        high = [listing(150, channel=3, seller=s) for s in range(3)]
        result = an.flip_chance({"listings": ordinary + high + [listing(50, sold=False)]})
        self.assertEqual(result["sell_channel"], {"channel": 3, "price": 150, "sales": 3, "sellers": 3})
        self.assertAlmostEqual(result["profit"], 150 * 0.97 - 50)
