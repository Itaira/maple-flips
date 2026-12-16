// Small shared pieces: sprites, glow plates, signal chips, the favourite star, trend text and sparklines.
import { SIGNAL_HELP, SIGNAL_KIND, capitalize, favourites, iconUrl, priceDomain } from "../core";
import type { DailyPoint, Signal } from "../core";
import { el, svg } from "../dom";
import { Halo, breathe, pouchTile } from "../pixel";
import { emit } from "../state";

/**
 * A sprite at an integer scale (the CSS sets --s per size and breakpoint, and --w/--h are the icon's own pixels),
 * with a dithered pouch silhouette instead of a broken image. Width/height attributes are set up front (icons are ~32 px)
 * and corrected to the real size on load.
 */
const missing = new Set<number>(); // icons that 404'd this session: don't ask again
const SCALE = { list: 1, mini: 2, card: 4, hero: 6, detail: 6 } as const;
export function sprite(id: number, size: keyof typeof SCALE, onArt?: (img: HTMLImageElement | null) => void) {
  const box = el("span", { class: `sprite sprite-${size}` });
  if (missing.has(id)) {
    box.append(el("span", { class: "blank" }, pouchTile())); box.classList.add("missing");
    if (onArt) queueMicrotask(() => onArt(null));
    return box;
  }
  const k = SCALE[size], eager = size === "hero" || size === "detail";
  const img = el("img", { src: iconUrl(id), alt: "", width: 32 * k, height: 32 * k, decoding: "async", loading: eager ? "eager" : "lazy", draggable: "false" });
  img.addEventListener("load", () => {
    img.width = img.naturalWidth * k; img.height = img.naturalHeight * k;
    box.style.setProperty("--w", String(img.naturalWidth));
    box.style.setProperty("--h", String(img.naturalHeight));
    box.classList.add("ok");
    onArt?.(img);
  }, { once: true });
  img.addEventListener("error", () => { missing.add(id); img.replaceWith(el("span", { class: "blank" }, pouchTile())); box.classList.add("missing"); onArt?.(null); }, { once: true });
  box.append(img);
  return box;
}

export type Plate = { el: HTMLElement; halo: Halo };
/** An item on its dithered glow plate, tinted from its own sprite. */
export function plate(id: number, size: "mini" | "card" | "hero" | "detail", opts: { animated?: boolean; flip?: string } = {}): Plate {
  const canvas = el("canvas", { class: "halo", "aria-hidden": "true" });
  const cells = size === "mini" ? 32 : size === "card" ? 48 : 64;
  const halo = new Halo(canvas, !!opts.animated, cells);
  const node = el("div", { class: `plate plate-${size}`, "data-flip-id": opts.flip ?? `plate-${id}` }, canvas,
    sprite(id, size, img => { if (img) halo.useArt(img); else { halo.color = [150, 128, 170]; halo.paint(0); } }));
  if (opts.animated) breathe(halo);
  return { el: node, halo };
}

/** Signal chips. With `oneLine`, chips that won't fit one line fold into a "+N" chip whose tooltip lists them. */
export function chips(signals: Signal[], oneLine = false) {
  if (!signals.length) return oneLine ? el("ul", { class: "chips one-line", "aria-hidden": "true" }) : null;
  let shown = signals;
  if (oneLine) {
    let budget = 20; shown = [];
    for (const s of signals) { if (shown.length && budget - s.length < 0) break; shown.push(s); budget -= s.length; }
  }
  const rest = signals.slice(shown.length);
  const chip = (s: Signal) => el("li", { class: `chip ${SIGNAL_KIND[s] ?? "plain"}`, title: SIGNAL_HELP[s] },
    el("span", { class: "chip-mark", "aria-hidden": "true" }, SIGNAL_KIND[s] === "good" ? "+" : SIGNAL_KIND[s] === "bad" ? "−" : "·"),
    capitalize(s));
  return el("ul", { class: oneLine ? "chips one-line" : "chips", "aria-label": "Signals" }, shown.map(chip),
    rest.length ? el("li", { class: "chip more-chip", title: rest.map(s => `${capitalize(s)}: ${SIGNAL_HELP[s]}`).join("\n") },
      `+${rest.length}`, el("span", { class: "sr" }, ` more: ${rest.map(capitalize).join(", ")}`)) : null);
}

/** ★ toggle. Every star for the same item stays in sync through the "favourites" event. */
export function star(id: number, name: string, extra = "") {
  const b = el("button", { class: `star ${extra}`, type: "button", "data-star": id });
  const sync = () => {
    const on = favourites.has(id);
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", on ? `Remove ${name} from favourites` : `Add ${name} to favourites`);
    b.title = on ? "In your favourites" : "Add to favourites";
    b.textContent = on ? "★" : "☆";
  };
  sync();
  b.addEventListener("click", e => {
    e.stopPropagation();
    favourites.toggle(id);
    document.querySelectorAll<HTMLButtonElement>(`[data-star="${id}"]`).forEach(s => s.dispatchEvent(new Event("sync")));
    emit("favourites");
  });
  b.addEventListener("sync", sync);
  return b;
}

/** ▲ 27% / ▼ 9% / → Flat. Never colour alone. */
export function trend(value: number | null | undefined) {
  if (value === null || value === undefined) return el("span", { class: "trend-text" }, "–");
  const r = Math.round(value * 100);
  if (r === 0) return el("span", { class: "trend-text" }, "→ Flat");
  return el("span", { class: `trend-text ${r > 0 ? "up" : "down"}` }, (r > 0 ? "▲ " : "▼ ") + Math.abs(r) + "%");
}

/** 7-day median price, drawn as pixel steps. */
export function sparkline(daily: DailyPoint[], w = 64, h = 22) {
  const points = daily.map(d => d.median).filter((v): v is number => !!v);
  if (points.length < 2) return el("span", { class: "spark-empty", "aria-hidden": "true" });
  const [low, high] = priceDomain(points);
  const span = high - low || 1;
  const s = svg("svg", { class: "spark", viewBox: `0 0 ${w} ${h}`, width: w, height: h, "aria-hidden": "true", "shape-rendering": "crispEdges" });
  const step = Math.floor((w - 4) / points.length);
  let d = "";
  points.forEach((v, i) => {
    const y = Math.round(2 + (1 - (Math.min(high, Math.max(low, v)) - low) / span) * (h - 6));
    const x = 2 + i * step;
    d += (i ? `H${x}V${y}` : `M${x},${y}`) + `H${x + step}`;
  });
  s.append(svg("path", { d, fill: "none", stroke: "currentColor", "stroke-width": 2 }));
  return s;
}
