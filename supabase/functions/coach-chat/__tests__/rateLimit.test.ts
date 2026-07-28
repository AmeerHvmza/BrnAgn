import { startOfDayInTimezone } from '../rateLimit';

describe('startOfDayInTimezone', () => {
  it('returns exact UTC midnight for the UTC timezone', () => {
    const now = new Date('2026-03-15T14:32:00.000Z');
    const result = startOfDayInTimezone('UTC', now);
    expect(result.toISOString()).toBe('2026-03-15T00:00:00.000Z');
  });

  it('accounts for a positive offset (Asia/Karachi, UTC+5, no DST)', () => {
    // 2026-03-15T14:32:00Z is 2026-03-15T19:32:00 in Asia/Karachi (+05:00).
    // Local midnight that day is 2026-03-14T19:00:00Z.
    const now = new Date('2026-03-15T14:32:00.000Z');
    const result = startOfDayInTimezone('Asia/Karachi', now);
    expect(result.toISOString()).toBe('2026-03-14T19:00:00.000Z');
  });

  it('accounts for a negative offset (America/New_York)', () => {
    // 2026-01-10T04:30:00Z is 2026-01-09T23:30:00 in America/New_York (EST, -05:00).
    // Local midnight for Jan 9 is 2026-01-09T05:00:00Z.
    const now = new Date('2026-01-10T04:30:00.000Z');
    const result = startOfDayInTimezone('America/New_York', now);
    expect(result.toISOString()).toBe('2026-01-09T05:00:00.000Z');
  });

  it('a message sent 1 minute before local midnight falls before todays boundary, 1 minute after falls on/after it', () => {
    const justBeforeMidnightUTC = new Date('2026-03-14T23:59:00.000Z');
    const justAfterMidnightUTC = new Date('2026-03-15T00:01:00.000Z');
    const boundary = startOfDayInTimezone('UTC', justAfterMidnightUTC);

    expect(justBeforeMidnightUTC.getTime() < boundary.getTime()).toBe(true);
    expect(justAfterMidnightUTC.getTime() >= boundary.getTime()).toBe(true);
  });
});
