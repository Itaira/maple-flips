// Full-page views besides the dashboard: the custom 404 for unknown hash routes.
import { el } from "../dom";
import { leaf } from "../pixel";

const LINKS: [string, string][] = [["#/flips", "Best flips"], ["#/steals", "Fresh steals"], ["#/rising", "Rising"], ["#/deals", "Live deals"], ["#/watch", "Worth watching"], ["#/favourites", "Favourites"]];

export function notFound() {
  const path = el("code", { class: "lost-path" });
  const view = el("section", { class: "lost shell", "aria-labelledby": "lost-title" },
    el("div", { class: "lost-plate plate", "aria-hidden": "true" }, el("span", { class: "lost-leaf" }, leaf(120)), el("span", { class: "lost-dither" })),
    el("div", { class: "lost-text" },
      el("p", { class: "lost-code", "aria-hidden": "true" }, "404"),
      el("h1", { id: "lost-title", class: "page-title" }, "This page isn't on the map."),
      el("p", { class: "lost-sub" }, "There's nothing at ", path, ". The link may be old or mistyped."),
      el("div", { class: "actions" }, el("a", { class: "btn primary", href: "#/" }, "Back to the dashboard")),
      el("nav", { class: "lost-links", "aria-label": "Sections" }, el("p", {}, "Or jump to a section:"),
        el("ul", { role: "list" }, LINKS.map(([href, label]) => el("li", {}, el("a", { href }, label)))))));
  return { view, show(hash: string) { path.textContent = hash || "#"; } };
}
