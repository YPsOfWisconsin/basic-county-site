import { localCounty } from './server/local.mjs';
import { defineConfig } from 'astro/config';

import { loadEnv } from 'vite';
import { countyEvents } from './netlify/functions/events.mjs';

export default defineConfig({
  site: 'https://example.org',
  output: 'static',
  // Keep application scripts and styles external for the production CSP.
  vite: { build: { assetsInlineLimit: 0 } },
  integrations: [{
    name: 'local-county-functions',
    hooks: {
      'astro:server:setup': ({ server }) => {
        const env = loadEnv(server.config.mode, process.cwd(), [
          'PUBLIC_GOOGLE_', 'GOOGLE_CALENDAR_', 'COUNTY_ADMINS', 'PUBLIC_MULTI_COUNTY', 'PUBLIC_DEPLOY_PREVIEW',
        ]);
        server.middlewares.use('/.netlify/functions/county', localCounty(env));
        server.middlewares.use('/.netlify/functions/events', async (req, res) => {
          const response = await countyEvents('http://localhost' + req.url, env);
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(await response.text());
        });
      },
    },
  }],
});
