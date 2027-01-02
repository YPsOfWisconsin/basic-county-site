# County map experiments

## Run locally

Use the Node version in the README and install from the lockfile with `npm ci`. Start the preview from this checkout.

```sh
PUBLIC_MULTI_COUNTY=true PUBLIC_DEPLOY_PREVIEW=true PUBLIC_COMPARE_MEMBERSHIP=true npm run dev -- --host 127.0.0.1 --port 4340
```

## One-minute walkthrough

1. Open [Statewide events](http://127.0.0.1:4340/?view=events). Select Racine and Milwaukee on the map or in the dropdown.
2. Expand a shared event. Both counties appear on a single listing. Try a date filter or download the sample ICS.
3. Copy the filtered address. Local addresses only work on the computer running the demo.
4. Switch back to County websites. The same map opens each county’s existing destination.

The statewide view combines nine fictional calendars. It does not read the Racine test feed or connect to other live calendars. The existing county pages keep their own settings. Static previews use dates from the build. Rebuild before presenting an older preview. Production builds omit the demo.

## Volunteer board

Open the [volunteer board](http://127.0.0.1:4340/?view=volunteer) or switch views with your counties still selected. Try [short web testing tasks](http://127.0.0.1:4340/?view=volunteer&counties=racine,milwaukee&skill=web-testing&minutes=30). Expand a task and choose **I can help** to prepare an introduction you can copy.

The tasks and coordinators are fictional. The demo never sends a message, stores a signup or reserves a task. Only the filters travel with a copied link. Both experiments are limited to multi-county deploy previews.
