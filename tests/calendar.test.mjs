import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarResponse, readEvents } from '../netlify/functions/events.mjs';
import { createServer } from 'vite';

const env = { PUBLIC_GOOGLE_CALENDAR_ID: 'demo@group.calendar.google.com', GOOGLE_CALENDAR_API_KEY: 'test-key' };
const meeting = {
  id: 'winter', summary: 'Monthly meeting', start: { dateTime: '2027-01-16T18:00:00-06:00' },
  end: { dateTime: '2027-01-16T20:00:00-06:00' }, location: 'Library',
  htmlLink: 'https://calendar.google.com/calendar/event?eid=test', attendees: [{ email: 'private@example.com' }],
};
const day = { id: 'day', summary: 'Open house', start: { date: '2027-07-01' }, end: { date: '2027-07-03' } };

test('requests expanded instances in order, paginates and excludes private fields and cancellations', async () => {
  let calls = 0;
  const events = await readEvents(env, async url => {
    assert.match(url.pathname, /demo%40group.calendar.google.com/);
    assert.equal(url.searchParams.get('singleEvents'), 'true');
    assert.equal(url.searchParams.get('orderBy'), 'startTime');
    if (++calls === 1) return Response.json({ items: [meeting, { ...meeting, status: 'cancelled' },
      { ...meeting, visibility: 'private' }], nextPageToken: 'next' });
    assert.equal(url.searchParams.get('pageToken'), 'next');
    return Response.json({ items: [day] });
  });
  assert.deepEqual(events.map(e => e.id), ['winter', 'day']);
  assert.equal(events[0].attendees, undefined);
});

test('empty calendar, new event, edit and deletion are reflected on fresh requests', async () => {
  for (const items of [[], [meeting], [{ ...meeting, summary: 'Rescheduled' }], []]) {
    const response = await calendarResponse(env, async () => Response.json({items}));
    assert.deepEqual((await response.json()).map(e => e.title), items.map(e => e.summary));
  }
});

test('missing configuration and service failures return a generic uncached error', async () => {
  for (const config of [{}, env]) {
    const response = await calendarResponse(config, async () => { throw new Error(env.GOOGLE_CALENDAR_API_KEY); });
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.doesNotMatch(await response.text(), /test-key/);
  }
});

test('timed events handle DST and all-day events preserve the exclusive end date', async () => {
  const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null, ws: false } });
  try {
    const { calendarLinks, displayDate } = await server.ssrLoadModule('/src/utils/googleCalendar.ts');
    const [winter, summer, holiday] = await readEvents(env, async () => Response.json({ items: [
      meeting, { ...meeting, id: 'summer', start: { dateTime: '2027-06-10T18:00:00-05:00' },
        end: { dateTime: '2027-06-10T20:00:00-05:00' } }, day,
    ] }));
    assert.match(calendarLinks(winter).ics, /DTSTART:20270117T000000Z/);
    assert.match(calendarLinks(summer).ics, /DTSTART:20270610T230000Z/);
    assert.match(displayDate(winter), /6:00/);
    assert.match(displayDate(holiday), /Jul 1.*2, 2027/);
    assert.equal(new URL(calendarLinks(holiday).google).searchParams.get('dates'), '20270701/20270703');
    assert.match(calendarLinks(holiday).ics, /DTEND;VALUE=DATE:20270703/);
  } finally {
    await server.close();
  }
});
