// The default view keeps the original map links. Only an explicit Events view turns them into filters.
const get = (id) => document.getElementById(id);
const controls = get('map-view');
if (controls) {
  const [websites, events] = controls.querySelectorAll('button');
  const browse = document.querySelector('.browse');
  const directory = browse.querySelector('.directory');
  const agenda = get('agenda');
  const picker = get('event-county');
  const range = get('event-range');
  const rows = [...agenda.querySelectorAll('details')];
  const heading = document.querySelector('.landscape h1');
  const subtitle = document.querySelector('.landscape p');
  const skip = browse.querySelector('.skip-link');
  const legend = browse.querySelector('.legend');
  const original = { title: heading.textContent, intro: subtitle.textContent, legend: [...legend.childNodes] };
  const regions = new Map([...browse.querySelectorAll('a[data-slug]')].map((a) => [
    a.dataset.slug, {
      a, name: a.querySelector('text').textContent.trim(), title: a.querySelector('title').textContent,
      label: a.getAttribute('aria-label'), href: a.getAttribute('href'),
    },
  ]));
  const params = new URLSearchParams(location.search);
  const selected = new Set((params.get('counties') || '').split(',').filter((slug) => regions.has(slug)));
  if (['week', 'weekend'].includes(params.get('when'))) range.value = params.get('when');
  let active = params.get('view') === 'events';

  function update() {
    const available = new Set();
    let count = 0;
    for (const row of rows) {
      const sources = row.dataset.sources.split(' ');
      const inRange = range.value === 'all' || row.dataset[range.value] === 'true';
      if (inRange) sources.forEach((slug) => available.add(slug));
      row.hidden = !inRange || (selected.size > 0 && !sources.some((slug) => selected.has(slug)));
      if (!row.hidden) count++;
    }
    for (const [slug, { a, name }] of regions) {
      a.setAttribute('aria-pressed', String(selected.has(slug)));
      a.classList.toggle('available', available.has(slug));
      const label = name + ' County' + (available.has(slug) ? '' : ' · No sample events');
      a.setAttribute('aria-label', label);
      a.querySelector('title').textContent = label;
    }
    get('event-picks').replaceChildren(...[...selected].map((slug) => {
      const chip = document.createElement('button');
      chip.textContent = regions.get(slug).name + ' ×';
      chip.setAttribute('aria-label', 'Remove ' + regions.get(slug).name);
      chip.onclick = () => { toggle(slug); picker.focus(); };
      return chip;
    }));
    picker.options[0].text = selected.size ? 'Add a county' : 'All counties';
    for (const option of picker.options) option.disabled = selected.has(option.value);
    picker.value = '';
    get('event-total').textContent = count + (count === 1 ? ' event' : ' events');
    get('event-empty').hidden = count > 0;
    get('event-reset').hidden = !selected.size && range.value === 'all';
    get('event-copy').textContent = 'Copy link';
    syncURL();
  }

  function syncURL() {
    const url = new URL(location.href);
    for (const key of ['view', 'counties', 'when']) url.searchParams.delete(key);
    if (active) {
      url.searchParams.set('view', 'events');
      if (selected.size) url.searchParams.set('counties', [...selected].join(','));
      if (range.value !== 'all') url.searchParams.set('when', range.value);
    }
    history.replaceState(null, '', url);
  }

  function toggle(slug) {
    if (!selected.delete(slug)) selected.add(slug);
    update();
  }

  function switchView(show) {
    active = show;
    browse.classList.toggle('events', active);
    websites.setAttribute('aria-pressed', String(!active));
    events.setAttribute('aria-pressed', String(active));
    directory.hidden = active;
    agenda.hidden = !active;
    heading.textContent = active ? 'Wisconsin events' : original.title;
    subtitle.textContent = active ? 'Select one or more counties to combine their calendars.' : original.intro;
    skip.href = active ? '#event-county' : '#county-search';
    skip.textContent = active ? 'Skip to event filters' : 'Skip to county list';
    if (active) {
      legend.replaceChildren(...['Has events', 'No sample events', 'Selected'].map((label) => {
        const span = document.createElement('span');
        span.append(document.createElement('i'), label);
        return span;
      }));
    } else legend.replaceChildren(...original.legend);
    for (const { a, label, href, title } of regions.values()) {
      if (active) {
        a.removeAttribute('href');
        a.setAttribute('role', 'button');
        a.setAttribute('tabindex', '0');
      } else {
        a.setAttribute('href', href);
        a.setAttribute('aria-label', label);
        a.querySelector('title').textContent = title;
        a.classList.remove('available');
        for (const key of ['role', 'aria-pressed', 'tabindex']) a.removeAttribute(key);
      }
    }
    if (active) update();
    else syncURL();
  }

  for (const [slug, { a }] of regions) {
    a.addEventListener('click', (event) => {
      if (!active) return;
      event.preventDefault();
      toggle(slug);
    });
    a.addEventListener('keydown', (event) => {
      if (!active || !['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      toggle(slug);
    });
  }
  websites.onclick = () => switchView(false);
  events.onclick = () => switchView(true);
  get('event-map').onclick = () => {
    const show = browse.classList.toggle('show-map');
    get('event-map').setAttribute('aria-expanded', String(show));
    get('event-map').textContent = show ? 'Hide map' : 'Show map';
  };
  picker.onchange = () => { if (picker.value) toggle(picker.value); };
  range.onchange = update;
  get('event-reset').onclick = () => { selected.clear(); range.value = 'all'; update(); };
  get('event-copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      get('event-copy').textContent = 'Copied!';
    } catch {
      get('event-copy').textContent = 'Copy the address bar';
    }
  };
  controls.hidden = false;
  if (active) switchView(true);
}
