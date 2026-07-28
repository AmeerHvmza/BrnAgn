/**
 * Timezone-aware date helpers. All "today" math must go through the user's
 * stored IANA timezone (users.timezone), never the device's raw Date(), since
 * midnight rollover and streak correctness depend on it (spec 3.3).
 */

/** Returns 'yyyy-mm-dd' for "now" as observed in the given IANA timezone. */
export function todayInTimezone(timezone: string, referenceDate: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  // en-CA locale formats as yyyy-mm-dd directly.
  return formatter.format(referenceDate);
}

/** Whole-day difference between two 'yyyy-mm-dd' strings (b - a). */
export function daysBetween(aISODate: string, bISODate: string): number {
  const a = Date.UTC(...parseISODate(aISODate));
  const b = Date.UTC(...parseISODate(bISODate));
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = parseISODate(isoDate);
  const date = new Date(Date.UTC(y, m, d + days));
  return date.toISOString().slice(0, 10);
}

function parseISODate(iso: string): [number, number, number] {
  const [y, m, d] = iso.split('-').map(Number);
  return [y, m - 1, d];
}

/**
 * The day_number (1-indexed) that should currently be active, given the
 * program's start date and "today" in the user's timezone. Day 1 == the
 * start date itself.
 */
export function expectedDayNumber(programStartDate: string, timezone: string): number {
  const today = todayInTimezone(timezone);
  return daysBetween(programStartDate, today) + 1;
}
