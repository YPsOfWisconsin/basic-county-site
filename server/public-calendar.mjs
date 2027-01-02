import { expandRecurringEvent, sync } from 'node-ical';

// iCalendar date-only values are local midnights. Keep the calendar date in every host time zone.
function dateOnly(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function visible(event) {
  return event.status !== 'CANCELLED' && !['PRIVATE', 'CONFIDENTIAL'].includes(event.class);
}

function text(field) {
  return typeof field === 'string' ? field : field?.val || '';
}

// Use Google's public feed only. The calendar ID comes from server configuration.
export async function readPublicCalendar(id, request, now) {
  const url = new URL(`https://calendar.google.com/calendar/ical/${encodeURIComponent(id)}/public/basic.ics`);
  const response = await request(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('Public calendar unavailable');
  const body = await response.text();
  if (!body.startsWith('BEGIN:VCALENDAR') || !body.trimEnd().endsWith('END:VCALENDAR'))
    throw new Error('Invalid calendar');

  const range = { from: now, to: new Date(now.getTime() + 365 * 86400000), expandOngoing: true };
  const events = [];
  for (const series of Object.values(sync.parseICS(body))) {
    if (series.type !== 'VEVENT' || !series.start || !series.uid || !visible(series)) continue;
    for (const { event, start, end, isFullDay, summary } of expandRecurringEvent(series, range)) {
      const title = text(summary);
      if (!title || !visible(event) || !(end > start) || end <= now || start >= range.to) continue;
      const occurrence = start.toISOString();
      events.push({
        id: series.rrule ? `${occurrence}_${series.uid}` : series.uid,
        title,
        start: isFullDay ? dateOnly(start) : occurrence,
        end: isFullDay ? dateOnly(end) : end.toISOString(),
        allDay: isFullDay,
        location: text(event.location),
        description: text(event.description),
        link: '',
      });
    }
  }
  return events.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}
