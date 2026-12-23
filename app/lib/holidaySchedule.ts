/**
 * Holiday Campaign Schedule
 * Active through Jan 1, 2027 23:59:59 EST (2027-01-02T04:59:59Z).
 * Automatically reverts the storefront back to its normal state on Jan 2, 2027.
 */
const HOLIDAY_START_MS = Date.UTC(2026, 11, 15, 0, 0, 0); // Dec 15, 2026 00:00 UTC
const HOLIDAY_END_MS = Date.UTC(2027, 0, 2, 4, 59, 59); // Jan 1, 2027 23:59:59 EST

export function isHolidaySeasonActive(now: Date = new Date()): boolean {
  const ts = now.getTime();
  return ts >= HOLIDAY_START_MS && ts <= HOLIDAY_END_MS;
}

export const NEW_YEAR_TARGET_ISO = '2027-01-01T00:00:00-05:00';
