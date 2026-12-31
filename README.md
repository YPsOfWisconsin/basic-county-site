# County Republican Party website starter

A small, static Astro 5+ starter for a local Republican Party or county GOP website. Pages use Markdown. Optional Google Calendar events use a browser script and a read-only Netlify Function.

## Requirements and local setup

- Node.js 22.23.4+ on the 22.x line, or 23.5+ (required by the current Astro release and its build dependencies)
- npm

```sh
npm install
npm run dev
```

Open the local URL printed by Astro. Before publishing, run:

```sh
npm run check
npm run build
npm run preview
```

The generated site is in `dist/`. Commit the package lockfile created by `npm install` so future installs use the same dependency versions.

## Project map

```text
public/
  _headers                  Security headers for Cloudflare Pages / Netlify
src/
  components/               Shared header, footer, and event card
  config/site.ts            Site name, contact, donation, and social links
  content/
    events/                 One Markdown file per event
    news/                   One Markdown file per news post
  layouts/SiteLayout.astro  Shared page shell, navigation, and SEO metadata
  pages/                    File-based routes and event calendar endpoint
  styles/global.css         Theme variables and site-wide styles
  utils/events.ts           Calendar date and iCalendar text helpers
astro.config.mjs
```

## Customize the site

1. Edit `src/config/site.ts` to set the party name, county, short description, logo path, donation URL, contact email, and social profiles. The sample identity and links are fictional examples; replace them before launch. The logo path is optional and should point to a file in `public/`, such as `/images/county-logo.svg`.
2. Update the CSS custom properties at the top of `src/styles/global.css` to change the colors, type, and page width. Check text contrast after changing colors.
3. Replace the sample copy in the pages and Markdown entries. The global navigation and footer are in `src/components/` and appear through the single shared layout.
4. Set `site` in `astro.config.mjs` to the canonical production URL. This is used for absolute Open Graph URLs and calendar event identifiers.

Public pages have static HTML defaults. The optional Calendar and editor integrations use browser JavaScript to load updates.

## Add news

Create a Markdown file in `src/content/news/`, for example `src/content/news/community-cleanup.md`:

```md
---
title: "Neighbors gather for a community cleanup"
pubDate: 2027-03-08
description: "Volunteers met downtown to help care for shared public spaces."
author: "Cedar Valley County GOP"
---

Write the story here in Markdown. Keep updates factual, useful, and respectful.
```

The news index and `/news/community-cleanup` route are generated from that file. `title`, `pubDate`, and `description` are required; `author` is optional.

The homepage and news list show posts published within the past year. Older posts are omitted from the generated news pages.

## Google Calendar events (optional)

1. Create a [dedicated public calendar](https://support.google.com/calendar/answer/37083) with public event details. Keep personal appointments and private meeting links elsewhere. Copy its Calendar ID from Settings → Integrate calendar.
2. Enable the [Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com) and create an [API key](https://developers.google.com/workspace/guides/create-credentials) restricted to that API. The server reads public data only.
3. Copy the template to a local file with `cp -n .env.example .env`. Set `PUBLIC_GOOGLE_CALENDAR_ID` and `GOOGLE_CALENDAR_API_KEY`. Never commit the key. Restart the dev server after configuration changes.
4. Run `npm run dev` and check /events/ and the homepage. Test with four future events, then edit one and cancel another. Run `npm test` for offline tests.
5. In Netlify, set the calendar ID for builds and functions and the key for functions only. Deploy once. Plain static hosting and Astro preview alone do not serve the function. Use the development server locally.

The homepage shows three events and /events/ lists the next 365 days. Event titles link to Google for details. The [API](https://developers.google.com/workspace/calendar/api/v3/reference/events/list) expands recurring meetings. Times display in US Central time. Pages poll every five minutes while visible and on tab return. Successful responses can be cached for five minutes. Edits need no build. If the service fails, the list shows a warning and a public calendar link. There is no separate calendar grid.

With no calendar ID, the original Markdown events and detail pages remain enabled. Setting an ID disables those pages and their static downloads. Google events have their own browser-generated downloads.

## Add events and calendar links using Markdown

Create one Markdown file per event in `src/content/events/`:

```md
---
title: "Monthly county committee meeting"
date: 2027-03-18
endDate: 2027-03-18
location: "County Library, 10 Main Street"
description: "A public meeting to hear updates and plan local outreach."
registrationLink: "https://example.org/register"
---

Add any extra event details here. The description in the frontmatter appears in
event listings and calendar entries; this Markdown body appears on the event page.
```

`title`, `date`, `location`, and `description` are required. `endDate` and `registrationLink` are optional. Dates use `YYYY-MM-DD`; if an end date is provided, it is the final calendar day of the event. Upcoming events are sorted by date; past events and their detail/calendar pages are not generated. The home page automatically shows up to three upcoming events and hides the events section when there are none.

Every event detail page includes an **Add to Google Calendar** link and a downloadable `.ics` file for Apple Calendar, Outlook, and other calendar apps. Calendar entries are all-day events; set `date` and `endDate` to the appropriate local event days.

## Documents

Place public PDFs and other downloadable files in `public/documents/`, then link using a root-relative URL, for example:

```md
[Read the county party platform](/documents/county-platform.pdf)
```

Files in `public/` are copied unchanged to the built site. Do not put private, member-only, or sensitive files there: public assets can be downloaded by anyone.

## Contact and donations

The contact page uses a `mailto:` link so the site works without a form service. For a hosted form, use a provider such as [Formspree](https://formspree.io/) or Netlify Forms, and add its form endpoint/attributes only after reviewing its privacy and spam protections. Fundraising is an external link configured in `src/config/site.ts`; this starter does not collect or store payment data.

## Deployment

Build output is static and can be served by Cloudflare Pages, Netlify, GitHub Pages, or any static host.

### Cloudflare Pages

- Connect the repository to Pages.
- Build command: `npm run build`
- Build output directory: `dist`
- Set the production `site` URL in `astro.config.mjs`.

### Netlify

Connect the repository to Netlify and use the included `netlify.toml` build command and publish directory. Netlify runs the optional Calendar and county editor functions.

### GitHub Pages

Use a GitHub Actions workflow to install dependencies and run `npm run build`, then publish `dist/`. For a project site hosted below a repository path, configure Astro's `base` option and check all generated links. GitHub Pages does not apply the `_headers` file; configure equivalent headers at a CDN/proxy if you need them.

## Migration from an existing site or NationBuilder

See [MIGRATION.md](./MIGRATION.md) for a practical inventory and content-conversion workflow, NationBuilder-specific guidance, and a list of features intentionally outside this starter's scope.

## Security and privacy

Public pages require no account. The optional editor uses Google Sign-In and stores published content in Netlify Blobs. Update the privacy page when adding services. The `public/_headers` file supplies baseline browser security headers on Cloudflare Pages and Netlify. Review and adapt the Content Security Policy before adding external scripts, fonts, embeds, or forms. Use HTTPS in production.

## County website editor

Open `/admin/` with `npm run dev`. Without a Google client ID, **Open local preview** saves to this browser only. Production builds never offer a preview bypass.

### Set up one test administrator

1. In [Google Cloud](https://console.cloud.google.com/auth/clients) select the Calendar project and create a **Web application** OAuth client. Use the basic identity scopes only. For an external app in testing, add the test Gmail account under Audience.
2. Add `http://localhost:4321`, `http://127.0.0.1:4321` and the exact deployed HTTPS origin under Authorized JavaScript origins. Use `http://localhost:4321/admin/` for local sign-in. The Google button uses a popup. There is no client secret or redirect endpoint in this app.
3. Add these settings to the ignored local `.env` and restart Astro. Leave the existing Calendar settings unchanged.

```dotenv
PUBLIC_COUNTY_SLUG=cedar-valley
PUBLIC_GOOGLE_CLIENT_ID=REPLACE.apps.googleusercontent.com
COUNTY_ADMINS='{"cedar-valley":["your-address@example.invalid"]}'
```

4. Replace the sample address with the exact Gmail address returned by Google. Calendar permissions are separate. Share the county calendar with that account for event editing.
5. In Netlify configure the public settings for builds and the client ID for Functions too. Set COUNTY_ADMINS for Functions only, as raw JSON without the outer single quotes. Keep this list out of Git and untrusted preview deployments. Redeploy after changes. Remove an address to revoke publishing access.

The backend checks the token audience, signature, expiration, verified Gmail address and county assignment on every save. The browser keeps the ID token in memory. Reloading signs out of the editor and leaves Google signed in. If the token expires during an edit, sign in again and retry the save.

### Storage and limits

Local authenticated changes are shared in server memory until restart. Netlify stores one public JSON document per county in Blobs with conditional writes. This build renders one configured county. Changing the slug selects another document. Set the matching static defaults in `src/config/site.ts` and `src/admin/content.ts` for visitors without JavaScript or during an outage.

All published fields are public. Never use these pages for membership lists, payments or personal records. One homepage photo is resized and saved as JPEG with a 600,000-character encoded limit. There is no revision history. If another editor publishes first, copy your changes and reload.

Run `npm test` for Calendar and county API tests. Google identity and storage are simulated in the county tests.

## License

Released under the MIT License. See [LICENSE](./LICENSE).
