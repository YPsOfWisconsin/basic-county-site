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

test('sample events export matching Google and iCalendar times across Central daylight saving changes', async () => {
  const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null, ws: false } });
  try {
    const { sampleEvents } = await server.ssrLoadModule('/src/utils/sampleEvents.ts');
    const site = { slug: 'racine', countyName: 'Racine County' };
    for (const [day, expected] of [
      ['2027-03-07', ['20270314T230000Z/20270315T000000Z', '20270323T140000Z/20270323T150000Z']],
      ['2027-10-31', ['20271108T000000Z/20271108T010000Z', '20271116T150000Z/20271116T160000Z']],
    ]) {
      const rows = sampleEvents(site, new Date(day));
      assert.deepEqual(rows.map(row => row.range), ['6:00 PM CT', '9:00 AM CT']);
      for (const [i, row] of rows.entries()) {
        const google = new URL(row.google);
        const title = '[Demo] Racine County — ' + row.title;
        assert.equal(google.origin, 'https://calendar.google.com');
        assert.equal(google.searchParams.get('action'), 'TEMPLATE');
        assert.equal(google.searchParams.get('text'), title);
        assert.equal(google.searchParams.get('dates'), expected[i]);
        assert.equal(row.slug, 'sample-' + (i + 1));
        const ics = row.ics;
        const [start, end] = expected[i].split('/');
        assert.ok(ics.includes('SUMMARY:' + title + '\r\n'));
        assert.ok(ics.includes('DTSTART:' + start + '\r\nDTEND:' + end + '\r\n'));
        assert.ok(ics.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n'));
      }
    }
  } finally {
    await server.close();
  }
});

test('public calendar expands recurrences, honors exclusions and returns only public event fields', async () => {
  const feed = [
    'BEGIN:VCALENDAR', 'VERSION:2.0',
    'BEGIN:VEVENT', 'UID:series@google.com', 'SUMMARY:Meeting',
    'DTSTART:20270115T000000Z', 'DTEND:20270115T010000Z',
    'RRULE:FREQ=WEEKLY;COUNT=3', 'EXDATE:20270122T000000Z',
    'ATTENDEE:mailto:private@example.org', 'LOCATION:Library', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:open@agency.example', 'SUMMARY:Open house',
    'DTSTART;VALUE=DATE:20270118', 'DTEND;VALUE=DATE:20270120', 'END:VEVENT',
    ...['CLASS:PRIVATE', 'CLASS:CONFIDENTIAL', 'STATUS:CANCELLED'].flatMap((flag, i) => [
      'BEGIN:VEVENT', 'UID:hidden' + i, 'SUMMARY:Hidden', flag,
      'DTSTART:20270115T020000Z', 'DTEND:20270115T030000Z', 'END:VEVENT',
    ]),
    'END:VCALENDAR', '',
  ].join('\r\n');
  const events = await readEvents({ PUBLIC_GOOGLE_CALENDAR_ID: env.PUBLIC_GOOGLE_CALENDAR_ID },
    async () => new Response(feed), new Date('2027-01-02T00:00:00Z'));
  assert.deepEqual(events.map(e => [e.title, e.start, e.end, e.allDay]), [
    ['Meeting', '2027-01-15T00:00:00.000Z', '2027-01-15T01:00:00.000Z', false],
    ['Open house', '2027-01-18', '2027-01-20', true],
    ['Meeting', '2027-01-29T00:00:00.000Z', '2027-01-29T01:00:00.000Z', false],
  ]);
  assert.equal(events[0].location, 'Library');
  assert.equal(events[1].id, 'open@agency.example');
  assert.equal(new Set(events.map(e => e.id)).size, 3);
  assert.doesNotMatch(JSON.stringify(events), /private@example/);
});

test('a failed public calendar is reported as unavailable, never as an empty schedule', async () => {
  for (const status of [200, 404]) {
    const result = await calendarResponse({ PUBLIC_GOOGLE_CALENDAR_ID: env.PUBLIC_GOOGLE_CALENDAR_ID },
      async () => new Response('not a calendar', { status }));
    assert.equal(result.status, 503);
    assert.equal(result.headers.get('Cache-Control'), 'no-store');
  }
});

test('a download serves one calendar attachment from a currently listed event', async () => {
  const request = async () => Response.json({ items: [meeting, day] });
  const response = await calendarResponse(env, request, 'winter');
  assert.equal(response.headers.get('Content-Type'), 'text/calendar; charset=utf-8');
  assert.equal(response.headers.get('Content-Disposition'), 'attachment; filename="event.ics"');
  const body = await response.text();
  assert.match(body, /^BEGIN:VCALENDAR\r\n/);
  assert.match(body, /DTSTART:20270117T000000Z/);
  assert.match(body, /SUMMARY:Monthly meeting/);
  assert.doesNotMatch(body, /Open house|private@example/);
  assert.equal((await calendarResponse(env, request, 'missing')).status, 404);
});
