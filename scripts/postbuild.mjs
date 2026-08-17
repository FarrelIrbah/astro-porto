/**
 * Post-build pass over dist/:
 *
 *  1. Find every inline <script> in the output and compute its CSP sha256 hash.
 *  2. Substitute those hashes into dist/_headers, so the shipped CSP has no
 *     'unsafe-inline' and no 'unsafe-eval' while the JSON-LD block still executes.
 *  3. Fail the build on anything the policy would silently break: an inline event
 *     handler, a javascript: URL, an external <script src>, or an inline <style>.
 *
 * Run as part of `npm run build`. Exit code 1 means do not deploy.
 */

import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/** @param {string} dir @returns {Promise<string[]>} */
async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const out = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(full)));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const INLINE_SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const INLINE_STYLE = /<style\b[^>]*>[\s\S]*?<\/style>/i;
// style-src has no 'unsafe-inline', which blocks style attributes as well as <style>
// elements. A syntax highlighter or component that emits them ships a broken page.
const STYLE_ATTR = /<[^>]+\sstyle\s*=\s*["']/i;
const EVENT_HANDLER = /<[^>]+\son[a-z]+\s*=/i;
const JS_URL = /(?:href|src|action)\s*=\s*["']\s*javascript:/i;

const hashes = new Set();
const problems = [];

const files = await htmlFiles(DIST);
if (files.length === 0) {
  console.error('postbuild: no HTML in dist/ — did the build run?');
  process.exit(1);
}

for (const file of files) {
  const html = await readFile(file, 'utf8');
  const where = relative(DIST, file);

  for (const [, attrs, body] of html.matchAll(INLINE_SCRIPT)) {
    const src = /\ssrc\s*=/i.test(attrs);
    if (src) {
      // Astro emits its own bundles as same-origin src; anything off-origin is a
      // third-party request and violates the zero-third-party rule outright.
      const url = /\ssrc\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1] ?? '';
      if (/^https?:|^\/\//i.test(url)) problems.push(`${where}: external script ${url}`);
      continue;
    }
    if (body.trim() === '') continue;
    hashes.add(`sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}`);
  }

  if (INLINE_STYLE.test(html)) problems.push(`${where}: inline <style> (style-src has no 'unsafe-inline')`);
  if (STYLE_ATTR.test(html)) problems.push(`${where}: inline style attribute (style-src has no 'unsafe-inline')`);
  if (EVENT_HANDLER.test(html)) problems.push(`${where}: inline event handler attribute`);
  if (JS_URL.test(html)) problems.push(`${where}: javascript: URL`);
}

if (problems.length > 0) {
  console.error('postbuild: CSP-incompatible output\n  ' + problems.join('\n  '));
  process.exit(1);
}

const headersPath = join(DIST, '_headers');
const headers = await readFile(headersPath, 'utf8');
if (!headers.includes('__SCRIPT_HASHES__')) {
  console.error('postbuild: _headers has no __SCRIPT_HASHES__ placeholder');
  process.exit(1);
}

const sorted = [...hashes].sort();
const injected = sorted.map((hash) => ` '${hash}'`).join('');
await writeFile(headersPath, headers.replace('__SCRIPT_HASHES__', injected), 'utf8');

console.log(
  `postbuild: ${files.length} pages, ${sorted.length} inline script hash(es) pinned in CSP`,
);
for (const hash of sorted) console.log(`  ${hash}`);
