/**
 * Calculate working days between two dates (inclusive),
 * skipping weekends (Sat/Sun) and public holidays.
 */
export function calculateWorkingDays(from: string, to: string, holidayDates: string[]): number {
  const holidaySet = new Set(holidayDates);
  let count = 0;
  const cur = new Date(from);
  const end = new Date(to);
  while (cur <= end) {
    const dow = cur.getDay(); // 0=Sun, 6=Sat
    const iso = cur.toISOString().slice(0, 10);
    if (dow !== 0 && dow !== 6 && !holidaySet.has(iso)) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

/**
 * Returns a human-readable breakdown string.
 * e.g. "12 Jun – 17 Jun → 4 working days (2 weekends skipped)"
 */
export function workingDaysSummary(from: string, to: string, holidayDates: string[]): {
  working: number;
  weekends: number;
  holidays: number;
} {
  const holidaySet = new Set(holidayDates);
  let working = 0, weekends = 0, holidays = 0;
  const cur = new Date(from);
  const end = new Date(to);
  while (cur <= end) {
    const dow = cur.getDay();
    const iso = cur.toISOString().slice(0, 10);
    if (dow === 0 || dow === 6) weekends++;
    else if (holidaySet.has(iso)) holidays++;
    else working++;
    cur.setDate(cur.getDate() + 1);
  }
  return { working, weekends, holidays };
}
