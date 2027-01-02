import assert from 'node:assert/strict';
import test from 'node:test';
import county from '../netlify/functions/county.mjs';
import events from '../netlify/functions/events.mjs';
import { calendarFor } from '../src/config/registry.mjs';

const preview = { deploy: { context: 'deploy-preview' } };

test('Deploy Previews cannot read, sign in or publish against the shared county store', async () => {
  for (const method of ['GET', 'POST', 'PUT']) {
    const request = new Request('https://example.org/.netlify/functions/county?county=racine', { method });
    assert.equal((await county(request, preview)).status, 404);
  }
});

test('Racine previews read only the configured public test calendar without an API key', async (t) => {
  const env = { PUBLIC_GOOGLE_CALENDAR_ID_RACINE: 'production' };
  const id = calendarFor({ ...env, PUBLIC_DEPLOY_PREVIEW: 'true' }, 'racine');
  assert.match(id, /@group\.calendar\.google\.com$/);
  assert.equal(calendarFor(env, 'racine'), 'production');
  assert.notEqual(calendarFor({}, 'racine'), id);
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url.href);
    return new Response('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n');
  });
  const endpoint = 'https://example.org/.netlify/functions/events?county=';
  const response = await events(new Request(endpoint + 'racine&calendarId=other'), preview);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);
  for (const county of ['', 'unknown', 'milwaukee']) {
    assert.equal((await events(new Request(endpoint + county), preview)).status, 404);
  }
  assert.deepEqual(calls, ['https://calendar.google.com/calendar/ical/' + encodeURIComponent(id) + '/public/basic.ics']);
});
