/**
 * Per-route first-load byte budget, measured against the real build output.
 *
 * Counts what a cold visitor actually pulls to render the route: the HTML, every
 * stylesheet and script the document references (including modulepreloaded chunks),
 * and every preloaded font. Sizes are brotli, which is what Cloudflare serves.
 *
 * Exit code 1 on any breach. Run after `npm run build`.
 */

import { readFile, readdir, stat } from 'node:fs/promises';
import { brotliCompressSync, constants } from 'node:zlib';
import { join, relative } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

const BUDGET = {
  js: 30 * 1024,
  css: 15 * 1024,
  fonts: 90 * 1024,
  fontFiles: 4,
  total: 150 * 1024,
};

const brotli = (buffer) =>
  brotliCompressSync(buffer, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
  }).length;

const sizeCache = new Map();
async function compressed(assetPath) {
  if (sizeCache.has(assetPath)) return sizeCache.get(assetPath);
  const size = brotli(await readFile(assetPath));
  sizeCache.set(assetPath, size);
  return size;
}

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

/** Resolve a document-absolute URL to a file in dist/, or null if it is off-origin. */
function localPath(url) {
  if (!url || /^https?:|^\/\/|^data:/i.test(url)) return null;
  return join(DIST, url.split('?')[0].replace(/^\//, ''));
}

function refs(html, pattern) {
  return [...html.matchAll(pattern)].map((m) => m[1]).filter(Boolean);
}

/** Parse <link> tags into attribute maps — attribute order in the output is not fixed. */
function links(html) {
  return [...html.matchAll(/<link\b([^>]*)>/gi)].map(([, attrs]) => {
    const map = {};
    for (const [, key, value] of attrs.matchAll(/([a-z-]+)\s*=\s*["']([^"']*)["']/gi)) {
      map[key.toLowerCase()] = value;
    }
    return map;
  });
}

const rows = [];
let failed = false;

for (const file of await htmlFiles(DIST)) {
  const html = await readFile(file, 'utf8');
  const route = '/' + relative(DIST, file).replace(/\\/g, '/').replace(/(index)?\.html$/, '');

  const tags = links(html);
  const scripts = refs(html, /<script[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi);
  const preloadedModules = tags
    .filter((t) => (t.rel ?? '').toLowerCase() === 'modulepreload')
    .map((t) => t.href);
  const styles = tags
    .filter((t) => (t.rel ?? '').toLowerCase() === 'stylesheet')
    .map((t) => t.href);

  // Inline module scripts are still JavaScript the visitor parses and runs; they are
  // counted against the JS budget even though their bytes arrive inside the HTML.
  let inlineJs = 0;
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc\s*=/i.test(attrs)) continue;
    if (/application\/ld\+json/i.test(attrs)) continue; // metadata, not executed code
    if (body.trim() !== '') inlineJs += brotli(Buffer.from(body));
  }

  let externalJs = 0;
  for (const url of new Set([...scripts, ...preloadedModules])) {
    const path = localPath(url);
    if (path) externalJs += await compressed(path);
  }
  const js = externalJs + inlineJs;

  let css = 0;
  const cssUrls = new Set();
  for (const url of new Set(styles)) {
    const path = localPath(url);
    if (path) {
      css += await compressed(path);
      cssUrls.add(path);
    }
  }

  // Every face declared in the stylesheet counts, not only the preloaded one: they
  // all get fetched as soon as the text using them is laid out.
  const fontSet = new Set();
  for (const path of cssUrls) {
    const sheet = await readFile(path, 'utf8');
    for (const [, url] of sheet.matchAll(/url\(["']?([^"')]+\.woff2)["']?\)/gi)) {
      fontSet.add(url);
    }
  }
  for (const tag of tags) {
    if ((tag.as ?? '').toLowerCase() === 'font' && tag.href) fontSet.add(tag.href);
  }

  let fontBytes = 0;
  for (const url of fontSet) {
    const path = localPath(url);
    if (path) fontBytes += await compressed(path);
  }

  const htmlBytes = brotli(Buffer.from(html));
  // Inline JS already sits inside htmlBytes, so it is not added again here.
  const total = htmlBytes + externalJs + css + fontBytes;

  const breaches = [];
  if (js > BUDGET.js) breaches.push(`js ${js} > ${BUDGET.js}`);
  if (css > BUDGET.css) breaches.push(`css ${css} > ${BUDGET.css}`);
  if (fontBytes > BUDGET.fonts) breaches.push(`fonts ${fontBytes} > ${BUDGET.fonts}`);
  if (fontSet.size > BUDGET.fontFiles) breaches.push(`font files ${fontSet.size} > ${BUDGET.fontFiles}`);
  if (total > BUDGET.total) breaches.push(`total ${total} > ${BUDGET.total}`);
  if (breaches.length) failed = true;

  rows.push({ route, htmlBytes, js, css, fontBytes, total, breaches });
}

const kb = (n) => (n / 1024).toFixed(1).padStart(6);
console.log('route                          html      js     css   fonts   total   (kB, brotli)');
for (const row of rows.sort((a, b) => a.route.localeCompare(b.route))) {
  console.log(
    `${row.route.padEnd(28)}${kb(row.htmlBytes)}${kb(row.js)}${kb(row.css)}${kb(row.fontBytes)}${kb(row.total)}` +
      (row.breaches.length ? `   FAIL: ${row.breaches.join('; ')}` : ''),
  );
}

// Total deployed weight, as a sanity check on what is sitting in dist/.
let deployed = 0;
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else deployed += (await stat(full)).size;
  }
}
await walk(DIST);
console.log(`\ndist/ on disk: ${(deployed / 1024).toFixed(1)} kB uncompressed`);

if (failed) {
  console.error('\nbudget: FAILED');
  process.exit(1);
}
console.log('budget: all routes within section 3 limits');
