import type { APIRoute } from 'astro';
import {
  calendarDate,
  calendarEndDate,
  escapeCalendarText,
  foldCalendarLine,
} from '../../../utils/events';

import { eventPaths } from '../../../utils/countyContent';
import { deployPreview } from '../../../config/preview';
import { sites } from '../../../config/routes';
import { sampleEvents } from '../../../utils/sampleEvents';
import { calendarAttachment } from '../../../utils/calendarExport.mjs';

export async function getStaticPaths() {
  const paths = await eventPaths();
  if (!deployPreview) return paths;
  const samples = sites.flatMap((site) => {
    const county = site.base ? site.slug : undefined;
    if (site.calendar || paths.some((path) => path.params.county === county)) return [];
    return sampleEvents(site).map(({ slug, ics }) => ({ params: { county, slug }, props: { ics } }));
  });
  return [...paths, ...samples];
}

const escape = escapeCalendarText;

export const GET: APIRoute = ({ props, site }) => {
  if (props.ics) return calendarAttachment(props.ics);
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
      'Content-Disposition': `attachment; filename="${event.slug}.ics"`,
    },
  });
};
