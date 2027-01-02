export const timeZone = 'America/Chicago';
const isoDay = new Intl.DateTimeFormat('sv-SE', { timeZone, dateStyle: 'short' });
const civilClock = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
});
export const localDay = (date) => isoDay.format(date);
export const plusDays = (date, n) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
export const weekendStart = (date) => plusDays(date, 6 - (new Date(date).getUTCDay() || 7));
export function atLocalTime(day, time) {
  // For sample events and day boundaries, align the UTC instant to the desired wall clock.
  const wanted = Date.parse(day + 'T' + time + ':00Z');
  let instant = wanted;
  for (let pass = 0; pass < 2; pass++) {
    instant += wanted - Date.parse(localDay(instant) + 'T' + civilClock.format(instant) + ':00Z');
  }
  return new Date(instant).toISOString();
}

// Cached events can end before the next request. All-day end dates are exclusive.
export function upcoming(events, now = Date.now()) {
  const day = localDay(now);
  return events
    .filter((e) => (e.allDay ? e.end > day : Date.parse(e.end) > now))
    .map((e) => ({ ...e, day: e.allDay ? e.start : localDay(Date.parse(e.start)) }))
    .sort(
      (a, b) =>
        a.day.localeCompare(b.day) ||
        Number(b.allDay) - Number(a.allDay) ||
        Date.parse(a.start) - Date.parse(b.start) ||
        a.title.localeCompare(b.title),
    );
}
export function selectEvents(events, { today, counties = [], range = 'all', type = '', saved = null }) {
  const from = range === 'weekend' ? weekendStart(today) : today;
  const to = range === 'weekend' ? plusDays(from, 2) : range === 'week' ? plusDays(from, 7) : null;
  const boundary = to ? Date.parse(atLocalTime(from, '00:00')) : 0;
  return events.filter(
    (e) =>
      (!counties.length || counties.some((c) => e.counties.includes(c))) &&
      (!type || type === e.type) &&
      (!saved || saved.has(e.key)) &&
      (!to || (e.day < to && (e.allDay ? e.end > from : Date.parse(e.end) > boundary))),
  );
}
