import { atLocalTime, weekendStart, plusDays } from './dates.mjs';
export function sampleFeeds(today) {
  const feeds = new Map();
  const add = (counties, id, offset, hour, title, type, location, description, minutes = 75) => {
    const day = typeof offset === 'string' ? offset : plusDays(today, offset);
    const start = hour ? atLocalTime(day, hour) : day;
    const end = hour ? new Date(Date.parse(start) + minutes * 60000).toISOString() : plusDays(day, 1);
    for (const county of counties.split(' ')) {
      if (!feeds.has(county)) feeds.set(county, []);
      feeds.get(county).push({ key: id, title, start, end, allDay: !hour, description, type, location });
    }
  };
  const sat = weekendStart(today);
  const sun = plusDays(sat, 1);
  add(
    'racine',
    'lighthouse',
    1,
    '09:00',
    'Lighthouse coffee hour',
    'Community',
    'Wind Point',
    'Meet by the lighthouse for coffee and a conversation about the lakefront.',
    60,
  );
  add(
    'milwaukee',
    'open-house',
    1,
    '17:30',
    'County party open house',
    'County party',
    'Milwaukee',
    'Drop in for a tour and meet the volunteers who run the county office.',
  );
  add(
    'dane',
    'county-board',
    2,
    '18:00',
    'County board meeting',
    'Public meeting',
    'Madison',
    'An example public meeting with a budget update and a public comment period.',
  );
  add(
    'racine milwaukee',
    'shoreline',
    sat < today ? plusDays(sat, 7) : sat,
    '14:00',
    'Lakefront cleanup',
    'Volunteer',
    'Oak Creek',
    'A shared event on the Racine and Milwaukee calendars. The two listings become one event here.',
    120,
  );
  add(
    'brown',
    'food-drive',
    sun,
    null,
    'Community food drive',
    'Volunteer',
    'Green Bay',
    'An all-day collection of shelf-stable pantry items.',
  );
  add(
    'milwaukee',
    'museum',
    sun,
    '11:00',
    'Waterfront walking tour',
    'Community',
    'Milwaukee',
    'A walk along the waterfront with a stop at the art museum.',
    90,
  );
  add(
    'wood',
    'library',
    4,
    '17:00',
    'Library board meeting',
    'Public meeting',
    'Wisconsin Rapids',
    'The board reviews the summer reading program and building maintenance.',
  );
  add(
    'oneida',
    'trail',
    5,
    '10:00',
    'Trail maintenance morning',
    'Volunteer',
    'Rhinelander',
    'A morning of trail work with a local parks group.',
    120,
  );
  add(
    'sawyer',
    'fair',
    7,
    '18:30',
    'County fair planning night',
    'Community',
    'Hayward',
    'Meet the fair committee and see the proposed site layout.',
  );
  add(
    'racine',
    'monthly',
    8,
    '18:30',
    'Monthly county meeting',
    'County party',
    'Racine',
    'Local organizers share upcoming activities and committee updates.',
    90,
  );
  add(
    'douglas',
    'harbor',
    10,
    '11:00',
    'Harbor history walk',
    'Community',
    'Superior',
    'A waterfront walk about the history of the harbor.',
    90,
  );
  add(
    'bayfield',
    'park',
    13,
    '09:30',
    'Park cleanup',
    'Volunteer',
    'Bayfield',
    'A morning outdoors with local park volunteers.',
  );
  add(
    'dane',
    'meetup',
    19,
    '18:00',
    'County website workshop',
    'Community',
    'Madison',
    'A hands-on demonstration of updating local news and events.',
  );
  add(
    'brown',
    'green-bay-meeting',
    21,
    '18:00',
    'Monthly county meeting',
    'County party',
    'Green Bay',
    'An evening of committee reports and planning for the next month.',
  );
  return [...feeds].map(([county, items]) => ({ county, items }));
}
