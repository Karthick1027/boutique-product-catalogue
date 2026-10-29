import { site } from "@/config/site";

const DAY_MS = 24 * 60 * 60 * 1000;

export const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** Calendar date ("YYYY-MM-DD") of an instant in the bakery's time zone. */
export function toIsoDateInZone(instant: Date, timeZone: string = site.timeZone): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/** Parses "YYYY-MM-DD" as a UTC midnight so weekday maths is time-zone independent. */
function parseIsoDate(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso ? null : date;
}

function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  return new Date(date.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function weekdayOf(iso: string): number | null {
  const date = parseIsoDate(iso);
  return date ? date.getUTCDay() : null;
}

export type SchedulingRules = {
  leadTimeHours: number;
  orderingDays: number[];
  maxAdvanceDays: number;
  timeZone?: string;
};

/**
 * Earliest date a customer may request: the calendar date reached after the
 * lead time, rolled forward to the next day the bakery takes orders for.
 * Final timing is always confirmed by the bakery on WhatsApp.
 */
export function earliestOrderDate(now: Date, rules: SchedulingRules): string {
  const timeZone = rules.timeZone ?? site.timeZone;
  let candidate = toIsoDateInZone(new Date(now.getTime() + rules.leadTimeHours * 60 * 60 * 1000), timeZone);
  if (rules.orderingDays.length === 0) return candidate;
  for (let i = 0; i < 7; i++) {
    const weekday = weekdayOf(candidate);
    if (weekday !== null && rules.orderingDays.includes(weekday)) return candidate;
    candidate = addDays(candidate, 1);
  }
  return candidate;
}

export function latestOrderDate(now: Date, rules: SchedulingRules): string {
  return addDays(toIsoDateInZone(now, rules.timeZone ?? site.timeZone), rules.maxAdvanceDays);
}

/** Returns an error message, or null when the date is acceptable. */
export function validateOrderDate(iso: string, now: Date, rules: SchedulingRules): string | null {
  const date = parseIsoDate(iso);
  if (!date) return "Choose a valid date.";
  const earliest = earliestOrderDate(now, rules);
  if (iso < earliest) return `The earliest available date is ${formatDisplayDate(earliest)}.`;
  if (iso > latestOrderDate(now, rules)) return `Please choose a date within the next ${rules.maxAdvanceDays} days.`;
  const weekday = date.getUTCDay();
  if (!rules.orderingDays.includes(weekday)) return `The bakery doesn't take orders for ${weekdayNames[weekday]}s.`;
  return null;
}

const shortWeekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * "2026-11-02" → "Mon, 2 Nov 2026". Built by hand rather than with Intl so the
 * server (WhatsApp message) and every browser render exactly the same text.
 */
export function formatDisplayDate(iso: string): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  return `${shortWeekdays[date.getUTCDay()]}, ${date.getUTCDate()} ${shortMonths[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** 0 → "same day", 24 → "1 day", 36 → "36 hours", 72 → "3 days". */
export function formatLeadTime(hours: number): string {
  if (hours <= 0) return "same day";
  if (hours % 24 === 0) {
    const days = hours / 24;
    return days === 1 ? "1 day" : `${days} days`;
  }
  return hours === 1 ? "1 hour" : `${hours} hours`;
}
