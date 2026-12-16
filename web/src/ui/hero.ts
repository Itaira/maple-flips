// Hero: the top pick on a fanned card stack (left), the pick and its route (middle), the dusk-sky market pulse (right).
import { ago, busiestHour, busiestHourLabel, days, favourites, hourLabel, mesos, number, percent, route, salesChange, topPick } from "../core";
import type { Chance, Flip, Market } from "../core";
import { mmItem } from "../config";
import { calm, el, svg } from "../dom";
import { BAYER, breathe, leaf, still } from "../pixel";
import { gsap, ScrollTrigger } from "../motion";
import { emit, listingsFor, on, state } from "../state";
import { plate } from "./bits";
import type { Plate } from "./bits";

type Open = (id: number, from?: HTMLElement | null) => void;

/** The best three picks: topPick, then topPick of what's left (the core rule, applied again). */
function picks(flips: Flip[]) {
  const out: Flip[] = [];
  let rest = flips;
  while (out.length < 3) {
    const p = topPick(rest);
    if (!p) break;
    out.push(p);
    rest = rest.filter(r => r !== p);
  }
  return out;
}

/** Plain wording for a scanned route's sell side. */
export function sellSide(c: Chance) {
  return c.sell_channel && (c.profit ?? 0) > 0
    ? [" · Sell on ", el("b", {}, `Ch ${c.sell_channel.channel}`), ` (${c.sell_channel.sales} sales)`]
    : [" · No channel reliably above break-even yet"];
}

/** Where to go for an item: a scanned route, else the cheapest live steal or deal, else nothing (no placeholder). */
export function routeFor(r: Flip) {
  const c = state.chances[r.item_id];
  const rt = route(c);
  if (rt.state === "ready") {
    return {
      head: rt.buyAt ? `Head to ${rt.buyAt}` : "Buy at the cheapest listing",
      line: [el("span", {}, "Buy at ", el("b", { class: "num" }, mesos(rt.buy))), ...sellSide(c!)],
    };
  }
  const listing = listingsFor(r.item_id)[0];
  if (listing) {
    const where = [listing.channel ? "Ch " + listing.channel : null, listing.room].filter(Boolean).join(", ");
    return {
      head: where ? `Head to ${where}` : "Cheapest listing",
      line: [el("span", {}, "Cheapest listing ", el("b", { class: "num" }, mesos(listing.unit_price)), listing.units > 1 ? ` ×${listing.units}` : ""),
        listing.owner ? [" from ", el("b", {}, listing.owner)] : "", listing.listed_at ? ` · listed ${ago(listing.listed_at)}` : ""],
    };
  }
  return null;
}

// Stack poses: [x %, y px, rotation °, scale]. The front plate sits on the left gutter; the next picks fan out to its right.
const REST = [[0, 0, 0, 1], [14, -6, 4, 0.92], [26, -12, 8, 0.86]];
const FAN = [[0, 4, 0, 1], [26, -10, 6, 0.92], [46, -18, 8, 0.86]];

export function hero(openItem: Open) {
  const stack = el("div", { class: "stack" });
  const dots = el("div", { class: "pick-dots", role: "group", "aria-label": "Top picks" });
  const pick = el("div", { class: "pick", id: "pick" });
  const pulse = el("aside", { class: "pulse", "aria-labelledby": "pulse-title" });
  const section = el("section", { class: "hero shell", "aria-label": "Top pick and market pulse" }, stack, pick, pulse);

  let plates: { p: Plate; flip: Flip; btn: HTMLButtonElement }[] = [];
  let order: number[] = [];
  let hoverFan = 0, scrollFan = 0;

  const pose = (instant = false) => {
    const fan = Math.max(hoverFan, scrollFan);
    order.forEach((idx, pos) => {
      const btn = plates[idx].btn;
      const [ax, ay, ar, as] = REST[pos], [bx, by, br, bs] = FAN[pos];
      const t = calm() ? 0 : fan;
      const v = { xPercent: ax + (bx - ax) * t, y: ay + (by - ay) * t, rotation: ar + (br - ar) * t, scale: as + (bs - as) * t, zIndex: 3 - pos };
      if (instant || calm()) gsap.set(btn, v); else gsap.to(btn, { ...v, duration: 0.42, ease: "back.out(1.4)", overwrite: "auto" });
      btn.classList.toggle("front", pos === 0);
      // Back plates are decoration (no hit area, not focusable); the dots below promote them.
      btn.inert = pos !== 0;
      btn.setAttribute("aria-label", `See the numbers for ${plates[idx].flip.name}`);
    });
    dots.querySelectorAll("button").forEach((d, i) => d.setAttribute("aria-pressed", String(order[0] === i)));
  };

  const renderPick = (r: Flip | undefined, index: number, animate: boolean) => {
    const m = state.market;
    if (!r && !m && !state.error) {
      // Loading: skeleton lines in the same rhythm as the real pick, so nothing shifts when it arrives.
      pick.replaceChildren(
        el("p", { class: "eyebrow" }, el("b", {}, "Top pick"), el("span", {}, "Good margin, steady price")),
        el("h1", { class: "pick-name", id: "pick-name" }, el("span", { class: "sr" }, "Loading the top pick"), el("span", { class: "skel-text w80", "aria-hidden": "true" }), el("span", { class: "skel-text w55", "aria-hidden": "true" })),
        el("p", { class: "pick-price", "aria-hidden": "true" }, el("span", { class: "skel-text w70" })),
        el("p", { class: "pick-gain", "aria-hidden": "true" }, el("span", { class: "skel-text small w40" })),
        el("div", { class: "route-card skel-route", "aria-hidden": "true" }, el("span", { class: "skel-text small w60" }), el("span", { class: "skel-text small w80" })),
        el("p", { class: "pick-sentence", "aria-hidden": "true" }, el("span", { class: "skel-text small w100" }), el("span", { class: "skel-text small w90" }), el("span", { class: "skel-text small w40" })));
      return;
    }
    if (!r) {
      const empty = !m || !m.fetched_at;
      const failed = !!state.error && !m;
      pick.replaceChildren(...[ 
        el("p", { class: "eyebrow" }, el("b", {}, "Top pick")),
        el("h1", { class: "pick-name", id: "pick-name" }, failed ? (state.limited ? "Prices are on their way." : "Couldn't load the data.") : empty ? "No market data yet." : "No clear pick right now."),
        el("p", { class: "pick-sentence" }, failed ? (state.limited ? state.error : state.error === "Couldn't load the data." ? "The page couldn't reach the market data. Check your connection and try again." : state.error) : empty ? "The first update should arrive shortly." : "Nothing here has both a good margin and a steady price. The full list is below."),
        failed && !state.limited ? el("div", { class: "actions" }, el("button", { class: "btn primary", type: "button", onclick: () => emit("retry") }, "Try again")) : null,
        !failed && !empty ? el("div", { class: "actions" }, el("a", { class: "btn ghost", href: "#/flips" }, "See the full list")) : null].filter(Boolean) as Node[]);
      return;
    }
    const rt = routeFor(r);
    const body = [
      el("p", { class: "eyebrow" }, el("b", {}, index ? `Next pick · ${index + 1} of ${plates.length}` : "Top pick"), el("span", {}, "Good margin, steady price")),
      el("h1", { class: "pick-name", id: "pick-name" }, r.name),
      el("p", { class: "pick-price num", "aria-label": `Buy at ${mesos(r.buy)}, list at ${mesos(r.list_price)}` },
        el("span", {}, mesos(r.buy)), el("span", { class: "arrow", "aria-hidden": "true" }, "→"), el("span", {}, mesos(r.list_price))),
      el("p", { class: "pick-gain num" }, el("b", {}, "+" + mesos(r.profit)), " each · ", percent(r.roi), " return"),
      rt ? el("div", { class: "route-card" },
        el("p", { class: "route-head" }, el("span", { class: "route-pin", "aria-hidden": "true" }), rt.head),
        el("p", { class: "route-line" }, rt.line)) : el("p", { class: "route-quiet" }, "Best room, channel and hour are in the details."),
      el("p", { class: "pick-sentence" }, `Buy at ${mesos(r.buy)} and list at ${mesos(r.list_price)} for ${mesos(r.profit)} profit each after the fee. ${number(r.day_units)} sell a day, and there's about ${days(r.days_of_supply).replace("d", "")} days of stock left.`),
      el("div", { class: "actions" },
        el("button", { class: "btn primary", type: "button", onclick: () => openItem(r.item_id, plates[order[0]]?.p.el) }, "See where to buy"),
        el("a", { class: "btn ghost", href: mmItem(r.item_id), target: "_blank", rel: "noopener" }, "Check live listings ↗")),
    ];
    pick.replaceChildren(...(body.filter(Boolean) as Node[]));
    if (animate) {
      if (calm()) gsap.fromTo(pick.children, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      else gsap.fromTo(pick.children, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", stagger: 0.03, clearProps: "transform,opacity" });
    }
  };

  const promote = (idx: number) => {
    const pos = order.indexOf(idx);
    if (pos <= 0) return;
    const back = order[0];
    still(plates[order[0]].p.halo);
    order = [idx, ...[0, 1, 2].filter(i => i !== idx && i < plates.length)];
    void back;
    breathe(plates[idx].p.halo);
    state.pickIndex = idx;
    pose();
    renderPick(plates[idx].flip, idx, true);
  };

  const render = (animate: boolean) => {
    const list = picks(state.data.flips);
    plates.forEach(x => still(x.p.halo));
    plates = list.map((flip, i) => {
      const p = plate(flip.item_id, "hero", { animated: i === 0, flip: `hero-${flip.item_id}` });
      const btn = el("button", { class: "stack-plate", type: "button" }, p.el) as HTMLButtonElement;
      btn.addEventListener("click", () => { if (order[0] === i) openItem(flip.item_id, p.el); });
      return { p, flip, btn };
    });
    order = plates.map((_, i) => i);
    dots.replaceChildren(...(plates.length > 1 ? plates.map((x, i) => el("button", {
      class: "pick-dot", type: "button", "aria-label": `Pick ${i + 1} of ${plates.length}: ${x.flip.name}`, "aria-pressed": String(i === 0),
      onclick: () => promote(i),
    }, el("span", { "aria-hidden": "true" }))) : []));
    stack.replaceChildren(...plates.map(x => x.btn).reverse(), dots);
    // No pick (loading, error, empty): one empty plate holds the place, with the leaf (or a pulsing dither while loading).
    if (!plates.length) {
      const wait = !state.market && !state.error;
      stack.replaceChildren(el("div", { class: `stack-plate front stack-empty${wait ? " is-loading" : ""}`, "aria-hidden": "true" },
        el("div", { class: "plate plate-hero" }, wait ? el("span", { class: "skel-dither" }) : leaf(96))));
    }
    section.classList.toggle("no-pick", !plates.length && !!(state.market || state.error));
    pose(true);
    if (animate && plates.length && !calm()) {
      gsap.from(plates.map(x => x.btn), { y: 24, opacity: 0, duration: 0.45, ease: "back.out(1.4)", stagger: 0.06, clearProps: "opacity" });
    }
    renderPick(list[0], 0, animate);
  };

  stack.addEventListener("pointerenter", () => { hoverFan = 1; pose(); });
  stack.addEventListener("pointerleave", () => { hoverFan = 0; pose(); });
  stack.addEventListener("focusin", () => { hoverFan = 1; pose(); });
  stack.addEventListener("focusout", () => { hoverFan = 0; pose(); });

  // Fan out as the hero scrolls away.
  ScrollTrigger.create({
    trigger: section, start: "top top", end: "bottom 30%",
    onUpdate: self => { const f = Math.min(1, self.progress * 1.6); if (Math.abs(f - scrollFan) > 0.04 || f === 0 || f === 1) { scrollFan = f; pose(); } },
  });

  const renderPulse = () => renderPulsePanel(pulse, state.market);
  on("market", () => { render(true); renderPulse(); });
  on("category", () => { render(true); renderPulse(); });
  on("chances", () => { const idx = order[0]; if (plates[idx]) renderPick(plates[idx].flip, idx, false); });
  on("favourites", renderPulse);
  render(false);
  renderPulse();
  return section;
}

// ---------- Market pulse: a dithered dusk horizon, warmer the closer this hour is to the market's peak ----------
type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as RGB;
const css = (c: RGB) => `rgb(${c[0]} ${c[1]} ${c[2]})`;

function hourTotals(m: Market) {
  const totals = Array(24).fill(0);
  for (const a of m.activity.slice(0, -1)) totals[new Date(a.hour * 1000).getHours()] += a.sales || 0;
  return totals as number[];
}

/** Draw the sky once (it's static; only its parallax moves). w: 0 = quiet night, 1 = peak-hour sunset. */
function paintSky(canvas: HTMLCanvasElement, w: number) {
  const W = 96, H = 120;
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!;
  const stops: RGB[] = [
    mix(hex("#140f1f"), hex("#22142c"), w),
    mix(hex("#241a40"), hex("#3a1c3c"), w),
    mix(hex("#35306a"), hex("#a8432f"), w),
    mix(hex("#2f6f8a"), hex("#e2603a"), w),
    mix(hex("#66d4e8"), hex("#ffc94d"), w),
  ];
  const horizon = 82;
  for (let y = 0; y < horizon; y++) {
    const t = Math.pow(y / horizon, 1.25) * (stops.length - 1);
    const band = Math.min(stops.length - 2, Math.floor(t)), f = t - band;
    for (let x = 0; x < W; x++) {
      const pick = f > (BAYER[(y % 8) * 8 + (x % 8)] + 0.5) / 64 ? stops[band + 1] : stops[band];
      c.fillStyle = css(pick); c.fillRect(x, y, 1, 1);
    }
  }
  // Stars, fewer the warmer the sky.
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const starCount = Math.round(26 * (1 - w) + 4);
  c.fillStyle = "#f6efe6";
  for (let i = 0; i < starCount; i++) { const x = Math.floor(rand() * W), y = Math.floor(rand() * 38); c.globalAlpha = 0.4 + rand() * 0.6; c.fillRect(x, y, 1, 1); }
  c.globalAlpha = 1;
  // The sun sits on the horizon, bigger and brighter at peak.
  const r = 5 + Math.round(w * 7), sx = 66, sy = horizon - 2;
  for (let y = -r; y <= 0; y++) for (let x = -r; x <= r; x++) {
    if (x * x + y * y > r * r) continue;
    const ring = Math.hypot(x, y) / r;
    c.fillStyle = css(ring > 0.8 ? mix(hex("#ff7a45"), hex("#ffc94d"), w) : mix(hex("#f6efe6"), hex("#ffe7a8"), w));
    if (ring > 0.8 && (BAYER[((sy + y) % 8) * 8 + ((sx + x) % 8)] > 40)) continue;
    c.fillRect(sx + x, sy + y, 1, 1);
  }
  // Two rows of hills and a tiny mushroom-roof house, Henesys at dusk.
  const hill = (base: number, amp: number, freq: number, phase: number, color: string) => {
    c.fillStyle = color;
    for (let x = 0; x < W; x++) {
      const top = Math.round(base - amp * (Math.sin(x * freq + phase) * 0.6 + Math.sin(x * freq * 2.3 + phase * 1.7) * 0.4));
      c.fillRect(x, top, 1, H - top);
    }
  };
  hill(horizon + 2, 6, 0.07, 1.2, "#2b2136");
  hill(horizon + 12, 5, 0.11, 0.3, "#201829");
  const hx = 22, hy = horizon + 1;
  c.fillStyle = "#201829"; c.fillRect(hx, hy - 4, 7, 6);
  c.fillStyle = css(mix(hex("#6e3a3a"), hex("#ff7a45"), w));
  [[1, 9], [0, 11], [-1, 13]].forEach(([dy, width], i) => c.fillRect(hx + 3 - (width >> 1), hy - 7 + i + dy - 1, width, 1));
  c.fillStyle = css(mix(hex("#66d4e8"), hex("#ffc94d"), w)); c.fillRect(hx + 4, hy - 2, 1, 2);
  c.fillStyle = "#15101d"; c.fillRect(0, horizon + 22, W, H);
}

function renderPulsePanel(pulse: HTMLElement, m: Market | null) {
  const flips = state.data.flips;
  const totals = m ? hourTotals(m) : Array(24).fill(0);
  const peak = Math.max(...totals, 1);
  const busiest = m ? busiestHour(m) : null;
  const now = new Date().getHours();
  const warmth = m?.activity.length ? Math.min(1, Math.max(0, totals[now] / peak)) : 0.35;
  const change = m ? salesChange(m) : null;
  const rising = flips.filter(r => r.signals.includes("rising")).length;
  const falling = flips.filter(r => r.signals.includes("falling")).length;

  const sky = el("canvas", { class: "sky-canvas", "aria-hidden": "true" });
  paintSky(sky, warmth);
  const bars = svg("svg", { class: "pulse-bars", viewBox: "0 0 96 28", preserveAspectRatio: "none", "aria-hidden": "true", "shape-rendering": "crispEdges" });
  totals.forEach((v, h) => {
    const height = Math.max(1, Math.round((v / peak) * 24));
    bars.append(svg("rect", { x: h * 4, y: 26 - height, width: 3, height, class: h === busiest ? "peak" : h === now ? "now" : "" }));
  });
  const stat = (value: Node | string, label: string, extra = "") => el("div", { class: `pstat ${extra}` }, el("span", { class: "pl" }, label), el("b", { class: "pv num" }, value));
  const favs = favourites.all().length;
  pulse.classList.toggle("is-loading", !m);
  pulse.replaceChildren(
    el("div", { class: "sky", "aria-hidden": "true" }, sky),
    el("div", { class: "pulse-body" },
      el("p", { class: "eyebrow", id: "pulse-title" }, el("b", {}, "Market pulse")),
      el("div", { class: "busiest" },
        el("p", { class: "busiest-hour" }, m ? busiestHourLabel(m) : "–"),
        el("p", { class: "busiest-label" }, "Busiest hour, your time")),
      el("figure", { class: "pulse-chart" }, bars,
        el("figcaption", {}, el("span", {}, hourLabel(0)), el("span", {}, `Sales by hour · now ${hourLabel(now)}`), el("span", {}, hourLabel(23)))),
      el("div", { class: "pstats" },
        stat(m?.totals ? number(m.totals.sales) : "–", "Market sales", "wide"),
        change !== null ? el("p", { class: `pchange ${change >= 0 ? "up" : "down"}` }, (change >= 0 ? "▲ " : "▼ ") + percent(change).replace(/^[+−]/, "") + " vs the previous period") : null,
        stat(m ? number(flips.length) : "–", "Flips after the fee"),
        stat(m ? el("span", {}, el("span", { class: "up" }, `▲ ${rising}`), " / ", el("span", { class: "down" }, `▼ ${falling}`)) : "–", "Rising / falling"),
        el("a", { class: "pstat pfav", href: "#/favourites" }, el("span", { class: "pl" }, "Favourites"), el("b", { class: "pv num" }, el("span", { "aria-hidden": "true" }, "★ "), String(favs))))));
  // Parallax: the sky drifts at 0.2× of the scroll until the panel leaves the screen.
  parallax?.scrollTrigger?.kill(); parallax?.kill(); parallax = null;
  if (!calm()) {
    const end = () => pulse.getBoundingClientRect().bottom + scrollY;
    const room = () => Math.max(0, -sky.offsetTop - 8);
    parallax = gsap.fromTo(sky, { y: 0 }, {
      y: () => Math.min(0.2 * end(), room()), ease: "none",
      scrollTrigger: { start: 0, end: () => end(), scrub: true, invalidateOnRefresh: true },
    });
  }
}
let parallax: gsap.core.Tween | null = null;
