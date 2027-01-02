import { directory } from '../src/config/directory.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { registry, calendarFor, paymentLinks } from '../src/config/registry.mjs';
import { countyEvents } from '../netlify/functions/events.mjs';
import { countyResponse } from '../server/county.mjs';

const env = { PUBLIC_MULTI_COUNTY: 'true', PUBLIC_GOOGLE_CALENDAR_ID: 'original-calendar' };
const example = { name: 'Example', slug: 'example', contactEmail: 'test@example.org' };

test('the directory, calendar and editor default to registered counties', async () => {
  const defaults = { PUBLIC_GOOGLE_CALENDAR_ID: 'single-only' };
  assert.deepEqual(registry(defaults, [example]), [example]);
  const { slug } = registry(defaults)[0];
  const key = 'PUBLIC_GOOGLE_CALENDAR_ID_' + slug.toUpperCase().replaceAll('-', '_');
  assert.equal(calendarFor(defaults), undefined);
  assert.equal(calendarFor({ ...defaults, [key]: 'county-only' }, slug), 'county-only');
  const read = (name) => countyResponse(
    new Request('https://example.org/?county=' + name), defaults, { getWithMetadata: () => null }
  );
  assert.equal((await read(slug)).status, 200);
  assert.equal((await read('retired-test-site')).status, 404);
});

test('single-site mode keeps the original calendar and rejects county selectors', () => {
  const single = { ...env, PUBLIC_MULTI_COUNTY: 'false' };
  assert.deepEqual(registry(single), []);
  assert.equal(calendarFor(single), 'original-calendar');
  assert.equal(calendarFor(single, 'example'), undefined);
});

test('invalid paths, duplicate sites and insecure payment links fail validation', () => {
  assert.throws(() => registry(env, []));
  assert.throws(() => registry(env, [example, example]));
  for (const slug of ['admin', '../other', 'invalid/slug', '', 'Spaces here']) {
    assert.throws(() => registry(env, [{ ...example, slug }]));
  }
  assert.throws(() => registry(env, [{ ...example, membershipUrl: 'http://example.org' }]));
  assert.deepEqual(registry(env, [example]), [example]);
});

test('membership and donations use only the configured destination for each action', () => {
  const membershipUrl = 'https://county.example.org/join';
  const donationUrl = 'https://county.example.org/give';
  for (const join of ['', membershipUrl]) {
    for (const give of ['', donationUrl]) {
      const links = paymentLinks({ membershipUrl: join, donationUrl: give }, false);
      assert.deepEqual(links, { membershipUrl: join, donationUrl: give });
    }
  }
  assert.throws(() => paymentLinks({ membershipUrl: 'http://example.org' }, false));
  assert.throws(() => paymentLinks({ membershipUrl: 'https://user@example.org' }, false));
});

test('sample counties and deploy previews never link to live checkouts', () => {
  const site = { membershipUrl: 'https://example.org/join', donationUrl: 'https://example.org/give' };
  const none = { membershipUrl: '', donationUrl: '' };
  assert.deepEqual(paymentLinks({ ...site, preview: true }, false), none);
  assert.deepEqual(paymentLinks(site, true), none);
  assert.deepEqual(paymentLinks({}, false), none);
});

test('the Calendar function resolves only registered counties and ignores client-supplied calendar IDs', async () => {
  const { slug } = registry(env)[0];
  const config = {
    ...env,
    GOOGLE_CALENDAR_API_KEY: 'test-key',
    ['PUBLIC_GOOGLE_CALENDAR_ID_' + slug.toUpperCase().replaceAll('-', '_')]: 'county@example.org',
  };
  let calls = 0;
  const request = async (url) => {
    calls++;
    assert.match(url.pathname, /county%40example.org/);
    return Response.json({ items: [] });
  };
  for (const query of ['', '?county=missing/slug', '?calendarId=original-calendar']) {
    assert.equal((await countyEvents('https://example.org/' + query, config, request)).status, 404);
  }
  const result = await countyEvents(
    'https://example.org/?county=' + slug + '&calendarId=other',
    config,
    request,
  );
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('Netlify-Vary'), 'query=county|download');
  assert.equal(calls, 1);
});

test('an unregistered county cannot be read or edited even with a stale grant', async () => {
  const config = {
    ...env,
    PUBLIC_GOOGLE_CLIENT_ID: 'client',
    COUNTY_ADMINS: '{"retired-test-site":["editor@gmail.com"]}',
  };
  for (const method of ['GET', 'POST', 'PUT']) {
    const req = new Request('https://example.org/?county=retired-test-site', { method });
    assert.equal((await countyResponse(req, config, {})).status, 404);
  }
});

test('the same editor cannot publish to a second active county without a second grant', async (t) => {
  const [first, second] = registry(env);
  if (!second) return t.skip('Requires two configured counties');
  const config = {
    ...env,
    PUBLIC_GOOGLE_CLIENT_ID: 'client',
    COUNTY_ADMINS: JSON.stringify({ [first.slug]: ['editor@gmail.com'] }),
  };
  const records = new Map();
  const store = {
    getWithMetadata: (key) => records.get(key),
    setJSON(key, data) {
      records.set(key, { data });
      return { modified: true };
    },
  };
  const verify = async () => ({ email_verified: true, email: 'editor@gmail.com' });
  const data = {
    headline: 'Local headline',
    intro: 'Hello',
    mission: 'Mission',
    leadership: 'Team',
    community: 'Community',
    email: 'public@example.org',
    phone: '',
    address: '',
    hours: '',
    photo: '',
    alt: '',
    revision: 0,
  };
  const send = (method, slug) =>
    countyResponse(
      new Request('https://example.org/?county=' + slug, {
        method,
        headers: { Authorization: 'Bearer test', 'Content-Type': 'application/json' },
        body: method === 'PUT' ? JSON.stringify(data) : undefined,
      }),
      config,
      store,
      verify,
    );

  assert.equal((await send('PUT', first.slug)).status, 200);
  assert.equal((await send('PUT', second.slug)).status, 403);
  assert.equal((await (await send('GET', first.slug)).json()).headline, data.headline);
  assert.equal(await (await send('GET', second.slug)).json(), null);
});

test('all 72 counties have a map outline and their own link, including when no local site exists', () => {
  const entries = directory([]);
  assert.equal(entries.length, 72);
  assert.equal(new Set(entries.map((e) => e.href)).size, 72);
  for (const { slug, shape, href } of entries) {
    assert.equal(slug, shape.name.toLowerCase().replace(/[^a-z]+/g, '-'));
    assert.match(shape.d, /^M[0-9, MZ]+Z$/);
    assert.equal(new URL(href).protocol, 'https:');
  }
});

test('a local site takes priority on the map, and external counties never get an editor', () => {
  const sites = [{ slug: 'kenosha', countyName: 'Kenosha County', base: '/kenosha', preview: true }];
  const entries = directory(sites);
  assert.equal(entries.length, 72);
  assert.equal(entries.find((c) => c.slug === 'kenosha').href, '/kenosha/');
  assert.deepEqual(
    directory(sites, true).map((c) => c.href),
    ['/kenosha/admin/'],
  );
});

test('preview sites can use the state contact directory without inventing email addresses', () => {
  const { name, slug } = example;
  assert.throws(() => registry(env, [{ name, slug }]));
  assert.equal(registry(env, [{ name, slug, preview: true }]).length, 1);
  assert.throws(() => registry(env, [{ name, slug, preview: true, contactEmail: 'invalid' }]));
});
