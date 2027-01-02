// Exact shared occurrences merge. Unrelated events with the same title never do.
export function aggregate(feeds) {
  const events = new Map();
  const unavailable = [];
  for (const { county, items } of feeds) {
    if (!Array.isArray(items)) {
      unavailable.push(county);
      continue;
    }
    for (const { key, updated, ...event } of items) {
      const previous = events.get(key);
      if (previous) {
        if (!previous.counties.includes(county)) previous.counties.push(county);
        if ((Date.parse(updated) || 0) <= (Date.parse(previous.updated) || 0)) continue;
      }
      events.set(key, { ...event, key, updated, counties: previous?.counties || [county] });
    }
  }
  return { events: [...events.values()], unavailable, sources: feeds.map((feed) => feed.county) };
}
