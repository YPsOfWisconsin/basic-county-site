// Local and deploy previews use fictional feeds, with no access to live county data.
import { aggregate } from './aggregate.mjs';
import { sampleFeeds } from './samples.mjs';
import { localDay, upcoming, selectEvents } from './dates.mjs';
import { calendarLinks } from '../utils/calendarExport.mjs';

/**
 * @typedef {{
 *   key: string, counties: string[], day: string, start: string, end: string, allDay: boolean,
 *   title: string, location: string, description: string, google: string, ics: string,
 *   week: boolean, weekend: boolean
 * }} ShowcaseEvent
 * @returns {{rows: ShowcaseEvent[], sources: string[]}}
 */
export function showcase(now = Date.now()) {
  const today = localDay(now);
  const { events, sources } = aggregate(sampleFeeds(today));
  const current = upcoming(events, now);
  const week = new Set(selectEvents(current, { today, range: 'week' }));
  const weekend = new Set(selectEvents(current, { today, range: 'weekend' }));
  const rows = current.map((event) => {
    const { google, ics } = calendarLinks({
      ...event,
      id: event.key + '-' + event.day + '@example.invalid',
      title: '[Demo] ' + event.title,
      description: 'Fictional event for a county website demonstration.',
      link: '',
    });
    return {
      ...event, google, ics,
      week: week.has(event),
      weekend: weekend.has(event),
    };
  });
  return { rows, sources };
}
