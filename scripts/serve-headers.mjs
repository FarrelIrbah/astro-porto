/**
 * Serve dist/ with the real Cloudflare `_headers` rules applied.
 *
 * `astro preview` serves the files but not the headers, so the CSP is only ever
 * exercised after deploy — which is the worst time to find out it blocks something.
 * This makes the shipped policy testable locally:
 *
 *   node scripts/serve-headers.mjs        # then load http://localhost:4330
 *
 * Development tool only. Nothing here runs in CI or ships to the origin.
 */

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const PORT = Number(process.env.PORT ?? 4330);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

/** Parse the `_headers` file into [globPattern, headers] pairs, in file order. */
function parseHeaders(text) {
  const rules = [];
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === '' || line.startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      current = { pattern: line.trim(), headers: [] };
      rules.push(current);
    } else if (current) {
      const at = line.indexOf(':');
      if (at > 0) current.headers.push([line.slice(0, at).trim(), line.slice(at + 1).trim()]);
    }
  }
  return rules;
}

function matches(pattern, path) {
  const rx = new RegExp('^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
  return rx.test(path);
}

const rules = parseHeaders(await readFile(join(DIST, '_headers'), 'utf8'));

async function resolve(pathname) {
  // Mirrors Cloudflare Pages: /work → work.html, / → index.html.
  const candidates = [pathname, `${pathname}.html`, join(pathname, 'index.html')];
  if (pathname === '/') candidates.unshift('/index.html');
  for (const candidate of candidates) {
    const file = join(DIST, candidate);
    try {
      if ((await stat(file)).isFile()) return file;
    } catch {
      /* next candidate */
    }
  }
  return null;
}

createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  const file = await resolve(pathname);
  console.log(`${file ? 200 : 404} ${pathname}`);

  const headers = {};
  for (const rule of rules) {
    if (matches(rule.pattern, pathname)) for (const [k, v] of rule.headers) headers[k] = v;
  }

  if (!file) {
    const notFound = await readFile(join(DIST, '404.html')).catch(() => Buffer.from('not found'));
    res.writeHead(404, { ...headers, 'Content-Type': TYPES['.html'] });
    res.end(notFound);
    return;
  }

  res.writeHead(200, { ...headers, 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(await readFile(file));
}).listen(PORT, () => console.log(`dist/ with _headers on http://localhost:${PORT}`));
