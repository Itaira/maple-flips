// Pixel-art pieces drawn in code: the dithered glow plate, the glove cursor, the maple leaf, the stepped plate frames.
// Ported from the pre-redesign page (old-site/flipbot/static/index.html: BAYER, artColor, startHalo, pixelArt, gloveCursor)
// and restyled for Pixel Atelier (warm two-tone glow, a slow 4 s breath, plum-outlined glove).
import { calm, reducedMotion, svg } from "./dom";

export type RGB = [number, number, number];
export const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
const threshold = (x: number, y: number) => (BAYER[(y % 8) * 8 + (x % 8)] + 0.5) / 64;
const WARM: RGB = [255, 176, 120]; // used until (or instead of) the sprite's own colour

/** The sprite's dominant colour, weighted toward saturated pixels and lifted so it glows. */
export function artColor(img: HTMLImageElement): RGB {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 24;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.drawImage(img, 0, 0, 24, 24);
    const { data } = context.getImageData(0, 0, 24, 24);
    let red = 0, green = 0, blue = 0, weight = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const saturation = Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
      const w = 1 + (saturation * saturation) / 400;
      red += data[i] * w; green += data[i + 1] * w; blue += data[i + 2] * w; weight += w;
    }
    if (!weight) return WARM;
    const color: RGB = [red / weight, green / weight, blue / weight];
    const lift = 235 / Math.max(...color, 1);
    return color.map(c => Math.min(255, c * lift)) as RGB;
  } catch { return WARM; }
}
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i] - v) * t) as RGB;
const rgb = ([r, g, b]: RGB, alpha = 1) => `rgb(${r | 0} ${g | 0} ${b | 0} / ${alpha})`;

/**
 * An ordered-dither halo on a tiny canvas (upscaled with image-rendering: pixelated, so every cell is a visible pixel).
 * Animated halos breathe on a 4 s loop; they only repaint while on screen, in a visible tab, without reduced motion.
 */
export class Halo {
  color: RGB = WARM;
  visible = false;
  seenOnce = false;
  private context: CanvasRenderingContext2D;
  constructor(public canvas: HTMLCanvasElement, public animated: boolean, private cells = 64, private seed = Math.random() * 4000) {
    canvas.width = canvas.height = cells;
    this.context = canvas.getContext("2d")!;
    this.paint(0);
  }
  useArt(img: HTMLImageElement) {
    const go = () => { if (img.naturalWidth) { this.color = artColor(img); this.paint(performance.now()); } };
    if (img.complete) go(); else img.addEventListener("load", go, { once: true });
  }
  paint(time: number) {
    const { context, cells } = this;
    const t = calm() || !this.animated ? this.seed : time + this.seed;
    context.clearRect(0, 0, cells, cells);
    const center = (cells - 1) / 2;
    const breath = 0.92 + 0.08 * Math.sin((t / 4000) * Math.PI * 2); // the 4 s breath
    const inner = rgb(this.color), outer = rgb(mix(this.color, [255, 122, 69], 0.45), 0.55);
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        const dx = x - center, dy = y - center;
        const distance = Math.hypot(dx, dy) / (center * breath);
        if (distance > 1) continue;
        const angle = Math.atan2(dy, dx);
        const ripple = Math.sin(angle * 3 + t / 2200) * 0.07 + Math.sin(distance * 9 - t / 1500) * 0.05;
        const level = Math.pow(1 - distance, 1.15) * 0.9 + ripple * (1 - distance);
        const cut = threshold(x, y);
        if (level > cut) { context.fillStyle = inner; context.fillRect(x, y, 1, 1); }
        else if (level * 1.9 > cut) { context.fillStyle = outer; context.fillRect(x, y, 1, 1); }
      }
    }
  }
}

const live = new Set<Halo>();
let looping = false, last = 0;
const seen = new IntersectionObserver(entries => {
  for (const e of entries) for (const h of live) if (h.canvas === e.target) {
    h.visible = e.isIntersecting;
    if (!h.canvas.isConnected && !e.isIntersecting && h.seenOnce) { live.delete(h); seen.unobserve(h.canvas); }
    if (e.isIntersecting) h.seenOnce = true;
  }
  kick();
});
function frame(time: number) {
  for (const h of live) if (h.visible && !h.canvas.isConnected) { live.delete(h); seen.unobserve(h.canvas); }
  const active = [...live].filter(h => h.visible);
  if (!active.length || document.hidden || calm()) { looping = false; return; }
  if (time - last > 90) { last = time; for (const h of active) h.paint(time); }
  requestAnimationFrame(frame);
}
function kick() { if (!looping && !document.hidden && !calm()) { looping = true; requestAnimationFrame(frame); } }
document.addEventListener("visibilitychange", kick);
reducedMotion.addEventListener("change", () => { for (const h of live) h.paint(0); kick(); });

/** Animated halo: joins the shared loop (paused offscreen, in hidden tabs and with reduced motion). */
export function breathe(h: Halo) { h.animated = true; live.add(h); seen.observe(h.canvas); kick(); }
export function still(h: Halo) { h.animated = false; live.delete(h); seen.unobserve(h.canvas); h.paint(0); }

// ---------- Stepped plate frames (border-image), so every plate has a 2 px pixel-step border and ~14 px corners ----------
const CORNER = { big: [4, 2, 1, 1, 0, 0, 0], small: [2, 1, 0] };
/** A 9-slice SVG of a stepped rounded rect: 1 cell = 2 px. Returns a CSS `url()`. */
export function stepFrame(fill: string, edge: string, shine: string | null, kind: keyof typeof CORNER = "big") {
  const inset = CORNER[kind], k = inset.length, n = k * 2 + 2;
  const inside = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= n || y >= n) return false;
    const dx = Math.min(x, n - 1 - x), dy = Math.min(y, n - 1 - y);
    return !(dy < k && dx < inset[dy]);
  };
  let rects = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!inside(x, y)) continue;
    const border = !inside(x + 1, y) || !inside(x - 1, y) || !inside(x, y + 1) || !inside(x, y - 1);
    const top = !border && shine && !inside(x, y - 2);
    rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${border ? edge : top ? shine : fill}"/>`;
  }
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${n * 2}" height="${n * 2}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges">${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
}
/** Slice size in px for a frame kind (used by the CSS as border-image-slice and width). */
export const frameSlice = (kind: keyof typeof CORNER) => CORNER[kind].length * 2;

// ---------- Maple leaf logo (the site's own pixel leaf, not Nexon's) ----------
const LEAF = ["....#....", "...###...", ".#.###.#.", "###.#.###", ".#######.", "..#####..", "...###...", "....#....", "....#...."];
export function leaf(size = 24) {
  const s = svg("svg", { viewBox: "0 0 9 9", width: size, height: size, "shape-rendering": "crispEdges", "aria-hidden": "true", class: "leaf" });
  LEAF.forEach((line, y) => [...line].forEach((cell, x) => { if (cell === "#") s.append(svg("rect", { x, y, width: 1, height: 1, fill: "currentColor" })); }));
  return s;
}

// ---------- Missing-icon tile: a dithered pixel pouch silhouette, so a 404 still looks like an item ----------
const POUCH = [
  "....oooo....", "...offffo...", "....oooo....", "...offffo...", "..offffffo..", ".offffffffo.",
  "offffffffffo", "offffffffffo", "offffffffffo", "offffffffffo", ".offffffffo.", "..oooooooo..",
];
export function pouchTile() {
  const s = svg("svg", { viewBox: "0 0 12 12", "shape-rendering": "crispEdges", "aria-hidden": "true", class: "pouch" });
  POUCH.forEach((line, y) => [...line].forEach((cell, x) => {
    if (cell === "o") s.append(svg("rect", { x, y, width: 1, height: 1, class: "pouch-edge" }));
    else if (cell === "f") {
      const light = 1 - (x + y) / 22; // lit from the top left, ordered-dithered
      if (light > threshold(x, y)) s.append(svg("rect", { x, y, width: 1, height: 1, class: "pouch-fill" }));
    }
  }));
  return s;
}

// ---------- The glove cursor: [from x, from y, to x, to y, radius] capsules on a 24×26 grid ----------
type Art = { shape: number[][]; creases: number[][] };
const GLOVE: Art = {
  shape: [[3, 2.5, 10.5, 12, 2.3], [13, 15, 13.5, 15.5, 6.6], [15, 12.5, 17, 16, 4.6], [7.5, 15, 11, 18, 2.2], [17, 22, 20.5, 19.5, 2.4]],
  creases: [[11, 12, 13.5, 14], [15, 11, 17.2, 13.2], [9.6, 16.4, 12.6, 18], [15, 21, 18.8, 17.8]],
};
const GLOVE_OPEN: Art = {
  shape: [[8, 3, 11, 13, 2.1], [14, 2, 14.2, 12, 2.1], [19.5, 4, 17.2, 13, 2], [3, 13, 9.5, 18, 2.1], [13.5, 16, 14, 17, 6.2], [17.5, 23, 21, 20.5, 2.3]],
  creases: [[9.2, 16.8, 11.4, 18.4], [15.2, 22, 19.2, 18.8]],
};
function capsuleDistance(x: number, y: number, [ax, ay, bx, by, radius]: number[]) {
  const dx = bx - ax, dy = by - ay;
  const along = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - along * dx, y - ay - along * dy) - radius;
}
function pixelArt({ shape, creases }: Art, scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 24 * scale; canvas.height = 26 * scale;
  const context = canvas.getContext("2d")!;
  const inside = (x: number, y: number) => shape.some(part => capsuleDistance(x, y, part) <= 0);
  for (let y = 0; y < 26; y++) for (let x = 0; x < 24; x++) {
    let color: string | null = null;
    if (!inside(x, y)) { if (inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1) || inside(x, y - 1)) color = "#2a1a33"; }
    else if (creases.some(line => capsuleDistance(x, y, [...line, 0.4]) <= 0)) color = "#d9c4b8";
    else if (!inside(x + 1, y + 1)) color = "#cdb6c8";
    else if (!inside(x + 2, y + 2)) color = "#efe1d6";
    else color = "#fffaf3";
    if (color) { context.fillStyle = color; context.fillRect(x * scale, y * scale, scale, scale); }
  }
  return canvas.toDataURL("image/png");
}
// The fingertip is the click point, and it stays put when the hand opens on a click.
function gloveCursor(art: Art) {
  const sharp = `-webkit-image-set(url("${pixelArt(art, 1)}") 1x, url("${pixelArt(art, 2)}") 2x) 2 1, auto`;
  return CSS.supports("cursor", sharp) ? sharp : `url("${pixelArt(art, 1)}") 2 1, auto`;
}
export function installGlove() {
  const root = document.documentElement.style;
  root.setProperty("--glove", gloveCursor(GLOVE));
  root.setProperty("--glove-press", gloveCursor(GLOVE_OPEN));
}
