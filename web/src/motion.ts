// Motion helpers for Pixel Atelier. Transform and opacity only; every effect has a reduced-motion fallback.
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { calm } from "./dom";

gsap.registerPlugin(Flip, ScrollTrigger);
export { gsap, Flip, ScrollTrigger };

export const MORPH = { duration: 0.42, ease: "back.out(1.4)" };
export const FLIP_CAP = 30;

/** Cards lean up to 6° toward the pointer (fine pointers only, never with reduced motion). */
export function tilt(card: HTMLElement, target: HTMLElement) {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const rx = gsap.quickTo(target, "rotationX", { duration: 0.3, ease: "power2.out" });
  const ry = gsap.quickTo(target, "rotationY", { duration: 0.3, ease: "power2.out" });
  gsap.set(target, { transformPerspective: 900 });
  // Read the card's box once per hover (not on every move), so pointermove only writes.
  let b: DOMRect | null = null;
  card.addEventListener("pointerenter", () => { b = card.getBoundingClientRect(); });
  card.addEventListener("pointermove", e => {
    if (calm()) return;
    b ??= card.getBoundingClientRect();
    const px = (e.clientX - b.left) / b.width - 0.5, py = (e.clientY - b.top) / b.height - 0.5;
    ry(px * 12); rx(-py * 12); // ±6°
  });
  card.addEventListener("pointerleave", () => { b = null; rx(0); ry(0); });
}

/** Buttons squish on press (0.96) and spring back. One delegated listener for the whole page. */
export function installSquish(root: Document | HTMLElement = document) {
  const pick = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>("button, .btn, [data-squish]");
  root.addEventListener("pointerdown", e => {
    const b = pick(e);
    if (!b || calm() || (b as HTMLButtonElement).disabled) return;
    gsap.to(b, { scale: 0.96, duration: 0.09, ease: "power2.out", overwrite: "auto" });
    const up = () => { gsap.to(b, { scale: 1, duration: 0.3, ease: "elastic.out(1.1, 0.45)", overwrite: "auto" }); b.removeEventListener("pointerup", up); b.removeEventListener("pointerleave", up); };
    b.addEventListener("pointerup", up); b.addEventListener("pointerleave", up);
  });
}

/** Animate a re-ordered list with Flip, capped at ~30 elements (the rest snap). */
export function flipReorder(container: HTMLElement, update: () => void) {
  if (calm()) { update(); return; }
  const before = [...container.children].slice(0, FLIP_CAP) as HTMLElement[];
  const state = Flip.getState(before);
  update();
  const after = ([...container.children] as HTMLElement[]).slice(0, FLIP_CAP);
  Flip.from(state, {
    targets: after, duration: 0.38, ease: "back.out(1.1)", absolute: false, nested: false,
    onEnter: els => gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out", stagger: 0.012 }),
  });
}

/** Category switch: a short staggered rise for the first cards, a crossfade with reduced motion. */
export function enter(els: Element[]) {
  const first = els.slice(0, 16);
  if (!first.length) return;
  if (calm()) { gsap.fromTo(first, { opacity: 0 }, { opacity: 1, duration: 0.2 }); return; }
  gsap.fromTo(first, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.32, ease: "power2.out", stagger: 0.02, clearProps: "transform,opacity" });
}
