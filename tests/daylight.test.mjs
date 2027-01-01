import { readFileSync, readdirSync } from 'node:fs';
import landmarks from '../src/data/landmarks.json' with { type: 'json' };
import { strict as assert } from 'node:assert';
import test from 'node:test';
import vm from 'node:vm';
import centers from '../src/data/county-centers.json' with { type: 'json' };
import shapes from '../src/data/wisconsin.json' with { type: 'json' };

const source = readFileSync(new URL('../src/scripts/daylight.js', import.meta.url), 'utf8');

// Run the same external script as the browser with a controllable clock.
function scene(at, latitude, longitude) {
  const root = { dataset: {} };
  const listeners = {};
  const addEventListener = (type, callback) => {
    listeners[type] = callback;
  };
  let now = Date.parse(at),
    scheduled;
  const document = {
    currentScript: { dataset: { latitude, longitude } },
    documentElement: root,
    addEventListener,
  };
  class Clock extends Date {
    static now() {
      return now;
    }
  }
  vm.runInNewContext(source, {
    Date: Clock,
    document,
    window: { addEventListener },
    setTimeout(callback, delay) {
      scheduled = { callback, delay };
    },
    clearTimeout() {
      scheduled = undefined;
    },
  });
  return {
    mode: () => root.dataset.scene,
    next: () => new Date(now + scheduled.delay).toISOString(),
    advance() {
      now += scheduled.delay;
      scheduled.callback();
    },
    resume(time) {
      now = Date.parse(time);
      listeners.visibilitychange();
    },
  };
}

test('Racine switches at local sunrise and sunset, including winter year rollover', () => {
  const s = scene('2026-12-31T12:00:00Z', 42.78, -87.76);
  assert.equal(s.mode(), 'night');
  assert.equal(s.next(), '2026-12-31T13:22:00.000Z');
  s.advance();
  assert.equal(s.mode(), 'day');
  assert.equal(s.next(), '2026-12-31T22:27:00.000Z');
  s.advance();
  assert.equal(s.mode(), 'night');
  assert.match(s.next(), /^2027-01-01T13:/);
});
test('Milwaukee summer sunset falls on the next UTC date, and sleeping tabs catch up', () => {
  const s = scene('2026-06-21T23:00:00Z', 43.04, -87.9);
  assert.equal(s.mode(), 'day');
  assert.match(s.next(), /^2026-06-22T01:3/);
  s.advance();
  assert.equal(s.mode(), 'night');
  assert.match(s.next(), /^2026-06-22T10:1/);
  s.resume('2026-06-24T18:00:00Z');
  assert.equal(s.mode(), 'day');
  assert.match(s.next(), /^2026-06-25T01:3/);
});
test('each Wisconsin county has a valid solar location', () => {
  assert.deepEqual(Object.keys(centers).sort(), Object.keys(shapes).sort());
  for (const [lat, lon] of Object.values(centers)) {
    assert.ok(lat > 42 && lat < 48 && lon > -94 && lon < -86);
  }
});

test('each landmark has matching artwork, a caption and a working daylight cycle', () => {
  const directory = new URL('../src/components/art/landmarks/', import.meta.url);
  const drawings = readdirSync(directory).filter((name) => name.endsWith('.astro'));
  assert.deepEqual(drawings.sort(), Object.keys(landmarks).map((slug) => slug + '.astro').sort());
  for (const [slug, { label, area, point }] of Object.entries(landmarks)) {
    assert.ok(label.trim() && area.trim() && Object.hasOwn(centers, slug), slug);
    const [lat, lon] = point ?? centers[slug];
    const clock = scene('2026-09-20T18:00:00Z', lat, lon);
    assert.equal(clock.mode(), 'day', slug);
    clock.advance();
    assert.equal(clock.mode(), 'night', slug);
    clock.advance();
    assert.equal(clock.mode(), 'day', slug);
  }
});
