import counties from './counties.json' with { type: 'json' };

// The static build and both Netlify Functions must agree even with no environment overrides.
export function isMultiCounty(env) {
  return env.PUBLIC_MULTI_COUNTY !== 'false';
}

// A sample county or deploy preview must never send a visitor to a checkout.
export function paymentLinks(site, deployPreview) {
  function checked(link) {
    if (!link) return '';
    const url = new URL(link);
    if (typeof link !== 'string' || url.protocol !== 'https:' || url.username || url.password)
      throw Error('Use public HTTPS payment links for ' + (site.slug || site.countyName));
    return deployPreview || site.preview ? '' : link;
  }
  return {
    membershipUrl: checked(site.membershipUrl),
    donationUrl: checked(site.donationUrl),
  };
}

// The static build and both Functions resolve the same public list. Never put grants here.
export function registry(env, entries = counties) {
  if (!isMultiCounty(env)) return [];
  if (!Array.isArray(entries) || !entries.length) throw Error('Configure at least one county');
  const seen = new Set();
  for (const county of entries) {
    const { slug, name, preview, contactEmail, socialLinks = [] } = county;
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
    paymentLinks(county, false);
    for (const { url: link } of socialLinks) {
      if (link && new URL(link).protocol !== 'https:') throw Error('Use HTTPS links for ' + slug);
    }
  }
  return entries;
}

export function calendarFor(env, slug) {
  if (!isMultiCounty(env)) return slug ? undefined : env.PUBLIC_GOOGLE_CALENDAR_ID?.trim();
  const county = registry(env).find((c) => c.slug === slug);
  if (!county) return undefined;
  if (env.PUBLIC_DEPLOY_PREVIEW === 'true') return county.previewCalendarId?.trim();
  const key = 'PUBLIC_GOOGLE_CALENDAR_ID_' + slug.toUpperCase().replaceAll('-', '_');
  return (env[key] || county.calendarId || '').trim();
}
