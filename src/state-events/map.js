import { matchesCounty, matchesFilter } from './filters.mjs';

// The map stays a directory of ordinary links unless a visitor opens a preview.
const get = (id) => document.getElementById(id);
const controls = get('map-view');
if (import.meta.env.PUBLIC_DEPLOY_PREVIEW === 'true' && controls) {
  const buttons = [...controls.querySelectorAll('button[data-view]')];
  const browse = document.querySelector('.browse');
  const directory = browse.querySelector('.directory');
  const agenda = get('agenda');
  const picker = get('event-county');
  const filters = { when: get('event-range'), skill: get('task-skill'), minutes: get('task-time') };
  const rows = [...agenda.querySelectorAll('details[data-sources]')];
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
  let view = 'websites';

  function update() {
    const available = new Set();
    const taskMode = view === 'volunteer';
    const noun = taskMode ? 'task' : 'event';
    const values = { view };
    for (const [key, select] of Object.entries(filters)) values[key] = select.value;
    let count = 0;
    for (const row of rows) {
      const sources = row.dataset.sources.split(' ');
      const matches = taskMode === row.hasAttribute('data-skill') && matchesFilter(row.dataset, values);
      if (matches) sources.forEach((slug) => available.add(slug));
      row.hidden = !matches || !matchesCounty(sources, selected);
      if (!row.hidden) count++;
    }
    for (const [slug, { a, name }] of regions) {
      a.setAttribute('aria-pressed', String(selected.has(slug)));
      a.classList.toggle('available', available.has(slug));
      const label = name + ' County' + (available.has(slug) ? '' : ' · No matching ' + noun + 's');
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
    for (const option of picker.options) {
      option.disabled = selected.has(option.value);
      option.hidden = Boolean(option.value) && !available.has(option.value);
    }
    picker.value = '';
    get('event-total').textContent = count + ' ' + noun + (count === 1 ? '' : 's');
    get('event-empty').hidden = count > 0;
    get('event-empty').textContent = 'No matching sample ' + noun + 's. Try another county or clear the filters.';
    get('event-reset').hidden = !selected.size && !Object.values(filters).some((f) => !f.hidden && f.selectedIndex > 0);
    get('event-copy').textContent = 'Copy link';
    agenda.querySelector('.schedule').scrollTop = 0;
    syncURL();
  }

  function syncURL() {
    const url = new URL(location.href);
    for (const key of ['view', 'counties', ...Object.keys(filters)]) url.searchParams.delete(key);
    if (view !== 'websites') {
      url.searchParams.set('view', view);
      if (selected.size) url.searchParams.set('counties', [...selected].join(','));
      for (const [key, select] of Object.entries(filters)) {
        if (!select.hidden && select.selectedIndex > 0) url.searchParams.set(key, select.value);
      }
    }
    history.replaceState(null, '', url);
  }

  function toggle(slug) {
    if (!selected.delete(slug)) selected.add(slug);
    update();
  }

  function switchView(next) {
    view = next;
    const active = view !== 'websites';
    const taskMode = view === 'volunteer';
    browse.classList.toggle('events', active);
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
    directory.hidden = active;
    agenda.hidden = !active;
    for (const el of agenda.querySelectorAll('[data-for]')) el.hidden = el.dataset.for !== view;
    skip.href = active ? '#event-county' : '#county-search';
    if (active) {
      heading.textContent = taskMode ? 'Volunteer board' : 'Wisconsin events';
      subtitle.textContent = taskMode
        ? 'Find a task that fits your skills and schedule.'
        : 'Select one or more counties to combine their calendars.';
      get('list-heading').textContent = taskMode ? 'Open tasks' : 'Upcoming events';
      skip.textContent = taskMode ? 'Skip to task filters' : 'Skip to event filters';
      const labels = taskMode ? ['Has tasks', 'No matching tasks'] : ['Has events', 'No matching events'];
      legend.replaceChildren(...[...labels, 'Selected'].map((label) => {
        const span = document.createElement('span');
        span.append(document.createElement('i'), label);
        return span;
      }));
    } else {
      heading.textContent = original.title;
      subtitle.textContent = original.intro;
      legend.replaceChildren(...original.legend);
      skip.textContent = 'Skip to county list';
    }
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
      if (view === 'websites') return;
      event.preventDefault();
      toggle(slug);
    });
    a.addEventListener('keydown', (event) => {
      if (view === 'websites' || !['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      toggle(slug);
    });
  }
  for (const button of buttons) button.onclick = () => switchView(button.dataset.view);
  get('event-map').onclick = () => {
    const show = browse.classList.toggle('show-map');
    get('event-map').setAttribute('aria-expanded', String(show));
    get('event-map').textContent = show ? 'Hide map' : 'Show map';
  };
  picker.onchange = () => { if (picker.value) toggle(picker.value); };
  for (const [key, select] of Object.entries(filters)) {
    if ([...select.options].some((o) => o.value === params.get(key))) select.value = params.get(key);
    select.onchange = update;
  }
  get('event-reset').onclick = () => {
    selected.clear();
    for (const select of Object.values(filters)) select.selectedIndex = 0;
    update();
    picker.focus();
  };
  get('event-copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      get('event-copy').textContent = 'Copied!';
    } catch {
      get('event-copy').textContent = 'Copy the address bar';
    }
  };
  for (const help of agenda.querySelectorAll('.help')) {
    const draft = help.closest('.description').querySelector('.draft');
    help.onclick = () => {
      draft.hidden = !draft.hidden;
      help.setAttribute('aria-expanded', String(!draft.hidden));
      help.textContent = draft.hidden ? 'I can help' : 'Close draft';
      if (!draft.hidden) draft.scrollIntoView({ block: 'nearest' });
    };
    draft.querySelector('button').onclick = async () => {
      const status = draft.querySelector('[role=status]');
      try {
        await navigator.clipboard.writeText(draft.querySelector('p').textContent);
        status.textContent = 'Copied. Nothing sent.';
      } catch {
        status.textContent = 'Select the text above to copy it.';
      }
    };
  }
  controls.hidden = false;
  if (['events', 'volunteer'].includes(params.get('view'))) switchView(params.get('view'));
}
