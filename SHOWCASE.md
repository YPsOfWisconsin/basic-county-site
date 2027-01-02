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
