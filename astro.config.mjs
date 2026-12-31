import { defineConfig } from 'astro/config';

import { loadEnv } from 'vite';
import { calendarResponse } from './netlify/functions/events.mjs';

export default defineConfig({
  site: 'https://example.org',
  output: 'static',
  // Production headers allow only same-origin external scripts and styles.
  vite: { build: { assetsInlineLimit: 0 } },
  integrations: [{
    name: 'local-calendar',
    hooks: {
      'astro:server:setup': ({ server }) => {
        const env = loadEnv(server.config.mode, process.cwd(), ['PUBLIC_GOOGLE_', 'GOOGLE_CALENDAR_']);
        server.middlewares.use('/.netlify/functions/events', async (_req, res) => {
          const response = await calendarResponse(env);
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(await response.text());
        });
      },
    },
  }],
});
