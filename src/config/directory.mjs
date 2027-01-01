import shapes from '../data/wisconsin.json' with { type: 'json' };
import websites from './county-websites.json' with { type: 'json' };

// A hosted site always wins. Unconfirmed external URLs fall back to the state directory.
export function directory(sites, admin = false) {
  const hosted = new Map(sites.map((site) => [site.slug, site]));
  const keys = new Set([...Object.keys(shapes), ...hosted.keys()]);
  const entries = [];
  for (const slug of keys) {
    const site = hosted.get(slug);
    if (admin && !site) continue;
    const shape = shapes[slug];
    const name = site?.countyName ?? shape.name + ' County';
    const website = websites[slug];
    const href = site
      ? site.base + (admin ? '/admin/' : '/')
      : website || 'https://wisgop.org/counties/' + slug + '/';
    const kind = site
      ? site.preview
        ? 'Preview'
        : 'Local site'
      : website
        ? 'County website'
        : 'WisGOP profile';
    entries.push({ slug, name, href, kind, shape, local: Boolean(site) });
  }
  return entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
