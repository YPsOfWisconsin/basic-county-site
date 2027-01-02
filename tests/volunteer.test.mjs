import test from 'node:test';
import assert from 'node:assert/strict';
import shapes from '../src/data/wisconsin.json' with { type: 'json' };
import { tasks, introduction, skillId } from '../src/state-events/tasks.mjs';
import { matchesCounty, matchesFilter } from '../src/state-events/filters.mjs';

test('each task has a mapped county, a specific request, a contact and a usable introduction', () => {
  assert.ok(tasks.length > 0);
  for (const task of tasks) {
    const county = shapes[task.county].name;
    assert.ok(task.title && task.skill && task.brief && task.location && task.contact && task.role);
    assert.ok(Number.isInteger(task.minutes) && task.minutes > 0);
    const text = introduction(task, county);
    for (const field of [task.title, county, task.contact, task.minutes]) assert.ok(text.includes(field));
  }
});

test('county selections combine, then skill and time narrow the results inclusively', () => {
  const selected = new Set(['racine', 'milwaukee']);
  const filter = { view: 'volunteer', skill: 'web-testing', minutes: '30' };
  const visible = () => tasks.filter((task) => matchesCounty([task.county], selected) && matchesFilter({
    skill: skillId(task.skill), minutes: String(task.minutes),
  }, filter));
  assert.deepEqual(visible().map((task) => task.county), ['racine', 'milwaukee']);
  filter.minutes = '15';
  assert.deepEqual(visible().map((task) => task.county), ['racine']);
  filter.skill = 'writing';
  assert.equal(visible().length, 0);
  selected.clear();
  filter.skill = filter.minutes = '';
  assert.equal(visible().length, tasks.length);
});

test('switching views ignores filters belonging to the other view', () => {
  const filters = { when: 'weekend', skill: 'data', minutes: '30' };
  assert.ok(matchesFilter({ weekend: 'true' }, { ...filters, view: 'events' }));
  assert.ok(!matchesFilter({ weekend: 'false' }, { ...filters, view: 'events' }));
  assert.ok(matchesFilter({ skill: 'data', minutes: '30' }, { ...filters, view: 'volunteer' }));
});
