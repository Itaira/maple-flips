// Hand-made SVG charts for the workbench, drawn at the container's real width so labels stay readable.
// Pixel styling: stepped lines, square markers, crisp bars.
import { hourLabel, mesos, number, priceDomain } from "../core";
import type { DailyPoint, ItemStats, Place } from "../core";
import { el, svg } from "../dom";

const M = { top: 10, right: 8, bottom: 24, left: 58 };
const dayLabel = (s: number) => new Date(s * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });

function frame(width: number, height: number, label: string) {
  const wrap = el("div", { class: "chart-wrap" });
  const chart = svg("svg", { class: "chart", width, height, viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": label });
  const tip = el("div", { class: "chart-tip", role: "status", hidden: true });
  wrap.append(chart, tip);
  const show = (text: string, x: number, y: number) => {
    // Clamped with CSS (percentages are the tip's own width), so there's no layout read on pointermove.
    tip.textContent = text; tip.hidden = false;
    tip.style.transform = `translate(clamp(0px, calc(${x}px - 50%), calc(${width}px - 100%)), ${Math.max(0, y - 44)}px)`;
  };
  const hide = () => { tip.hidden = true; };
  return { wrap, chart, show, hide };
}
function axes(chart: SVGElement, W: number, H: number, top: number, bottom: number, first: string, last: string, fmt = mesos) {
  for (const [value, y] of [[top, M.top], [(top + bottom) / 2, (M.top + H - M.bottom) / 2], [bottom, H - M.bottom]]) {
    chart.append(svg("line", { class: "grid-line", x1: M.left, x2: W - M.right, y1: Math.round(y) + 0.5, y2: Math.round(y) + 0.5 }));
    chart.append(svg("text", { x: M.left - 8, y: y + 4, "text-anchor": "end" }, fmt(value)));
  }
  chart.append(svg("text", { x: M.left, y: H - 6 }, first), svg("text", { x: W - M.right, y: H - 6, "text-anchor": "end" }, last));
}
const stepPath = (pts: [number, number][]) => pts.map(([x, y], i) => (i ? `H${x.toFixed(1)}V${y.toFixed(1)}` : `M${x.toFixed(1)},${y.toFixed(1)}`)).join("");

/** Hourly sold median (solid) vs asking median (dashed), 24h or 7d, with crosshair and tooltip. Arrow keys move it too. */
export function hourlyChart(hourly: ItemStats["hourly"], rangeHours: number, W: number) {
  const H = 200;
  const end = Math.max(...hourly.map(h => h.hour), 0);
  const points = hourly.filter(h => h.hour > end - rangeHours * 3600);
  const prices = points.flatMap(p => [p.sold, p.asked]).filter((v): v is number => !!v);
  if (prices.length < 2) return el("p", { class: "caption" }, "Not enough hourly prices yet.");
  const [low, high] = priceDomain(prices);
  const pad = (high - low) * 0.1 || high * 0.1 || 1;
  const top = high + pad, bottom = Math.max(0, low - pad);
  const start = points[0].hour, span = Math.max(end - start, 3600);
  const x = (t: number) => M.left + ((t - start) / span) * (W - M.left - M.right);
  const y = (v: number) => M.top + ((top - Math.min(top, Math.max(bottom, v))) / (top - bottom)) * (H - M.top - M.bottom);
  const short = rangeHours <= 24;
  const when = (s: number) => short ? new Date(s * 1000).toLocaleTimeString([], { hour: "numeric" }) : new Date(s * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const { wrap, chart, show, hide } = frame(W, H, `Hourly median sold and asking price, last ${short ? "24 hours" : "7 days"}`);
  axes(chart, W, H, top, bottom, when(start), when(end));
  const line = (key: "sold" | "asked", cls: string) => svg("path", { class: cls, d: stepPath(points.filter(p => p[key]).map(p => [x(p.hour), y(p[key]!)])) });
  chart.append(line("asked", "line-asked"), line("sold", "line-sold"));
  const cross = svg("line", { class: "crosshair", y1: M.top, y2: H - M.bottom, visibility: "hidden" });
  const marker = svg("rect", { class: "marker", width: 8, height: 8, visibility: "hidden" });
  chart.append(cross, marker);
  let at = points.length - 1;
  const focusPoint = (i: number) => {
    at = Math.max(0, Math.min(points.length - 1, i));
    const p = points[at], px = x(p.hour), value = p.sold ?? p.asked;
    cross.setAttribute("x1", String(px)); cross.setAttribute("x2", String(px)); cross.setAttribute("visibility", "visible");
    if (value) { marker.setAttribute("x", String(px - 4)); marker.setAttribute("y", String(y(value) - 4)); marker.setAttribute("visibility", "visible"); }
    const label = new Date(p.hour * 1000).toLocaleString([], { month: "short", day: "numeric", hour: "numeric" });
    show(`${label}: sold ${mesos(p.sold)}, asking ${mesos(p.asked)}, ${number(p.units)} sold`, px, value ? y(value) : M.top);
  };
  const clear = () => { cross.setAttribute("visibility", "hidden"); marker.setAttribute("visibility", "hidden"); hide(); };
  const hit = svg("rect", { x: M.left, y: 0, width: W - M.left - M.right, height: H, fill: "transparent" });
  hit.addEventListener("pointermove", e => {
    const box = chart.getBoundingClientRect();
    const t = start + ((((e as PointerEvent).clientX - box.left) * (W / box.width) - M.left) / (W - M.left - M.right)) * span;
    let best = 0;
    points.forEach((p, i) => { if (Math.abs(p.hour - t) < Math.abs(points[best].hour - t)) best = i; });
    focusPoint(best);
  });
  hit.addEventListener("pointerleave", clear);
  chart.append(hit);
  chart.setAttribute("tabindex", "0");
  chart.addEventListener("focus", () => focusPoint(at));
  chart.addEventListener("blur", clear);
  chart.addEventListener("keydown", e => {
    const k = (e as KeyboardEvent).key;
    if (k === "ArrowLeft" || k === "ArrowRight") { e.preventDefault(); focusPoint(at + (k === "ArrowLeft" ? -1 : 1)); }
  });
  wrap.append(el("div", { class: "legend" },
    el("span", {}, el("i", { class: "key sold" }), "Sold median"),
    el("span", {}, el("i", { class: "key asked" }), "Asking median")));
  return wrap;
}

/** Units by hour of day, viewer's time; the best 3 hours are gold and marked ▲. */
export function hourBars(byHour: number[], best: Set<number>, W: number) {
  const H = 132, base = 100;
  const top = Math.max(...byHour, 1);
  const slot = (W - 4) / 24;
  const { wrap, chart, show, hide } = frame(W, H, "Units sold by hour of day, your time");
  byHour.forEach((units, hour) => {
    const h = Math.max(units ? 3 : 1, Math.round((units / top) * 80));
    const bx = Math.round(2 + hour * slot + 2), bw = Math.max(2, Math.floor(slot - 4));
    chart.append(svg("rect", { x: bx, y: base - h, width: bw, height: h, class: best.has(hour) ? "bar best" : "bar" }));
    if (best.has(hour)) chart.append(svg("text", { x: bx + bw / 2, y: base - h - 5, "text-anchor": "middle", class: "best-mark" }, "▲"));
    const hit = svg("rect", { x: 2 + hour * slot, y: 0, width: slot, height: H, fill: "transparent" });
    hit.addEventListener("pointermove", () => show(`${hourLabel(hour)}: ${number(units)} sold`, bx + bw / 2, base - h));
    hit.addEventListener("pointerleave", hide);
    chart.append(hit);
    if (hour % 6 === 0) chart.append(svg("text", { x: bx, y: H - 10 }, hourLabel(hour)));
  });
  chart.append(svg("line", { class: "grid-line", x1: 2, x2: W - 2, y1: base + 0.5, y2: base + 0.5 }));
  return wrap;
}

export function dailyPrice(daily: DailyPoint[], W: number) {
  const H = 160;
  const points = daily.filter(d => d.median) as (DailyPoint & { median: number })[];
  if (points.length < 2) return el("p", { class: "caption" }, "Not enough sale days to chart yet.");
  const [low, high] = priceDomain(points.map(p => p.median));
  const pad = (high - low) * 0.1 || high * 0.1 || 1;
  const top = high + pad, bottom = Math.max(0, low - pad);
  const x = (i: number) => M.left + (i / (points.length - 1)) * (W - M.left - M.right);
  const y = (v: number) => M.top + ((top - Math.min(top, Math.max(bottom, v))) / (top - bottom)) * (H - M.top - M.bottom);
  const { wrap, chart, show, hide } = frame(W, H, "Median sale price by day");
  axes(chart, W, H, top, bottom, dayLabel(points[0].day), dayLabel(points[points.length - 1].day));
  chart.append(svg("path", { class: "line-sold", d: stepPath(points.map((p, i) => [x(i), y(p.median)])) }));
  points.forEach((p, i) => {
    chart.append(svg("rect", { class: "dot", x: x(i) - 3, y: y(p.median) - 3, width: 6, height: 6 }));
    const slot = (W - M.left - M.right) / (points.length - 1);
    const hit = svg("rect", { x: x(i) - slot / 2, y: 0, width: slot, height: H, fill: "transparent" });
    hit.addEventListener("pointermove", () => show(`${dayLabel(p.day)}: ${mesos(p.median)} median`, x(i), y(p.median)));
    hit.addEventListener("pointerleave", hide);
    chart.append(hit);
  });
  return wrap;
}

export function dailyUnits(daily: DailyPoint[], W: number) {
  const H = 160;
  if (daily.length < 2) return el("p", { class: "caption" }, "Not enough sale days to chart yet.");
  const top = Math.max(...daily.map(d => d.units || 0), 1);
  const slot = (W - M.left - M.right) / daily.length;
  const bw = Math.max(3, Math.min(Math.floor(slot - 4), 22));
  const y = (v: number) => M.top + ((top - v) / top) * (H - M.top - M.bottom);
  const { wrap, chart, show, hide } = frame(W, H, "Units sold by day");
  axes(chart, W, H, top, 0, dayLabel(daily[0].day), dayLabel(daily[daily.length - 1].day), number);
  daily.forEach((d, i) => {
    const bx = Math.round(M.left + i * slot + (slot - bw) / 2), by = Math.round(y(d.units || 0));
    chart.append(svg("rect", { class: "bar units", x: bx, y: by, width: bw, height: Math.max(0, H - M.bottom - by) }));
    const hit = svg("rect", { x: M.left + i * slot, y: 0, width: slot, height: H, fill: "transparent" });
    hit.addEventListener("pointermove", () => show(`${dayLabel(d.day)}: ${number(d.units)} sold`, bx + bw / 2, by));
    hit.addEventListener("pointerleave", hide);
    chart.append(hit);
  });
  return wrap;
}

/** Top 6 rooms or channels as bars. */
export function placeBars(title: string, places: Place[]) {
  const top = places.slice(0, 6);
  const most = Math.max(...top.map(p => p.sold), 1);
  return el("div", { class: "places" },
    el("h4", { class: "chart-title" }, title),
    top.length ? el("ul", { class: "place-list", role: "list" }, top.map((p, i) => el("li", { class: "place", title: `${p.sold} sold, ${p.open} still for sale` },
      el("span", { class: "place-name" }, p.place),
      el("span", { class: "place-bar", "aria-hidden": "true" }, el("i", { class: i === 0 ? "first" : "", style: { transform: `scaleX(${Math.max(0.03, p.sold / most)})` } })),
      el("b", { class: "num" }, number(p.sold), el("span", { class: "sr" }, " sold"))))) : el("p", { class: "caption" }, "None seen yet."));
}
