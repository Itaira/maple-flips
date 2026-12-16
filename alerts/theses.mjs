// The hold ideas shown on the dashboard's "Hold ideas" page, strongest evidence first. Each one explains why its
// items should rise; the numbers next to them are live (alerts/board.mjs). Evidence: docs/investing-research.md.
// Edit and redeploy when the game changes (new crate, patch notes, a thesis stops working).

export const THESES = [
  {
    id: "winter-crate",
    title: "Winter crate cosmetics before they leave the cash shop",
    strength: "Strong",
    horizon: "Buy by Dec 16, hold 2–6 weeks after",
    catalyst: { date: "2026-12-16T08:00:00Z", label: "Winter crate leaves the cash shop" },
    why:
      "These cosmetics only come out of the Mystery Fashion Crate that's in the cash shop from Dec 2 to Dec 16. While it's on sale, every crate opened adds supply, so prices sit at their floor. Once it rotates out, nothing new is made, and every copy someone equips leaves the market for good. Cosmetics from earlier crates now trade well above this crate's.",
    evidence: [
      "Busy cosmetics from the first crate (Oct 21–Nov 4) rose a median 268% between Oct 30 and Dec 7. Every one of them went up.",
      "Older-crate items like Bunny Earmuffs and Bunny Ears trade around 200k; this crate's common pieces sell for 80k–130k.",
      "Drop rates: 7 pieces are 1% (Pink Angel Syringe, Apple Bubble Gum, Eye Scar, Pink Ribbon, Khaki Goggled Beanie, Paper Boat Hat, Black Snowboard Helmet), Newspaper Cape 1.5%, the rest 2–2.5%. Most pieces trade at the same 80k–90k floor whatever their rate.",
      "Past crates rose about 47% in the run-up to their Dec 2 removal (u4n.com, a meso seller, so treat as a hint).",
      "NiaDB's cosmetics index went from 172 to 592 between Oct 27 and Dec 6 (Oct 7 = 100).",
    ],
    risks: [
      "Nexon can bring the crate or its items back.",
      "Cash items are reported to be trade-locked for 96 hours after an account's first NX purchase.",
      "Only some items will be popular; spread buys over the busiest ones.",
    ],
    // The Dec 2–16 crate's 50 pieces and rates: meowdb.com/msclassic/news/december-2-cash-shop-mystery-crate. 1% pieces first.
    items: { ids: [1702260, 1017092, 1017056, 1107030, 1007045, 1007355, 1007328, 1077234, 1702089, 1057392, 1057295, 1057277, 1007718, 1087075, 1057335, 1047136, 1067010, 1077061] },
  },
  {
    id: "nx-store",
    title: "NX goods as a store of value",
    strength: "Strong",
    horizon: "Weeks; sell if the NX gauge turns down",
    catalyst: null,
    why:
      "Mesos are made by playing, so more enter the game every day, while NX only comes from real money. The crate's NX price never changes, but its meso price went from about 28k to 120k, so an NX now buys about 4 times as many mesos. Anything bought with NX rises with it, and these are the busiest NX goods, so they're the easiest to sell again.",
    evidence: [
      "Mystery Fashion Crate: about 28k mesos on Oct 30, 120k on Dec 7 (+327%).",
      "All 63 busy cash items rose between Oct 30 and Dec 7, a median 268%.",
      "Meanwhile gear fell 13–16% and potions and materials stayed flat, because players farm more of them every day.",
    ],
    risks: [
      "This is a bet that mesos keep losing value against NX. If the crate's price falls 10% in a week, the alerts warn you.",
      "Coupons and crates have no rarity; they only track the NX rate.",
    ],
    items: { ids: [2430045, 5222000, 5680001, 5150000, 5152100, 5151000, 5152000] },
  },
  {
    id: "patch-maces",
    title: "One-handed blunt weapon scrolls before the Dec 9 patch",
    strength: "Speculative",
    horizon: "Buy before Dec 9, sell into the first week after",
    catalyst: { date: "2026-12-09T15:00:00Z", label: "Hearth and Hollow patch" },
    why:
      "The Dec 9 patch adds new one-handed maces (Manhole Cover, Iron Truncheon, Spiked Mace). If players use them, demand for the scrolls that upgrade them jumps, and these scroll markets are small, so a few buyers move the price.",
    evidence: [
      "Around the Nov 18 patch, scrolls for newly relevant weapons rose 31–50%, and the rise started before the patch (u4n.com, a meso seller).",
      "One-Handed Blunt Weapon Attack Intermediate already rose 105% from Oct 30 to Dec 7.",
    ],
    risks: [
      "Only pays off if the new maces are good; nobody knows yet.",
      "The new party quest drops scrolls, which can push scroll prices down.",
      "Thin markets: about 6–7 sold a day, so it's hard to sell a lot at once.",
    ],
    items: { ids: [2043201, 2043203, 2043202] },
  },
  {
    id: "scroll-squeeze",
    title: "Scrolls selling faster than they're listed",
    strength: "Medium",
    horizon: "Days to 2 weeks",
    catalyst: null,
    why:
      "Using a scroll destroys it, so busy scrolls keep needing new supply. These have less than about 2 days of stock at the current sales rate, so sellers can't keep up and prices tend to climb.",
    evidence: [
      "Scrolls rose a median 112% from Oct 30 to Dec 7, and 89% of the busy ones went up.",
      "Picked live: scrolls with at least 10 sold a day, ranked by how few days of stock are listed.",
    ],
    risks: [
      "The Dec 9 party quest drops scrolls, which can add supply of mid-level ones.",
      "A craftable substitute can crash a scroll: Glove Crit fell 44% when a 100% version became craftable.",
    ],
    items: { rule: "scrollSqueeze", limit: 8 },
  },
];

export const AVOID = {
  title: "Don't hold these",
  why: "Players farm more of them every day, so their prices drift down. Flip them, don't hold them.",
  categories: [
    { label: "Weapons", change: -0.16 },
    { label: "Armor and accessories", change: -0.13 },
    { label: "Ores and crafting", change: -0.04 },
    { label: "Potions and use items", change: 0 },
  ],
};
