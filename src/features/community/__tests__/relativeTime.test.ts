import { formatRelativeTime } from '../relativeTime';

describe('formatRelativeTime', () => {
  const now = new Date('2026-01-10T12:00:00.000Z').getTime();

  it('returns "just now" for under a minute', () => {
    expect(formatRelativeTime(new Date(now - 30_000).toISOString(), now)).toBe('just now');
  });

  it('returns minutes for under an hour', () => {
    expect(formatRelativeTime(new Date(now - 5 * 60_000).toISOString(), now)).toBe('5m ago');
  });

  it('returns hours for under a day', () => {
    expect(formatRelativeTime(new Date(now - 3 * 60 * 60_000).toISOString(), now)).toBe('3h ago');
  });

  it('returns days for a day or more', () => {
    expect(formatRelativeTime(new Date(now - 2 * 24 * 60 * 60_000).toISOString(), now)).toBe('2d ago');
  });
});
