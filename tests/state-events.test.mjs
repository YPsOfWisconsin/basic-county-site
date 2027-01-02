import { showcase } from '../src/state-events/showcase.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregate } from '../src/state-events/aggregate.mjs';
import { atLocalTime, localDay, selectEvents, upcoming, weekendStart } from '../src/state-events/dates.mjs';
import { sampleFeeds } from '../src/state-events/samples.mjs';

const today = '2027-01-01';
const now = Date.parse(atLocalTime(today, '13:30'));
const feeds = sampleFeeds(today);
const events = upcoming(aggregate(feeds).events, now);
const counties = ['racine', 'milwaukee'];


test('demo filters combine counties, dates, bookmarks and type without double counting', () => {
  assert.equal(feeds.length, 9);
  assert.equal(events.length, 14);
  assert.equal(selectEvents(events, { today, counties }).length, 5);
  assert.equal(selectEvents(events, { today, counties, range: 'weekend' }).length, 4);
  const saved = new Set(['shoreline', 'museum']);
  const shown = selectEvents(events, { today, counties, range: 'week', type: 'Volunteer', saved });
  assert.equal(shown.length, 1);
  assert.deepEqual(shown[0].counties, counties);
});

test('a shared event survives a sample outage and a restored calendar retains the bookmark', () => {
  const partial = aggregate(feeds.map((f) => (f.county === 'milwaukee' ? { county: f.county } : f)));
  assert.deepEqual(partial.unavailable, ['milwaukee']);
  const saved = new Set(['shoreline']);
  const shown = selectEvents(upcoming(partial.events, now), { today, saved });
  assert.deepEqual(shown[0].counties, ['racine']);
  assert.deepEqual(selectEvents(events, { today, saved })[0].counties, counties);
});

test('dates respect the configured zone, calendar boundaries and ongoing events', () => {
  assert.equal(localDay(now), today);
  assert.equal(weekendStart('2027-01-03'), '2027-01-02');
  const e = { start: '2026-12-31', end: today, allDay: true };
  assert.equal(upcoming([e], now).length, 0);
  const ongoing = { ...e, end: '2027-01-03' };
  const ended = { start: atLocalTime(today, '12:00'), end: new Date(now).toISOString(), allDay: false };
  const current = upcoming([ongoing, ended], now);
  assert.equal(selectEvents(current, { today, range: 'weekend' }).length, 1);
  assert.equal(current.length, 1);
  assert.equal(localDay(Date.parse(atLocalTime('2027-03-14', '23:30'))), '2027-03-14');
});


test('the map showcase exports one labeled example per occurrence, including a shared cleanup', () => {
  const { rows, sources } = showcase(now);
  assert.equal(sources.length, 9);
  assert.equal(rows.length, 14);
  assert.equal(new Set(rows.map(row => row.key)).size, rows.length);
  const shared = rows.find(row => row.key === 'shoreline');
  assert.ok(shared.week && shared.weekend);
  assert.deepEqual(shared.counties, counties);
  for (const row of rows) {
    assert.equal(new URL(row.google).searchParams.get('text'), '[Demo] ' + row.title);
    assert.match(row.ics, /SUMMARY:\[Demo\] /);
    assert.match(row.ics, /@example.invalid/);
  }
});
