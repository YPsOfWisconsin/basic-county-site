import { getCollection } from 'astro:content';
import { entriesFor, sites, type Site } from '../config/routes';
import { upcomingEvents } from './events';
import { recentNews } from './news';

export async function eventsFor(site: Site) {
  if (site.calendar) return [];
  return upcomingEvents(entriesFor(await getCollection('events'), site));
}

export async function newsFor(site: Site) {
  return recentNews(entriesFor(await getCollection('news'), site));
}

export async function eventPaths() {
  return (
    await Promise.all(
      sites.map(async (site) =>
        (await eventsFor(site)).map((event) => ({
          params: { county: site.base ? site.slug : undefined, slug: event.slug },
          props: { event },
        })),
      ),
    )
  ).flat();
}

export async function newsPaths() {
  return (
    await Promise.all(
      sites.map(async (site) =>
        (await newsFor(site)).map((post) => ({
          params: { county: site.base ? site.slug : undefined, slug: post.slug },
          props: { post },
        })),
      ),
    )
  ).flat();
}
