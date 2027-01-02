export { calendarLinks } from './calendarExport.mjs';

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
