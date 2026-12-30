# Content migration guide

Treat migration as an editorial review, not a bulk copy. Check every page for accuracy, current dates, accessibility, permissions, and personal information before publication.

## 1. Inventory the current site

Make a simple checklist or spreadsheet of:

- Mission statement, priorities, and county/precinct coverage
- About page history and current leadership (confirm names, titles, and consent)
- Current news worth retaining, with original publication dates and source links
- Upcoming events and recurring meetings (confirm every date, venue, and registration link)
- Volunteer opportunities and a current contact method
- Public documents, their owners, and whether each is still current
- Donation and social links

Prioritize useful current content. Archive or omit stale event listings, outdated endorsements, old contact details, private member information, and duplicate pages. Ask the relevant local officers to approve political and organizational statements before launch.

## 2. Convert NationBuilder pages to Markdown

1. Export or copy only content you are authorized to reuse. NationBuilder exports and page HTML can contain contact records, form submissions, tracking markup, and private information; keep those out of this public static site.
2. For each page, retain the meaningful heading, concise body copy, and relevant links. Remove navigation/footer markup, scripts, inline styles, tracking pixels, and embedded widgets.
3. Create a corresponding `.astro` page for stable top-level pages such as About or Volunteer, or a Markdown entry in `src/content/news/` for an article. Use the sample frontmatter in `README.md`.
4. For events, create one file under `src/content/events/` and confirm the date, location, public description, and registration link.
5. Review the converted page in the browser at mobile and desktop widths. Check headings, link labels, image alternatives, dates, and outbound URLs.

Do not paste NationBuilder member/CRM exports into the repository. This template has no access controls, so anything committed to `public/` or content folders should be treated as public.

## 3. PDFs and other documents

Copy approved public documents to `public/documents/` and link to them with a path such as `/documents/meeting-agenda.pdf`. For a larger file or a document that changes frequently, link to an official hosted source instead. Replace old document links only after verifying the new file and its publication date. Do not publish scans containing private signatures, personal contact details, or other sensitive information without authorization.

## 4. Features intentionally not included

This baseline intentionally does not implement NationBuilder-style CRM/contact profiles, email blasts, member logins, payment processing, advanced forms, event ticketing, or analytics. Keeping those out makes the site simpler and avoids storing personal data in a static repository.

Practical replacements:

- **Contact / volunteer requests:** a hosted form such as Formspree or Netlify Forms. Explain the service in the privacy policy and restrict access to submissions.
- **Fundraising:** link to the county party's approved external donation processor; do not collect card details on this site.
- **Email updates:** link to a permission-based email provider's signup form, with its own privacy and unsubscribe handling.
- **Membership or private records:** use an established platform with access controls; never put private lists in this public site.
- **Event registration:** link to an existing registration provider or a simple hosted form.

Review providers, terms, accessibility, and applicable election/privacy requirements before use. Update the privacy policy and security headers when adding third-party services.
