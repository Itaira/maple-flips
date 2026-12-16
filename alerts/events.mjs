// Dated game events the alerts remind you about. Edit and redeploy when Nexon announces new ones.
// Sources: docs/investing-research.md. Times are maintenance start (UTC) or the cash shop rotation.

export const EVENTS = [
  {
    id: "patch-2026-12-09",
    date: "2026-12-09T15:00:00Z",
    remindDays: 2,
    title: "Hearth and Hollow patch (guilds, a Lv 41+ party quest, new one-handed blunt weapons)",
    advice:
      "Scrolls for the new maces may rise; the new party quest drops scrolls, so mid-level scrolls may dip after it.",
    items: [2043201, 2043202, 2043203],
  },
  {
    id: "crate-2026-12-16",
    date: "2026-12-16T08:00:00Z",
    remindDays: 3,
    title: "The winter Mystery Fashion Crate leaves the cash shop",
    advice: "Supply of its cosmetics stops after this; past crates' items rose after rotation. Buy window closing.",
    items: [1702260, 1017092, 1017056, 1077234, 1057295, 1057277, 1087075, 1007328],
  },
];
