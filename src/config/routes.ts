import { site as defaults } from './site';
import { calendarFor, registry } from './registry.mjs';
import { deployPreview } from './preview';

type County = {
  slug: string;
  name: string;
  contactEmail?: string;
  preview?: boolean;
  membershipUrl?: string;
  donationUrl?: string;
  logoPath?: string;
  socialLinks?: typeof defaults.socialLinks;
  description?: string;
};

const counties: County[] = registry(import.meta.env);
export const multi = counties.length > 0;
export const sites = multi
  ? counties.map((c) => ({
      slug: c.slug,
      base: '/' + c.slug,
      partyName: c.name + ' County Republican Party',
      shortName: c.name + ' GOP',
      countyName: c.name + ' County',
      description: c.description || defaults.description,
      contactEmail: c.contactEmail || '',
      preview: c.preview === true,
      logoPath: c.logoPath || '',
      donationUrl: c.donationUrl || '',
      membershipUrl: c.membershipUrl || '',
      socialLinks: c.socialLinks || [],
      calendar: deployPreview ? undefined : calendarFor(import.meta.env, c.slug),
    }))
  : [
      {
        ...defaults,
        preview: false,
        base: '',
        slug: import.meta.env.PUBLIC_COUNTY_SLUG?.trim() || '',
        membershipUrl: '',
        calendar: calendarFor(import.meta.env),
      },
    ];

export type Site = (typeof sites)[number];

export function siteFor(county?: string) {
  const site = sites.find((s) => s.base === (county ? '/' + county : ''));
  if (!site) throw Error('Unknown county ' + county);
  return site;
}

export function directoryPaths() {
  const paths = countyPaths();
  if (multi) paths.push({ params: { county: undefined } });
  return paths;
}

export function countyPaths() {
  return sites.map((site) => ({ params: { county: site.base ? site.slug : undefined } }));
}

// Multi-county Markdown lives under news/<slug>/ and events/<slug>/.
// Unscoped starter examples belong to the original single site only.
export function entriesFor<T extends { id: string }>(entries: T[], site: Site) {
  const prefix = site.base ? site.slug + '/' : '';
  return entries
    .filter((e) => e.id.startsWith(prefix) && !e.id.slice(prefix.length).includes('/'))
    .map((e) => ({ ...e, slug: e.id.slice(prefix.length) }));
}
