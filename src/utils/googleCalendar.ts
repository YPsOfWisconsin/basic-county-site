import { escapeCalendarText as escape, foldCalendarLine } from './events';

export interface PublicEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  description: string;
  location: string;
  link: string;
}

export function displayDate(event: PublicEvent) {
  const format = new Intl.DateTimeFormat('en-US', event.allDay
    ? { dateStyle: 'medium', timeZone: 'UTC' }
    : { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Chicago' });
  // Google and iCalendar use an exclusive end for all-day events.
  const end = new Date(Date.parse(event.end) - (event.allDay ? 86400000 : 0));
  return format.formatRange(new Date(event.start), end) + (event.allDay ? '' : ' CT');
}

function stamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function calendarLinks(event: PublicEvent) {
  const format = (value: string) => event.allDay ? value.replaceAll('-', '') : stamp(new Date(value));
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
    'UID:' + escape(event.id.includes('@') ? event.id : event.id + '@google.com'), 'DTSTAMP:' + stamp(new Date()),
    'DTSTART' + kind + ':' + start, 'DTEND' + kind + ':' + end,
    'SUMMARY:' + escape(event.title), 'LOCATION:' + escape(event.location),
    'DESCRIPTION:' + escape(event.description), 'END:VEVENT', 'END:VCALENDAR',
  ];
  return { google: google.href, ics: lines.map(foldCalendarLine).join('\r\n') + '\r\n' };
}
