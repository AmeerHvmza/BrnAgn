/**
 * Pure date-boundary helper -- deliberately has zero Deno-specific APIs so it
 * can be unit-tested under Jest/Node exactly like the client's src/lib/date.ts,
 * even though this file ships inside a Deno Edge Function.
 *
 * Mirrors the client's timezone-correctness requirement (spec 3.3): a user's
 * daily message cap must reset at midnight in *their* timezone, not UTC or
 * server-local time, or a user near a timezone boundary gets an inconsistent
 * cap window.
 */

/**
 * The UTC instant corresponding to local midnight of "now" in the given IANA
 * timezone. DST-safe: derives the timezone's current offset from `now` itself
 * rather than assuming a fixed offset.
 */
export function startOfDayInTimezone(timezone: string, now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(now);

  const get = (type: string): number => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const year = get('year');
  const month = get('month') - 1;
  const day = get('day');

  // Treating the timezone's current wall-clock reading as if it were UTC gives
  // us "now shifted by the offset" -- subtracting the real `now` isolates that
  // offset (including DST), which we then apply to local midnight.
  const localWallClockAsUTC = Date.UTC(year, month, day, get('hour'), get('minute'), get('second'));
  const offsetMs = localWallClockAsUTC - now.getTime();
  const localMidnightAsUTC = Date.UTC(year, month, day, 0, 0, 0);
  return new Date(localMidnightAsUTC - offsetMs);
}
