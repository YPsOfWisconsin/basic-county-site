import counties from './counties.json' with { type: 'json' };

// The static build and both Functions resolve the same public list. Never put grants here.
export function registry(env, entries = counties) {
  if (env.PUBLIC_MULTI_COUNTY !== 'true') return [];
  if (!Array.isArray(entries) || !entries.length) throw Error('Configure at least one county');
  const seen = new Set();
  for (const { slug, name, preview, contactEmail, donationUrl, membershipUrl, socialLinks = [] } of entries) {
    if (
      typeof slug !== 'string' ||
      slug === 'admin' ||
      !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
      slug.length > 64 ||
      seen.has(slug)
    )
      throw Error('Invalid or duplicate county slug: ' + slug);
    seen.add(slug);
    const validContact =
      (preview === true && !contactEmail) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail);
    if (typeof name !== 'string' || !name.trim() || !validContact)
      throw Error('Check county name and contact email for ' + slug);
    for (const link of [donationUrl, membershipUrl, ...socialLinks.map((s) => s.url)]) {
      if (link && new URL(link).protocol !== 'https:') throw Error('Use HTTPS links for ' + slug);
    }
  }
  return entries;
}

export function calendarFor(env, slug) {
  if (env.PUBLIC_MULTI_COUNTY !== 'true') return slug ? undefined : env.PUBLIC_GOOGLE_CALENDAR_ID?.trim();
  const county = registry(env).find((c) => c.slug === slug);
  if (!county) return undefined;
  const key = 'PUBLIC_GOOGLE_CALENDAR_ID_' + slug.toUpperCase().replaceAll('-', '_');
  return (env[key] || county.calendarId || '').trim();
}
