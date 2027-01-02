export function calendarDate(date: Date): string {
  return date.toISOString().slice(0, 10).replaceAll('-', '');
}

export function calendarEndDate(date: Date, endDate?: Date): string {
  const lastDay = endDate ? new Date(endDate) : new Date(date);
  lastDay.setUTCDate(lastDay.getUTCDate() + 1);
  return calendarDate(lastDay);
}

export { escapeCalendarText, foldCalendarLine } from './calendarExport.mjs';

export function upcomingEvents<T extends { data: { date: Date; endDate?: Date } }>(
  events: T[],
  now = new Date(),
): T[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return events
    .filter((event) => (event.data.endDate ?? event.data.date).getTime() >= today)
    .sort((a, b) => a.data.date.getTime() - b.data.date.getTime());
}
