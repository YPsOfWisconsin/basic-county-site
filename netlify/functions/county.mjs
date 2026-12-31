import { getStore } from '@netlify/blobs';
import { countyResponse } from '../../server/county.mjs';

export default async function handler(request) {
  const store = getStore({ name: 'county-pages', consistency: 'strong' });
  return countyResponse(request, process.env, store);
}
