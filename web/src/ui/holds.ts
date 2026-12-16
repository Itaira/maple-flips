// "Hold ideas" page (#/holds): items to buy and hold for days or weeks, each idea with its reasoning, evidence,
// risks and catalyst date, plus live numbers. Data: /api/holds, built every 6 hours by api/hold-alerts.mjs from
// alerts/theses.mjs. Costs no API requests.
import { ago, days, fetchHolds, mesos, number } from "../core";
import type { Board, Catalyst, HoldItem, HoldSignal, Thesis } from "../core";
import { mmItem } from "../config";
import { el } from "../dom";
import { plate, sparkline, sprite, trend } from "./bits";
import { head } from "./sections";

const STRENGTH: Record<string, string> = { Strong: "good", Medium: "plain", Speculative: "bad" };
const STRENGTH_HELP: Record<string, string> = {
  Strong: "Backed by our own price data and outside sources.",
  Medium: "Backed by the category's trend; the item picks are live.",
  Speculative: "Depends on how players react to new content. Small bets only.",
};

function countdown(c: Catalyst | null) {
  if (!c) return null;
  const at = Date.parse(c.date);
  const left = Math.ceil((at - Date.now()) / 86_400_000);
  const when = new Date(at).toLocaleDateString([], { month: "short", day: "numeric" });
  const text = left > 1 ? `in ${left} days` : left === 1 ? "tomorrow" : left === 0 ? "today" : "passed";
  return el("span", { class: `hold-when${left < 0 ? " past" : left <= 3 ? " soon" : ""}` },
    el("span", { "aria-hidden": "true" }, "⏳ "), `${c.label}: ${when}, ${text}`);
}

const strengthChip = (s: string) =>
  el("span", { class: `chip ${STRENGTH[s] ?? "plain"}`, title: STRENGTH_HELP[s] ?? "" }, `${s} evidence`);

const itemLink = (i: { id: number; name: string }) =>
  el("a", { class: "t-name", href: mmItem(i.id), target: "_blank", rel: "noopener" }, i.name, el("span", { class: "sr" }, " (opens maplestory.market)"));

function spark(values: number[]) {
  return values.length >= 2 ? sparkline(values.map((median, day) => ({ day, median, units: 0 })), 72, 22) : el("span", { class: "muted small" }, "building");
}

function itemsTable(t: Thesis) {
  if (!t.items.length) return el("p", { class: "empty" }, "None of these items sold enough in the last day to show.");
  const row = (i: HoldItem) => el("tr", {},
    el("th", { class: "left", scope: "row" }, el("span", { class: "t-item" }, sprite(i.id, "list"), itemLink(i))),
    el("td", { class: "num" }, mesos(i.price)),
    el("td", { class: "num" }, mesos(i.ask)),
    el("td", { class: "num" }, number(i.day_units)),
    el("td", { class: "num" }, days(i.stock_days)),
    el("td", {}, i.since_oct30 === null ? el("span", { class: "muted small", title: "Not on the market on Oct 30" }, "New") : trend(i.since_oct30)),
    el("td", {}, i.change_7d === null ? el("span", { class: "muted small" }, "after 5 days") : trend(i.change_7d)),
    el("td", {}, spark(i.trend)));
  return el("div", { class: "table-wrap hold-table" },
    el("table", { class: "ftable" },
      el("caption", { class: "sr" }, `Items for: ${t.title}`),
      el("thead", {}, el("tr", {},
        el("th", { class: "left", scope: "col" }, "Item"),
        el("th", { scope: "col", title: "Median sold price in the last day" }, "Price"),
        el("th", { scope: "col", title: "The cheapest quarter of listings starts here" }, "Cheapest asks"),
        el("th", { scope: "col" }, "Sold/day"),
        el("th", { scope: "col", title: "Days of listings at today's sales rate. Under 2 is tight." }, "Stock"),
        el("th", { scope: "col", title: "maplestory.market's reference price, Oct 30 vs now" }, "Since Oct 30"),
        el("th", { scope: "col", title: "Median sold vs 5–8 days ago" }, "This week"),
        el("th", { scope: "col", title: "Median sold at each 6-hourly snapshot" }, "Trend"))),
      el("tbody", {}, t.items.map(row))));
}

function thesisCard(t: Thesis) {
  return el("article", { class: "thesis frame", id: `hold-${t.id}`, tabindex: -1, "aria-labelledby": `hold-${t.id}-title` },
    el("div", { class: "thesis-head" },
      el("span", { class: "thesis-rank", "aria-hidden": "true" }, `#${t.rank}`),
      el("div", { class: "thesis-titles" },
        el("h2", { id: `hold-${t.id}-title` }, el("span", { class: "sr" }, `Idea ${t.rank}: `), t.title),
        el("p", { class: "thesis-meta" }, strengthChip(t.strength), countdown(t.catalyst), el("span", { class: "hold-horizon" }, "🕰 " + t.horizon)))),
    el("div", { class: "thesis-body" },
      el("div", { class: "thesis-text" },
        el("h3", {}, "Why it should rise"), el("p", {}, t.why),
        el("h3", {}, "Evidence"), el("ul", { class: "hold-list" }, t.evidence.map(e => el("li", {}, e))),
        el("h3", {}, "Risks"), el("ul", { class: "hold-list risks" }, t.risks.map(e => el("li", {}, e)))),
      itemsTable(t)));
}

function topPicks(b: Board) {
  return el("ol", { class: "hold-picks", role: "list" }, b.top_picks.map(p => {
    const jump = () => {
      const card = document.getElementById(`hold-${p.thesis}`);
      card?.scrollIntoView({ behavior: "smooth", block: "start" });
      card?.focus({ preventScroll: true });
    };
    return el("li", { class: "hold-pick frame" },
      plate(p.item.id, "mini").el,
      el("div", { class: "hold-pick-text" },
        el("span", { class: "hold-pick-idea" }, p.title),
        itemLink(p.item),
        el("span", { class: "num hold-pick-price" }, mesos(p.item.price), el("span", { class: "muted" }, ` · ${number(p.item.day_units)}/day`)),
        countdown(p.catalyst),
        el("button", { class: "btn small", type: "button", onclick: jump }, "Why", el("span", { class: "sr" }, ` ${p.title}`), el("span", { "aria-hidden": "true" }, " ↓"))));
  }));
}

function nxGauge(b: Board) {
  if (!b.nx) return null;
  const { crate_price, since_oct30, change_7d } = b.nx;
  const falling = change_7d !== null && change_7d <= -0.1;
  return el("div", { class: `hold-gauge frame${falling ? " warn" : ""}` },
    el("div", {},
      el("h2", { class: "gauge-title" }, "Mesos vs NX"),
      el("p", { class: "muted" }, falling
        ? "NX got 10%+ cheaper this week. NX holds are losing value: think about selling them."
        : "The crate's NX price never changes, so its meso price shows how many mesos an NX is worth. While it rises, NX goods rise with it.")),
    el("dl", { class: "gauge-facts" },
      el("div", {}, el("dt", {}, "Crate now"), el("dd", { class: "num" }, mesos(crate_price))),
      el("div", {}, el("dt", {}, "Since Oct 30"), el("dd", {}, trend(since_oct30))),
      el("div", {}, el("dt", {}, "This week"), el("dd", {}, change_7d === null ? el("span", { class: "muted small" }, "after 5 days of history") : trend(change_7d)))));
}

function signalList(list: HoldSignal[]) {
  const line = (s: HoldSignal) => el("li", {},
    el("span", { class: "t-item" }, sprite(s.id, "list"), itemLink(s)),
    el("span", { class: "num" }, s.kind === "dip"
      ? `${mesos(s.price)}, usually ${mesos(s.usual)} `
      : `${mesos(s.price)}, was ${mesos(s.base)} · ${days(s.stockDays)} of stock `, trend(s.change)));
  return el("section", { class: "hold-signals", "aria-labelledby": "hold-sig-title" },
    el("h2", { id: "hold-sig-title" }, "Moving right now"),
    list.length
      ? el("div", { class: "hold-sig-cols" },
          el("div", {}, el("h3", {}, "📉 Dips to buy"), el("ul", { class: "hold-sig" }, list.filter(s => s.kind === "dip").map(line))),
          el("div", {}, el("h3", {}, "📈 Rising with thin stock"), el("ul", { class: "hold-sig" }, list.filter(s => s.kind === "rising").map(line))))
      : el("p", { class: "empty" }, "Nothing yet. Dips and risers need a couple of days of saved prices to compare against; they also go to Telegram."));
}

function avoid(b: Board) {
  return el("section", { class: "hold-avoid", "aria-labelledby": "hold-avoid-title" },
    el("h2", { id: "hold-avoid-title" }, b.avoid.title),
    el("p", { class: "muted" }, b.avoid.why),
    el("ul", { class: "chips" }, b.avoid.categories.map(c => el("li", { class: "chip bad" }, `${c.label} `, trend(c.change), " since Oct 30"))));
}

export function holds() {
  const body = el("div", { class: "hold-body" }, el("p", { class: "empty" }, "Loading hold ideas…"));
  const updated = el("span", {});
  const section = el("section", { class: "holds shell", "aria-labelledby": "holds-title" },
    head("holds-title", "Hold ideas", el("span", {},
      "What to buy now and hold for days or weeks, and why it should rise. Ranked by how strong the evidence is. ",
      updated), true, "#/holds"),
    body);
  const load = async () => {
    body.replaceChildren(el("p", { class: "empty" }, "Loading hold ideas…"));
    try {
      const b = await fetchHolds();
      updated.textContent = `Updated ${ago(b.generated_at)} from ${b.history.snapshots} saved market snapshot${b.history.snapshots === 1 ? "" : "s"}.`;
      const gauge = nxGauge(b);
      body.replaceChildren(
        el("h2", { class: "hold-sub" }, "Top picks"),
        topPicks(b),
        ...(gauge ? [gauge] : []),
        ...b.theses.map(thesisCard),
        signalList(b.signals),
        avoid(b),
        el("p", { class: "muted small hold-foot" },
          "Ideas from market captures and public research, not financial advice: nothing here has been tested against real trades yet. Check live listings before buying. Sources and method: docs/investing-research.md."));
    } catch (e) {
      body.replaceChildren(el("p", { class: "empty" }, (e as Error).message, " ",
        el("button", { class: "btn small", type: "button", onclick: load }, "Try again")));
    }
  };
  load();
  return section;
}
