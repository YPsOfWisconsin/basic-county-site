// Use the same rules for the map legend and the visible list.
export function matchesFilter(row, { view, when, skill, minutes }) {
  if (view === 'volunteer') {
    return (!skill || row.skill === skill) && (!minutes || Number(row.minutes) <= Number(minutes));
  }
  return when === 'all' || row[when] === 'true';
}

export function matchesCounty(sources, selected) {
  return !selected.size || sources.some((slug) => selected.has(slug));
}
