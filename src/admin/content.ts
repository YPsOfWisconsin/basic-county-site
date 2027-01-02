import type { defaultFields } from './defaults';
import { deployPreview } from '../config/preview';

export type Fields = ReturnType<typeof defaultFields>;
export type Page = Fields & { revision: number };
const county = document.documentElement.dataset.county || '';
export const clientId = deployPreview ? '' : import.meta.env.PUBLIC_GOOGLE_CLIENT_ID?.trim() || '';
export const configured = Boolean(clientId && county);
export const demo = deployPreview || (import.meta.env.DEV && !clientId);
export const endpoint = '/.netlify/functions/county?county=' + encodeURIComponent(county);
const localKey = 'county-preview:' + (county || 'single');

export function localPage(): Page | null {
  if (!demo) throw Error('Local preview disabled');
  return JSON.parse(localStorage.getItem(localKey) || 'null');
}

export function resetLocal() {
  if (!demo) throw Error('Local preview disabled');
  localStorage.removeItem(localKey);
}

export function saveLocal(page: Page) {
  if (!demo || (localPage()?.revision ?? 0) !== page.revision) throw Error('Conflict');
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
