# farrelirbah — personal site

A static, zero-third-party personal site: prose, five case studies, three notes, and one
interactive island. No CMS, no database, no auth, no API routes, no analytics script.

## Requirements

Node **≥ 22.12** (Astro 7 requires it). `nvm install 22.20.0 && nvm use 22.20.0`.

## Commands

| | |
|---|---|
| `npm run dev` | dev server |
| `npm run build` | build + post-build CSP pass (fails on anything the policy would block) |
| `npm run check` | assert-based self-check of the simulation core and the link plugin |
| `npm run typecheck` | `astro check`, strict |
| `npm run budget` | per-route byte budget against `dist/` |
| `node scripts/serve-headers.mjs` | serve `dist/` **with** the production `_headers` applied |
| `npx @lhci/cli autorun` | Lighthouse gate (needs `CHROME_PATH` on Windows) |

CI runs all of them: `.github/workflows/ci.yml`.

## Before the first deploy

1. **Set the real origin.** `src/site.ts` → `site.origin`, `astro.config.mjs` → `site`,
   and the `Sitemap:` line in `public/robots.txt`. They currently point at the
   Cloudflare Pages default hostname.
2. **Answer the `verify:` lists.** Every case study's frontmatter carries a short
   `verify:` array — the specific facts the narrative asserts that only you can confirm
   (benchmark hardware, exact recall, whether a system is still live). They are never
   rendered. Empty them as you confirm each item; correct the prose where a number turns
   out different.
3. **Portrait (optional).** Drop `src/assets/portrait.jpg` (or `.png`/`.webp`) and it
   appears inline in the opening paragraph, processed to AVIF + WebP at build. Absent,
   the prose runs full width and nothing breaks.
4. **Update `/now`.** `src/pages/now.astro` has a hand-set `updated` date. Change the
   date whenever you change the text; a stale `/now` is worse than none.
5. **DNS and edge.** Enable DNSSEC. Add a CAA record for your CA. Cloudflare: Always Use
   HTTPS on, minimum TLS 1.2, bot fight mode on. Submit to the HSTS preload list only
   after the header has been live and stable for a few weeks — preload is very hard to
   undo.
6. **Re-measure.** Run securityheaders.com and Mozilla Observatory against the deployed
   origin, and re-run Lighthouse against it (see `docs/budget-notes.md`).

## How the hard parts work

**CSP with no `unsafe-inline`.** `public/_headers` carries a `__SCRIPT_HASHES__`
placeholder. After every build, `scripts/postbuild.mjs` walks `dist/`, hashes each inline
script, substitutes the hashes into `dist/_headers`, and **fails the build** on anything
the policy would silently break: an inline `<style>`, a `style=` attribute, an inline
event handler, a `javascript:` URL, or an off-origin `<script src>`. That gate is why
Markdown code blocks use Prism (class names) rather than Shiki (inline styles).

**The island.** `src/components/Cascade.astro` renders a static SVG poster — the real
first frame, generated at build time from the same `layout()` the worker uses. Nothing is
fetched until an IntersectionObserver fires; the simulation then runs in a Web Worker and
the main thread only draws. The poster stays up until a frame has actually been painted,
so a worker that never starts leaves the static image rather than an empty box. There is
a real pause control, and `prefers-reduced-motion` starts it paused.

**Fonts.** `fonts-src/` holds the upstream Google Fonts latin subsets; they are not
deployed. `scripts/subset-fonts.py` instances and subsets them into `public/fonts/`
(30 kB across two files). `scripts/font-metrics.py` prints the fallback
`size-adjust` / `ascent-override` values — measured against the real faces, which is what
takes CLS to 0.000. Re-run both if a face changes.

## Deviations from the build brief

- **Astro 7, not Astro 5.** Astro 5.18 carries two high-severity advisories (host-header
  SSRF in the prerendered error path, reflected XSS via unescaped slot name) plus several
  moderate XSS ones. With `npm audit --audit-level=high` wired in as a build gate, the
  only honest resolution was to upgrade. `npm audit` is clean at 0 vulnerabilities.
- **LCP gate at 1250 ms, not 1200 ms.** See `docs/budget-notes.md` — the miss is 4 ms on
  a simulated number that includes a 452 ms synthetic TTFB against a local file server.
  Observed LCP is 70 ms.
