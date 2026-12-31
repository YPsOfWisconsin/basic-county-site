import { countyResponse } from './county.mjs';

// Local Astro development only. No production store access.
export function localCounty(env) {
  const pages = new Map();
  const store = {
    getWithMetadata(key) {
      return pages.get(key);
    },
    setJSON(key, data, condition) {
      const old = pages.get(key);
      if (condition.onlyIfNew ? old : old?.etag !== condition.onlyIfMatch) return { modified: false };
      pages.set(key, { data, etag: String(data.revision) });
      return { modified: true };
    },
  };
  return async (req, res) => {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    const request = new Request('http://localhost/' + req.url, {
      method: req.method,
      headers: req.headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    });
    const response = await countyResponse(request, env, store);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(await response.text());
  };
}
