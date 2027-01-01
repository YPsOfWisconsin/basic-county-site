import { calendarFor } from '../../src/config/registry.mjs';
export async function readEvents(env, request = fetch, now = new Date()) {
  const id = env.PUBLIC_GOOGLE_CALENDAR_ID?.trim();
  const key = env.GOOGLE_CALENDAR_API_KEY?.trim();
  if (!id || !key) throw new Error('Calendar configuration missing');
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

export async function calendarResponse(env, request = fetch) {
  try {
    const events = await readEvents(env, request);
    return Response.json(events, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300', 'Netlify-Vary': 'query=county' } });
  } catch {
    return Response.json({ error: 'Calendar unavailable' }, {
      status: 503, headers: { 'Cache-Control': 'no-store' },
    });
  }
}

// Only resolve known slugs. The browser never chooses an upstream calendar ID.
export function countyEvents(url, env, request = fetch) {
  const id = calendarFor(env, new URL(url).searchParams.get('county'));
  if (!id) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return calendarResponse({ ...env, PUBLIC_GOOGLE_CALENDAR_ID: id }, request);
}

export default async function handler(request, context) {
  if (context?.deploy?.context === 'deploy-preview') return new Response(null, { status: 404 });
  return countyEvents(request.url, process.env);
}
