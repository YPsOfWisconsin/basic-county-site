import { registry } from '../src/config/registry.mjs';
import { OAuth2Client } from 'google-auth-library';

const google = new OAuth2Client();
async function verify(idToken, audience) {
  const ticket = await google.verifyIdToken({ idToken, audience });
  return ticket.getPayload();
}

const limits = {
  headline: 120,
  intro: 600,
  mission: 3000,
  leadership: 3000,
  community: 3000,
  email: 254,
  phone: 40,
  address: 250,
  hours: 250,
  photo: 600000,
  alt: 180,
};
function valid(page, emailOptional) {
  if (!Number.isSafeInteger(page?.revision) || page.revision < 0) return false;
  if (Object.keys(page).length !== Object.keys(limits).length + 1) return false;
  for (const [key, max] of Object.entries(limits)) {
    if (typeof page[key] !== 'string' || page[key].length > max) return false;
  }
  if (!['headline', 'intro', 'mission', 'leadership', 'community'].every((k) => page[k].trim())) return false;
  if (
    !(emailOptional && page.email === '') &&
    !/^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+[.][a-zA-Z]+$/.test(page.email)
  )
    return false;
  return (
    !page.photo ||
    (page.alt.trim() && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(page.photo))
  );
}
function reply(status, body = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

// POST checks access. PUT always repeats verification, even after a successful POST.
export async function countyResponse(request, env, store, verifyToken = verify) {
  const url = new URL(request.url);
  const county = url.searchParams.get('county');
  if (!county || !/^[a-z0-9-]{1,64}$/.test(county)) return reply(400);
  const site = registry(env).find((c) => c.slug === county);
  if (env.PUBLIC_MULTI_COUNTY === 'true' && !site) return reply(404);
  const method = request.method;
  if (!['GET', 'POST', 'PUT'].includes(method)) return reply(405);
  try {
    let email;
    if (method !== 'GET') {
      const audience = env.PUBLIC_GOOGLE_CLIENT_ID?.trim();
      if (!audience || !env.COUNTY_ADMINS) return reply(503);
      const grants = JSON.parse(env.COUNTY_ADMINS);
      const token = request.headers.get('authorization')?.match(/^Bearer ([^ ]+)$/)?.[1];
      if (!token) return reply(401);
      let claims;
      try {
        claims = await verifyToken(token, audience);
      } catch {
        return reply(401);
      }
      email = claims?.email?.toLowerCase();
      const admins = grants?.[county];
      if (
        claims?.email_verified !== true ||
        !email?.endsWith('@gmail.com') ||
        !Array.isArray(admins) ||
        !admins.some((a) => typeof a === 'string' && a.trim().toLowerCase() === email)
      ) {
        return reply(403);
      }
    }

    const current = await store.getWithMetadata(county, { type: 'json' });
    const page = current?.data ?? null;
    if (method === 'GET') {
      if (page && !url.searchParams.has('photo')) {
        const { photo, ...text } = page;
        return reply(200, text);
      }
      return reply(200, page);
    }
    if (method === 'POST') return reply(200, { email, page });
    if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415);
    const body = await request.text();
    if (body.length > 700000) return reply(413);
    let next;
    try {
      next = JSON.parse(body);
    } catch {
      return reply(400);
    }
    if (!valid(next, site?.preview && !site.contactEmail)) return reply(422);
    if (next.revision !== (page?.revision ?? 0)) return reply(409);
    next.revision++;
    const condition = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
    const result = await store.setJSON(county, next, condition);
    return result.modified ? reply(200, { revision: next.revision }) : reply(409);
  } catch {
    return reply(503);
  }
}
