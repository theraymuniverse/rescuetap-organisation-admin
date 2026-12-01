/**
 * The sample data is anchored to a fixed "now" so the demo always reads the
 * same way (it mirrors the design canvas): Tuesday, Nov 10 2026, 16:48.
 * Replace with real timestamps when wiring a live API.
 */
export const DEMO_TODAY_ISO = "2026-11-10";
export const DEMO_TOMORROW_ISO = "2026-11-11";
export const DEMO_TODAY_LABEL = "Nov 10, 2026";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

let tick = 0;
/** Advances a demo clock a minute per action, starting at 16:48. */
export function demoNow(): string {
  const m = 48 + Math.min(11, ++tick);
  return `16:${String(m).padStart(2, "0")}`;
}

export function dayLabel(iso: string): string {
  if (iso === DEMO_TODAY_ISO) return "Today";
  if (iso === DEMO_TOMORROW_ISO) return "Tomorrow";
  const [, mm, dd] = iso.split("-");
  return `${MONTHS[Number(mm) - 1]} ${Number(dd)}`;
}
