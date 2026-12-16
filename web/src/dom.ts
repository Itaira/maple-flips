// Tiny DOM helpers. Attributes starting with "on" become listeners; null/undefined/false children and attributes are skipped.
type Child = Node | string | number | null | undefined | false | Child[];
type Attrs = Record<string, unknown>;

function apply(node: Element, attrs: Attrs) {
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value as EventListener);
    else if (key === "style" && typeof value === "object") Object.assign((node as HTMLElement).style, value);
    else node.setAttribute(key, value === true ? "" : String(value));
  }
}
function add(node: Element, children: Child[]) {
  for (const c of children.flat(Infinity as 1) as Child[]) {
    if (c === null || c === undefined || c === false) continue;
    node.append(typeof c === "number" ? String(c) : (c as Node | string));
  }
}
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  apply(node, attrs); add(node, children);
  return node;
}
export function svg(tag: string, attrs: Attrs = {}, ...children: Child[]): SVGElement {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  apply(node, attrs); add(node, children);
  return node as SVGElement;
}
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
export const calm = () => reducedMotion.matches;
