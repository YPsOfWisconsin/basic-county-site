import { calendarAttachment, calendarLinks } from '../../src/utils/calendarExport.mjs';
import { calendarFor } from '../../src/config/registry.mjs';
import { readPublicCalendar } from '../../server/public-calendar.mjs';

export async function readEvents(env, request = fetch, now = new Date()) {
  const id = env.PUBLIC_GOOGLE_CALENDAR_ID?.trim();
  const key = env.GOOGLE_CALENDAR_API_KEY?.trim();
  if (!id) throw new Error('Calendar configuration missing');
  if (!key) return readPublicCalendar(id, request, now);
  const url = new URL('https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(id) + '/events');
  url.search = new URLSearchParams({
    key, singleEvents: 'true', orderBy: 'startTime', showDeleted: 'false',
    timeMin: now.toISOString(), timeMax: new Date(now.getTime() + 365 * 86400000).toISOString(),
    timeZone: 'America/Chicago', maxResults: '250',
    fields: 'nextPageToken,items(id,summary,location,description,start,end,status,visibility,htmlLink)',
  });
  const events = [];
  const signal = AbortSignal.timeout(8000);
  for (let page = 0; page < 10; page++) {
    const response = await request(url, { signal });
    if (!response.ok) throw new Error('Calendar request failed');
    const { items = [], nextPageToken } = await response.json();
    for (const item of items) {
      if (item.status === 'cancelled' || ['private', 'confidential'].includes(item.visibility)) continue;
      const start = item.start?.date || item.start?.dateTime;
      const end = item.end?.date || item.end?.dateTime;
      if (!item.id || !item.summary || !(Date.parse(end) > Date.parse(start))) continue;
      events.push({
        id: item.id, title: item.summary, start, end, allDay: Boolean(item.start.date),
        location: item.location || '', description: item.description || '',
        link: /^https:\/\/(calendar|www)\.google\.com\//.test(item.htmlLink) ? item.htmlLink : '',
      });
    }
    if (!nextPageToken) return events;
    url.searchParams.set('pageToken', nextPageToken);
  }
  throw new Error('Calendar page limit exceeded');
}

export async function calendarResponse(env, request = fetch, download = null) {
  try {
    const events = await readEvents(env, request);
    if (download !== null) {
      const event = events.find((item) => item.id === download);
      if (!event) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
      return calendarAttachment(calendarLinks(event).ics);
    }
    return Response.json(events, { headers: {
      'Cache-Control': 'public, max-age=300, s-maxage=300', 'Netlify-Vary': 'query=county|download',
    } });
  } catch {
    return Response.json({ error: 'Calendar unavailable' }, {
      status: 503, headers: { 'Cache-Control': 'no-store' },
    });
  }
}

// Only resolve known slugs. The browser never chooses an upstream calendar ID.
export function countyEvents(url, env, request = fetch) {
  const { searchParams } = new URL(url);
  const id = calendarFor(env, searchParams.get('county'));
  if (!id) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const key = env.PUBLIC_DEPLOY_PREVIEW === 'true' ? undefined : env.GOOGLE_CALENDAR_API_KEY;
  return calendarResponse({ PUBLIC_GOOGLE_CALENDAR_ID: id, GOOGLE_CALENDAR_API_KEY: key }, request, searchParams.get('download'));
}

export default async function handler(request, context) {
  // Previews can read only public calendars in counties.json. Never pass credentials or overrides.
  const preview = (context?.deploy?.context ?? process.env.CONTEXT) === 'deploy-preview';
  return countyEvents(request.url, preview ? { PUBLIC_DEPLOY_PREVIEW: 'true' } : process.env);
}
