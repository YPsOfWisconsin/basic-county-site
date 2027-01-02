import test from 'node:test';
import assert from 'node:assert/strict';
import { countyResponse } from '../server/county.mjs';

const single = { PUBLIC_MULTI_COUNTY: 'false' };
const env = { ...single, PUBLIC_GOOGLE_CLIENT_ID: 'client', COUNTY_ADMINS: '{"one":["editor@gmail.com"]}' };
const page = {
  headline: 'Hello',
  intro: 'Intro',
  mission: 'Mission',
  leadership: 'Team',
  community: 'About',
  email: 'info@example.org',
  phone: '',
  address: '',
  hours: '',
  alt: '',
  photo: '',
  revision: 0,
};

function fixture() {
  let record;
  const store = {
    getWithMetadata: () => record,
    setJSON(key, data, options) {
      assert.equal(key, 'one');
      if (record ? options.onlyIfMatch !== record.etag : !options.onlyIfNew) return { modified: false };
      record = { data, etag: 'v' + data.revision };
      return { modified: true };
    },
  };
  async function mockGoogle(token, audience) {
    assert.equal(audience, 'client');
    if (token === 'expired') throw Error();
    return {
      email_verified: token !== 'unverified',
      email: token === 'other' ? 'other@gmail.com' : 'Editor@gmail.com',
    };
  }
  return (method, token, body, county = 'one', config = env) =>
    countyResponse(
      new Request('https://example.org/?county=' + county, {
        method,
        body: JSON.stringify(body),
        headers: {
          'content-type': 'application/json',
          authorization: token ? 'Bearer ' + token : '',
        },
      }),
      config,
      store,
      mockGoogle,
    );
}

test('every write requires an approved, verified Google account for that county', async () => {
  const send = fixture();
  assert.equal((await send('POST', 'approved')).status, 200);
  for (const [token, status] of [
    ['', 401],
    ['expired', 401],
    ['unverified', 403],
    ['other', 403],
  ]) {
    assert.equal((await send('PUT', token, page)).status, status);
  }
  assert.equal((await send('PUT', 'approved', page, 'two')).status, 403);
  assert.equal((await send('PUT', 'approved', page, 'one', single)).status, 503);
  assert.equal(await (await send('GET')).json(), null);
});

test('only public fields are stored, revisions protect concurrent editors', async () => {
  const send = fixture();
  for (const bad of [
    { admins: [] },
    { email: 'x?bad' },
    { photo: 'https://example.org' },
    { headline: 'x'.repeat(121) },
  ]) {
    assert.equal((await send('PUT', 'approved', { ...page, ...bad })).status, 422);
  }
  const results = await Promise.all([send('PUT', 'approved', page), send('PUT', 'approved', page)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await send('PUT', 'approved', page)).status, 409);
  assert.equal((await send('PUT', 'approved', { ...page, revision: 1 })).status, 200);
  assert.deepEqual(await (await send('GET', null, undefined, 'one&photo=1')).json(), {
    ...page,
    revision: 2,
  });
  assert.equal('photo' in (await (await send('GET')).json()), false);
});

test('revoking a grant takes effect even when a user is already signed in', async () => {
  const send = fixture();
  assert.equal((await send('POST', 'approved')).status, 200);
  const revoked = { ...env, COUNTY_ADMINS: '{"one":[]}' };
  assert.equal((await send('PUT', 'approved', page, 'one', revoked)).status, 403);
  const broken = { ...env, COUNTY_ADMINS: 'invalid' };
  assert.equal((await send('PUT', 'approved', page, 'one', broken)).status, 503);
  assert.equal(await (await send('GET')).json(), null);
});

test('public reads omit the photo by default and never include the signed-in account', async () => {
  const send = fixture();
  const photo = 'data:image/jpeg;base64,/9j/2Q==';
  assert.equal((await send('PUT', 'approved', { ...page, photo })).status, 422);
  assert.equal((await send('PUT', 'approved', { ...page, photo, alt: 'Meeting' })).status, 200);
  const read = await send('GET');
  assert.equal(read.headers.get('Cache-Control'), 'no-store');
  const { photo: omitted, ...text } = page;
  assert.deepEqual(await read.json(), { ...text, alt: 'Meeting', revision: 1 });
  assert.equal((await (await send('GET', null, undefined, 'one&photo=1')).json()).photo, photo);
});
