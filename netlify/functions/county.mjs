import { getStore } from '@netlify/blobs';
import { countyResponse } from '../../server/county.mjs';

export default async function handler(request, context) {
  if (context?.deploy?.context === 'deploy-preview') return new Response(null, { status: 404 });
  const store = getStore({ name: 'county-pages', consistency: 'strong' });
  return countyResponse(request, process.env, store);
}
