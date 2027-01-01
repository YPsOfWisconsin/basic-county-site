import assert from 'node:assert/strict';
import test from 'node:test';
import county from '../netlify/functions/county.mjs';
import events from '../netlify/functions/events.mjs';

const preview = { deploy: { context: 'deploy-preview' } };

test('Deploy Previews cannot read, sign in or publish against the shared county store', async () => {
  for (const method of ['GET', 'POST', 'PUT']) {
    const request = new Request('https://example.org/.netlify/functions/county?county=racine', { method });
    assert.equal((await county(request, preview)).status, 404);
  }
});

test('Deploy Previews do not call the live calendar handler', async () => {
  const request = new Request('https://example.org/.netlify/functions/events?county=racine');
  assert.equal((await events(request, preview)).status, 404);
});
