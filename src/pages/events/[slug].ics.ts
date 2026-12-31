import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import {
  calendarDate,
  calendarEndDate,
  escapeCalendarText,
  foldCalendarLine,
  upcomingEvents,
} from '../../utils/events';

export async function getStaticPaths() {
  if (import.meta.env.PUBLIC_GOOGLE_CALENDAR_ID?.trim()) return [];
  const events = upcomingEvents(await getCollection('events'));
  return events.map((event) => ({ params: { slug: event.id }, props: { event } }));
}

const escape = escapeCalendarText;

export const GET: APIRoute = ({ props, site }) => {
  const { event } = props;
  const uidHost = site?.host ?? 'example.org';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//County GOP Site//Events//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${escape(`${event.id}@${uidHost}`)}`,
    `DTSTAMP:${new Date().toISOString().replaceAll(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART;VALUE=DATE:${calendarDate(event.data.date)}`,
    `DTEND;VALUE=DATE:${calendarEndDate(event.data.date, event.data.endDate)}`,
    `SUMMARY:${escape(event.data.title)}`,
    `DESCRIPTION:${escape(event.data.description)}`,
    `LOCATION:${escape(event.data.location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return new Response(`${lines.map(foldCalendarLine).join('\r\n')}\r\n`, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${event.id}.ics"`,
    },
  });
};
