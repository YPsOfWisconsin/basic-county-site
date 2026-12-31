import { site } from '../config/site';

export const fields = {
  headline: 'Building a stronger community, together.',
  intro:
    site.description +
    ' Get to know your neighbors, take part in local conversations, and help shape the future of ' +
    site.countyName +
    '.',
  mission:
    'The ' +
    site.shortName +
    ' brings together residents who believe in personal responsibility, opportunity, strong communities, and accountable government. We support local candidates and encourage thoughtful participation in the decisions that affect ' +
    site.countyName +
    '.\n\nOur work is local: listening to neighbors, sharing reliable information, welcoming new volunteers, and helping people understand how to take part in civic life.',
  leadership:
    'Our county committee is made up of local volunteers and representatives from across the county. We welcome questions from residents and encourage prospective volunteers to attend an open meeting.',
  community:
    'We respect that people may come to public service with different experiences and perspectives. We aim to have constructive conversations, treat neighbors with dignity, and focus on practical ways to improve our community.',
  email: site.contactEmail,
  phone: '',
  address: '',
  hours: '',
  photo: '',
  alt: '',
};
export type Page = typeof fields & { revision: number };
export const county = import.meta.env.PUBLIC_COUNTY_SLUG?.trim() || '';
export const clientId = import.meta.env.PUBLIC_GOOGLE_CLIENT_ID?.trim() || '';
export const configured = Boolean(clientId && county);
export const demo = import.meta.env.DEV && !clientId;
export const endpoint = '/.netlify/functions/county?county=' + encodeURIComponent(county);
const localKey = 'county-preview:' + (county || site.shortName);

export function localPage(): Page {
  if (!demo) throw Error('Local preview disabled');
  return JSON.parse(localStorage.getItem(localKey) || 'null') || { ...fields, revision: 0 };
}

export function saveLocal(page: Page) {
  if (!demo || localPage().revision !== page.revision) throw Error('Conflict');
  localStorage.setItem(localKey, JSON.stringify({ ...page, revision: page.revision + 1 }));
}

// Public reads never need a session or access to editor grants.
export async function publicPage(withPhoto: boolean) {
  if (demo) return localPage();
  if (!configured) return null;
  const response = await fetch(endpoint + (withPhoto ? '&photo=1' : ''), {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw Error('Public content unavailable');
  return (await response.json()) as Page | null;
}
