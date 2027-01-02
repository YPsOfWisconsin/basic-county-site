/** @param {string} value */
export function escapeCalendarText(value) {
  return value
    .replaceAll('\\', '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;');
}

/** @param {string} line */
export function foldCalendarLine(line) {
  const encoder = new TextEncoder();
  const folded = [];
  let segment = '';
  let byteLength = 0;

  for (const character of line) {
    const characterLength = encoder.encode(character).length;
    if (byteLength + characterLength > 75) {
      folded.push(segment);
      segment = ` ${character}`;
      byteLength = 1 + characterLength;
    } else {
      segment += character;
      byteLength += characterLength;
    }
  }

  folded.push(segment);
  return folded.join('\r\n');
}

function stamp(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/** @param {import('./googleCalendar').PublicEvent} event */
export function calendarLinks(event) {
  const format = (value) => event.allDay ? value.replaceAll('-', '') : stamp(new Date(value));
  const start = format(event.start);
  const end = format(event.end);
  const kind = event.allDay ? ';VALUE=DATE' : '';
  const google = new URL('https://calendar.google.com/calendar/render');
  google.search = new URLSearchParams({
    action: 'TEMPLATE', text: event.title, dates: start + '/' + end,
    location: event.location, details: event.description,
  }).toString();
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//County GOP Site//Events//EN', 'BEGIN:VEVENT',
    'UID:' + escapeCalendarText(event.id.includes('@') ? event.id : event.id + '@google.com'), 'DTSTAMP:' + stamp(new Date()),
    'DTSTART' + kind + ':' + start, 'DTEND' + kind + ':' + end,
    'SUMMARY:' + escapeCalendarText(event.title), 'LOCATION:' + escapeCalendarText(event.location),
    'DESCRIPTION:' + escapeCalendarText(event.description), 'END:VEVENT', 'END:VCALENDAR',
  ];
  return { google: google.href, ics: lines.map(foldCalendarLine).join('\r\n') + '\r\n' };
}

export function calendarAttachment(ics) {
  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="event.ics"',
      'Cache-Control': 'no-store',
    },
  });
}
