/** Calendar math uses UTC only as a timezone-independent representation of a day. */
export function calendarDate(year: number, month: number, day: number) {
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}
export function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}
export function addDays(date: Date, amount: number) {
  return calendarDate(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + amount,
  );
}
export function addMonths(date: Date, amount: number) {
  const first = calendarDate(
    date.getUTCFullYear(),
    date.getUTCMonth() + amount,
    1,
  );
  const last = calendarDate(
    first.getUTCFullYear(),
    first.getUTCMonth() + 1,
    0,
  ).getUTCDate();
  return calendarDate(
    first.getUTCFullYear(),
    first.getUTCMonth(),
    Math.min(date.getUTCDate(), last),
  );
}
export function parseDateTime(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match.map(Number);
  if (
    year < 1 ||
    year > 9999 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    hour > 23 ||
    minute > 59
  )
    return null;
  const date = calendarDate(year, month - 1, day);
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? { date, hour, minute }
    : null;
}
export function philippineToday() {
  const shifted = new Date(Date.now() + 8 * 3600000);
  return calendarDate(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate(),
  );
}
export function calendarWeeks(month: Date) {
  const first = calendarDate(month.getUTCFullYear(), month.getUTCMonth(), 1);
  const start = addDays(first, -first.getUTCDay());
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)),
  );
}
