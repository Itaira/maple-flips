// The only place the maplestory.market ref code lives (compliance #2).
// [MM_REF: the key's ref code from maplestory.market's Account page]
export const MM_REF = "";

/** Builds every maplestory.market URL. Adds `?ref=` only when MM_REF is set. */
export function mm(path = "") {
  const url = new URL(path.replace(/^\//, ""), "https://maplestory.market/");
  if (MM_REF) url.searchParams.set("ref", MM_REF);
  return url.toString();
}
export const mmItem = (id: number) => mm(`items/${id}`);
