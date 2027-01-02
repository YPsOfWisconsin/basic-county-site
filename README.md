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
  config/site.ts            Single-site identity and shared defaults
  config/counties.json      Participating counties for a shared deployment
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

1. Edit [counties.json](src/config/counties.json) for the Wisconsin directory or [site.ts](src/config/site.ts) for a single-county site. Replace sample contact details and links before launching a live county. The optional logo path points to a file in `public/`, such as `/images/county-logo.svg`.
2. Update the CSS custom properties at the top of `src/styles/global.css` to change the colors, type, and page width. Check text contrast after changing colors.
3. Replace the sample copy in the pages and Markdown entries. The global navigation and footer are in `src/components/` and appear through the single shared layout.
4. Set `site` in `astro.config.mjs` to the canonical production URL. This is used for absolute Open Graph URLs and calendar event identifiers.

Public pages have static HTML defaults. The optional Calendar and editor integrations use browser JavaScript to load updates.

## One deployment for several counties

Netlify Deploy Previews enable the map and a browser-only editor via [netlify.toml](netlify.toml). Choose **Try editor** on the map or a county page, then **Save preview** and **View website**. **Reset demo** clears the selected county's edits in this browser. Use sample data only, especially on shared devices.

Expand an event on the homepage or Events page to use **Add to Google Calendar** or **Download .ics**. Racine reads the public **County Website Test Events** Google Calendar. Change its events in Google Calendar to test the feed without redeploying. Other previews with no calendar or Markdown events show two generated samples. Saving an event adds it to your own calendar. Resetting the website demo won't remove it.

Keep `PUBLIC_DEPLOY_PREVIEW` scoped to Deploy Previews and keep credentials out of that context. These builds skip Google sign-in and live checkouts. The editor function rejects preview requests. The events function reads only public Google iCalendar feeds explicitly listed as `previewCalendarId` in [counties.json](src/config/counties.json). Production ignores that field.

On the membership button PR, the Deploy Preview sets `PUBLIC_COMPARE_MEMBERSHIP=true`. This adds **A · Standard** and **B · Bold** to county homepages alongside **Try editor** and sample events. Open `/racine/?join=a` or `/racine/?join=b` to share a design. Both buttons go to the same place. Production always uses A and ignores the comparison parameter.

The Wisconsin directory is the default for local development, production and both Netlify Functions. To run the single-county starter, set `PUBLIC_MULTI_COUNTY=false` for **both builds and functions** and rebuild. An existing `false` setting overrides the new default. For each county ready to go live, set a verified public contact address in [counties.json](src/config/counties.json) and remove its `preview` flag.

Each live row needs only a stable URL slug, a display name without “County” and a public contact address.

```json
{ "slug": "racine", "name": "Racine", "contactEmail": "racine@example.org" }
```

- `/` lists sites. `/racine/` and `/racine/events/` are generated from the same templates as every other county. `/admin/` lists editors and `/racine/admin/` opens Racine’s sign-in page.
- Add optional `membershipUrl`, `donationUrl`, `description`, `logoPath` or `socialLinks` to a row. Use HTTPS for external destinations. Missing payment links are hidden. Keep photos and documents under `public/images/<slug>/` or `public/documents/<slug>/`.
- Set `calendarId` on the row or override it with `PUBLIC_GOOGLE_CALENDAR_ID_RACINE` for builds and functions. Uppercase the slug and replace hyphens with underscores. One optional server-only Calendar API key serves all public calendars. Multi-county mode ignores the single-site calendar.
- Place Markdown in `src/content/news/racine/` and `src/content/events/racine/`. Counties can reuse filenames. Google Calendar replaces Markdown events only for the county with that calendar. Top-level samples stay in single-site mode. Include the county prefix in local links you write in Markdown.
- Use one Google web client per deployment and set the private `COUNTY_ADMINS` JSON by slug, e.g. `{"racine":["your-address@example.invalid"],"dane":[]}`. A county with an empty or missing grant list has no publishers. Use an approved Gmail address for the actual grant. Calendar sharing is separate.

Adding a county or changing configuration requires one rebuild. Routine editor and Google Calendar updates do not. Keep slugs stable because they also identify stored content and permissions. The slug `admin` is reserved.

### Wisconsin map

The map and searchable list use the same destinations in [directory.mjs](src/config/directory.mjs). A local `counties.json` entry takes precedence. Other counties open the HTTPS homepages in [county-websites.json](src/config/county-websites.json) or their [WisGOP county profile](https://wisgop.org/county-parties/) when the independent destination is uncertain. Only local counties appear in the editor picker.

A county marked `"preview": true` shows a sample notice and asks search engines not to index it. Preview pages are public. Without a public email, contact links open the county’s WisGOP profile. Adding a preview gives nobody editing access. Use lowercase Wisconsin county names with punctuation and spaces replaced by a single hyphen, such as `st-croix`.

[Map outlines](src/data/wisconsin.json) come from the [2024 U.S. Census Bureau 1:5,000,000 county cartographic boundaries](https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_5m.zip), filtered to STATEFP 55, projected to Wisconsin Transverse Mercator (EPSG:3071) and rounded to an 800-unit SVG width. The SVG and ordinary links work without a map service, token or browser JavaScript.

### County artwork and daylight

Each illustrated homepage switches at approximate local sunrise and sunset. The daylight script uses the county center derived from the Census boundaries above, or the optional landmark coordinates in [landmarks.json](src/data/landmarks.json). It works across visitor time zones without requesting location access. With JavaScript disabled the day illustration stays visible.

To add a scene, create a file named for the county slug in [landmarks](src/components/art/landmarks) and add its label and area to the JSON file. [Bayfield](src/components/art/landmarks/bayfield.astro) shows how to combine the shared sky, woods and water with custom artwork. Astro includes just the chosen drawing in each homepage. Counties without a drawing use the shared countryside illustration.

The county name and artwork are separate from the editable introduction and photo. The homepage shows the next available events above that introduction. Preview counties with an existing website also link to it from the top bar. The fonts and their licenses live under [public/fonts](public/fonts/).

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
2. Copy the template to a local file with `cp -n .env.example .env`. Set `PUBLIC_GOOGLE_CALENDAR_ID_RACINE` for Racine or `PUBLIC_GOOGLE_CALENDAR_ID` in single-site mode. The function can read Google's public iCalendar feed with just the ID.
3. Optionally enable the [Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com) and set `GOOGLE_CALENDAR_API_KEY` to an [API key](https://developers.google.com/workspace/guides/create-credentials) restricted to that API. This selects the JSON API and links event titles to Google. Never commit the key.
4. Run `npm run dev` and check the county homepage and Events page. Test with four future events, then edit one and cancel another. Run `npm test` for offline tests.
5. In Netlify, set the calendar ID for builds and functions and the optional key for functions only. Deploy once. Plain static hosting and Astro preview alone do not serve the function. Use the development server locally.

The homepage shows three events and the Events page lists the next 365 days. Recurring meetings are expanded and times display in US Central time. Pages poll every five minutes while visible and on tab return. Successful responses can be cached for five minutes. Edits need no build. If the service fails, the list shows a warning and a public calendar link. There is no separate calendar grid.

With no calendar ID, the original Markdown events and detail pages remain enabled. Setting an ID disables those pages and their static downloads. For Google events, the function looks up the requested ID in the county’s current public events and returns an iCalendar attachment.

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

## Membership and donations

The homepage banner and the header on interior pages share one membership link. Set `membershipUrl` to the county-approved HTTPS page for joining and renewing. Use `src/config/site.ts` for a single site or the county’s entry in `src/config/counties.json` for a multi-county build.

- Leave it blank to direct visitors to the membership section on **Get involved**. Confirm the public contact email before launch.
- Set `donationUrl` separately for gifts. It never serves as a membership fallback.
- Sample counties and Netlify Deploy Previews show a local membership demo and hide both checkout links.

## Contact

The contact page uses a `mailto:` link so the site works without a form service. For a hosted form, use a provider such as [Formspree](https://formspree.io/) or Netlify Forms, and add its form endpoint/attributes only after reviewing its privacy and spam protections. The site does not collect or store payment data.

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

Local authenticated changes are shared in server memory until restart. Netlify stores one public JSON document per county in Blobs with conditional writes. The county slug selects the document. Set matching static defaults in the site configuration and `src/admin/defaults.ts` for visitors without JavaScript or during an outage.

All published fields are public. Never use these pages for membership lists, payments or personal records. One homepage photo is resized and saved as JPEG with a 600,000-character encoded limit. There is no revision history. If another editor publishes first, copy your changes and reload.

Run `npm test` for Calendar and county API tests. Google identity and storage are simulated in the county tests.

## License

Released under the MIT License. See [LICENSE](./LICENSE).
