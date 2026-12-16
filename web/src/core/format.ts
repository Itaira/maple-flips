// Number and time formatting, same rules as the current dashboard.
const nil = (v: unknown): v is null | undefined => v === null || v === undefined;

export function mesos(v: number | null | undefined): string {
  if (nil(v)) return "–";
  if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(Math.abs(v) >= 1e7 ? 1 : 2) + "m";
  if (Math.abs(v) >= 100) return Math.round(v).toLocaleString("en-US");
  return String(+v.toFixed(2));
}
export const number = (v: number | null | undefined) => (nil(v) ? "–" : Math.round(v).toLocaleString("en-US"));
export const days = (v: number | null | undefined) => (nil(v) ? "–" : (v < 10 ? v.toFixed(1) : Math.round(v)) + "d");
export function percent(v: number | null | undefined): string {
  if (nil(v)) return "–";
  const r = Math.round(v * 100);
  return (r > 0 ? "+" : r < 0 ? "−" : "") + Math.abs(r) + "%";
}
export function ago(seconds: number, now = Date.now()): string {
  const minutes = Math.round((now / 1000 - seconds) / 60);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + " min ago";
  return Math.round(minutes / 6) / 10 + " hours ago";
}
export const hourLabel = (hour: number) => new Date(2000, 0, 1, hour).toLocaleTimeString([], { hour: "numeric" });
export const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);
/** "Ch 7 · FM 14 · KrAzY" */
export const place = (d: { channel: number | null; room: string | null; owner?: string | null }) =>
  [d.channel ? "Ch " + d.channel : null, d.room, d.owner].filter(Boolean).join(" · ");
