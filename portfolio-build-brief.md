# Build Brief — Personal Site

> Paste this whole file into Claude Code as the opening prompt. Written in English on
> purpose: a coding agent follows a technical brief more precisely when the register is
> consistent. Fill in the `[BRACKETS]` before you send it.

---

## 0. Role and standard

You are the design lead and engineer for this site. There is exactly one client and one
page that matters. The client has already rejected two rounds of templated portfolio
layouts. Your job is a visual identity that could not be mistaken for anyone else's,
delivered as a site that is genuinely fast and genuinely hardened — not one that merely
scores well on a synthetic audit.

Before writing any code, produce a design plan (Section 6) and critique it against the
anti-pattern list (Section 7). Only start building after that critique.

---

## 1. Subject

**Who:** Farrel Amirta Irbah — B.S. Computer Science, Universitas Diponegoro, Semarang
(Aug 2022 – present, GPA 3.54). Ships production software. Moving toward quantitative
finance.

**Contact:** farrelamirtairbah27@gmail.com · linkedin.com/in/farrelamirtairbah ·
github.com/FarrelIrbah

**Audience, in priority order:**
1. Engineering hiring managers scanning for 40 seconds
2. Quant / fintech recruiters who want systems thinking, not CRUD apps
3. Freelance and collaboration inbound

**The page's single job:** convince a skeptical technical reader, in under a minute, that
this person builds real systems and reasons about them carefully.

### Core material — pick three for the home page, write case studies for all

**PPE Detection System — construction safety** (Dec 2025)
Python, YOLOv11, OpenCV, Roboflow. Helmet and vest detection, mAP50 91.4%, precision
90.7%, custom model on 8,000+ annotated images with augmentation, real-time webcam
inference. *The computer-vision proof.*

**Value Investing Analysis Model** (Dec 2025)
Excel + Python (openpyxl). 700+ automated formulas: Piotroski F-Score, Altman Z-Score,
DCF valuation, Graham criteria. Peer comparison, sector-specific metrics for banking,
tech/SaaS, and REITs, automated scoring with sensitivity analysis. *The finance-domain
proof, and the strongest signal for the quant audience.*

**URIA v2.0 — AI customer service automation** (Oct–Nov 2025)
n8n, OpenAI API, Qdrant (RAG), Twilio, Cohere, Redis. 13 workflows, RAG knowledge
retrieval, sentiment analysis with automatic escalation to human agents, proactive
reminders, WhatsApp and voice channels. *The systems-integration proof.*

**SiPP — procurement management** (Jan–Feb 2025)
Laravel, PHP, MySQL. Live at sipp.ugmandiri.co.id. Inventory, stock transactions,
automated reporting, role-based permissions, Yajra Datatables. *Shipped, in production,
used by a real company.*

**Rumeet — corporate room booking** (Jan–Feb 2025)
Laravel, PHP, MySQL. Three-tier RBAC, real-time availability, conflict prevention for 50+
employees, analytics dashboard.

### Optional additions — include only if you want them public

- Thesis: production HRMS for PT Sinergi Asta Nusantara, built through the full ICONIX
  Process — 32 sequence diagrams, 32 robustness diagrams, ECB-modularized class model.
  This is the "I can operate inside a formal methodology" proof and it is stronger than
  anything on the resume for a systems-engineering audience.
- MarketMind — mechanistic investor simulation engine. Granovetter threshold model,
  prospect theory, OCEAN traits over a Watts–Strogatz small-world network, 1,000 agents
  in ~1.2ms. Digdaya × PIDI 2026 hackathon finalist, top 80. This is the best possible
  home-page signature element (see Section 6).
- XAU/USD MCP server for MetaTrader 5 — 17 tools, calibration logging, Monte Carlo
  journaling, drawdown kill switch.

### Track record

- Full Stack Developer Intern, PT Usaha Gedung Mandiri, Jakarta (Jan–Feb 2025). Two
  production Laravel apps shipped in a one-month timeline.
- Laboratory Teaching Assistant, Data Structures, UNDIP (Aug–Dec 2024). Weekly labs for
  20+ students: ADTs, tables, matrices, stacks, queues, lists, trees.
- Research & Development Staff, HMIF UNDIP (Mar 2023 – Feb 2025). Redesigned the KPI
  assessment system covering 79 members; authored organizational SOPs.
- Certifications: Alibaba Cloud (2024), Oracle Database Programming with SQL (2024),
  Oracle Database Design (2024).

**Languages and tools to surface:** Python, Java, PHP, JavaScript, TypeScript, SQL,
HTML/CSS · React, Next.js, Node, Laravel, Docker, Tailwind, n8n, Git.

[EDIT ANY OF THE ABOVE. Add: photo path, anything from 2026 that isn't listed, and cut
whatever you don't want indexed.]

---

## 2. Tech stack

The requirement is lightweight and hardened. That constraint picks the stack, not habit.

### Primary — use this

| Layer | Choice | Why |
|---|---|---|
| Framework | **Astro 5**, `output: 'static'` | Ships zero JavaScript by default. A React SPA framework sends a runtime to every visitor whether or not the page is interactive; this site is a document with one interactive moment. |
| Language | **TypeScript**, `strict: true`, `noUncheckedIndexedAccess` | |
| Content | **Astro Content Layer API** + MDX, zod schemas per collection | Build fails on a malformed frontmatter field rather than shipping a broken page. |
| Styling | **Tailwind v4** via `@tailwindcss/vite` | v4's CSS-first config means the design tokens live in a real `@theme` block as CSS custom properties. One tokens file, no `tailwind.config.js` sprawl, no hardcoded hex in components. |
| Interactivity | **Vanilla TS islands.** If component state genuinely demands a framework, `@astrojs/preact` (~4kB), never React (~45kB). | |
| Icons | Inline SVG sprite, hand-picked, committed to the repo | No icon package, no runtime fetch. |
| Fonts | Self-hosted `.woff2`, subset to the glyphs actually used | See Section 3. |
| Images | `astro:assets` → AVIF with WebP fallback, explicit dimensions | |
| Analytics | **Cloudflare Web Analytics** or self-hosted Umami — cookieless, no consent banner needed | Google Analytics adds ~45kB and a consent obligation. |
| Hosting | **Cloudflare Pages** | Free custom headers via `_headers`, free WAF, DNSSEC, and no server to compromise. Vercel is an acceptable alternative with `vercel.json` headers. |
| CI | GitHub Actions: typecheck → build → Lighthouse CI budget gate → deploy | Pin every action to a full commit SHA, not a tag. |

Astro over Next.js is a deliberate trade. Next.js is the more transferable skill and the
better answer for an app; this is a content site with one island, and Next's floor is
roughly 90kB of JS before a single line of your own code. If you would rather stay in
Next.js for portfolio-of-skills reasons, that is defensible — use App Router with
`output: 'export'`, mark every component a Server Component unless it provably needs
state, and hold the same budget in Section 3. Say which you chose and why in your plan.

### Explicitly excluded

No CMS. No database. No auth. No API routes. No serverless functions unless Section 5
forces one. No animation library. No component library. No CDN `<script>` tags. Every
dependency added must be justified in one sentence against the budget.

---

## 3. Performance budget — enforced, not aspirational

Wire these into Lighthouse CI and fail the build when they break.

**Bytes, compressed, home page first load:**
- JavaScript: **≤ 30kB** total. Routes with no island: **0kB**.
- CSS: ≤ 15kB
- Fonts: ≤ 90kB across **at most 4 files** (2 families max)
- Total transfer: **≤ 150kB**

**Field metrics, Slow 4G / 4× CPU throttle:**
- LCP < 1.2s · CLS < 0.05 · INP < 200ms · TBT < 150ms

**Hard rules:**
- **Zero third-party requests on first paint.** No Google Fonts, no favicon API, no
  embeds, no CDN. Everything is served from your origin. This is a performance rule and a
  privacy rule at the same time — every third-party request leaks a visitor's IP.
- Subset fonts with `glyphhanger` or `subfont` to the Latin glyphs actually used.
  `font-display: swap`, `preload` the one face used above the fold, and set
  `size-adjust` / `ascent-override` on the fallback so the swap causes no reflow.
- Every image and video has explicit `width` and `height`. No exceptions.
- Below-the-fold images `loading="lazy"`, above-the-fold `fetchpriority="high"`.
- The interactive island loads on `client:visible`, never `client:load`.
- Immutable cache headers on hashed assets; short TTL on HTML.

---

## 4. Security

A static site's attack surface is small but not zero. Close all of it.

### Response headers — `public/_headers` on Cloudflare Pages

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  X-Frame-Options: DENY
```

No `'unsafe-inline'` and no `'unsafe-eval'` in the CSP — not in `script-src`, not in
`style-src`. If a build step emits inline CSS or JS, hash it and add the hash, or move it
to a file. Astro can be configured to emit external stylesheets rather than inline ones;
do that. Verify the final policy against securityheaders.com and Mozilla Observatory and
report both grades. Target A+ on the first and 100 on the second.

### Application-level

- Every external link: `rel="noopener noreferrer"`. Enforce it with a remark plugin so a
  future MDX file can't forget.
- **No contact form.** A `mailto:` link has no injection surface, no spam handler, no
  serverless secret. If a form is genuinely wanted later, it goes behind Cloudflare
  Turnstile with server-side validation and rate limiting, and the mail credential never
  touches the client bundle.
- MDX renders your own content only. Do not enable `allowDangerousHtml`. If you ever
  render anything you didn't write, sanitize with `rehype-sanitize`.
- Any island that takes user input (the simulation's parameters, a filter field) clamps
  and validates every value at the boundary. No `eval`, no `new Function`, no
  `innerHTML` — build DOM nodes or use `textContent`.
- Nothing secret ships to the client. In Astro, anything prefixed `PUBLIC_` is public by
  definition; audit for it before every deploy. `.env` in `.gitignore` from commit one.

### Supply chain

- Commit the lockfile. `npm ci` in CI, never `npm install`.
- Renovate or Dependabot on a weekly schedule; `npm audit --audit-level=high` as a build
  gate.
- Pin GitHub Actions to full commit SHAs. Tags are mutable.
- Before adding any dependency, check its transitive count. A package that pulls 40
  sub-dependencies to save you 20 lines is a bad trade on a site this size.

### Domain and infrastructure

- Enable DNSSEC. Add a CAA record restricting issuance to your CA.
- Submit the domain to the HSTS preload list only after the header has been stable for a
  few weeks — preload is very hard to reverse.
- Cloudflare: Always Use HTTPS on, minimum TLS 1.2, bot fight mode on.

### Privacy — a decision to make deliberately

The resume carries a phone number. **Do not put it on the public site.** A phone number
in indexed HTML is scraped within days and becomes permanent spam. Email only, and
consider a dedicated alias that forwards to the main inbox so it can be burned if it
leaks. Same reasoning for the resume PDF: if you link one, host a version with the phone
number removed.

---

## 5. Information architecture

The reference pattern this replaces (a five-tab client-side switcher on one page) fails
because tabbed content is invisible at first paint — to a fast-scanning recruiter and to
a crawler. Do not reproduce it.

**Home (`/`)** — one continuous scroll, everything in the initial HTML:

1. **Prose opening.** Not a hero card. Not a name + role + two buttons. Three to five
   sentences of first-person prose a person would actually say out loud, with the photo
   set inline inside the text rather than above it. Establish: what he builds, what he is
   moving toward, where he is.
2. **Selected work** — three projects maximum, each linking to its own route, with a
   one-line thesis and two hard numbers. Not cards in a grid. Choose a presentation that
   reads as a list of arguments.
3. **Track record** — education, internship, TA role, HMIF, certifications. Dense,
   scannable, date-anchored. Compress hard; this is the section people skim.
4. **Notes** — writing, or "things I changed my mind about." Three entries maximum.
5. **Contact** — plain, no form. Email and socials.

**`/work/[slug]`** — a real case study per project. This is the single biggest advantage
over the reference site, which has none. Structure each one: the constraint, the
approach, the thing that broke, what the numbers ended up being. Include one real
artifact — a diagram, a benchmark table, a code excerpt, a confusion matrix.

**`/now`** — current focus, updated by hand, dated. Good convention, costs nothing.

**`/notes/[slug]`** — only if there are at least three real posts. Otherwise link out and
skip the route.

---

## 6. Voice and design plan

### Voice

- Lowercase section labels. Sentence case everywhere else.
- Declarative. No "passionate about." No "leveraging cutting-edge." No adjective doing
  work a number could do.
- Every claim carries a number or an artifact. "mAP50 91.4% on 8,000 annotated images"
  beats "experienced in computer vision." "700+ automated formulas implementing Piotroski
  F-Score and Altman Z-Score" beats "strong financial modeling skills."
- One thing that is honestly uncertain or unfinished. Confidence is cheap; calibration is
  not.
- Do **not** write an aphorism list. The reference site has thirteen and the register
  lands as hustle-Twitter. If a beliefs-style section is wanted, make it "things I've
  changed my mind about" — three entries, each with the before and the after.

### Design plan — produce this before any code

**Color** — 4 to 6 named hex values with rationale. One accent, used with restraint.

**Type** — three roles: a display face with real personality used sparingly; a body face
that holds a long measure comfortably; a utility face for data, dates, and metrics. Set
an explicit scale with intentional weights and tracking. Check the subset weight against
the Section 3 font budget *before* committing to a pairing — a four-weight variable
display face will blow it.

**Layout** — one-sentence concept, then two alternatives as ASCII wireframes before
committing.

**Signature** — the one element the page is remembered by, drawn from this subject's own
world: simulation, market microstructure, formal modeling, systems that run. Directions
worth exploring, none mandatory:

- **A running artifact.** If MarketMind goes public, a muted ambient agent simulation is
  the strongest option available — nobody else's portfolio has one. Constraints: pure TS,
  Canvas 2D, physics in a **Web Worker** so the main thread stays free, `client:visible`,
  a real pause control, and a static first-frame image so it costs nothing until scrolled
  to. Budget it against the 30kB JS ceiling; if it doesn't fit, ship a recorded trace as
  an AVIF sequence or a poster-framed muted video instead.
- **Tufte-style margin notes** — technical asides in the margin beside the prose rather
  than hidden behind links or tooltips. Zero JS.
- **A single density device** — a compact timeline or metrics rail carrying real data,
  consistent across every page. Zero JS.

Spend boldness in exactly one place. Everything around the signature stays quiet.

---

## 7. Anti-patterns — check the plan against this list and revise anything that hits

**Do not reproduce from the reference site:**
- Its copy, its personal narrative, its aphorism list, in any paraphrased form
- Inline favicon images fetched from a third-party favicon API next to every link
  (also a straight violation of Section 3's zero-third-party rule)
- Client-side tabs as primary navigation
- The section name "validation"

**Do not ship the current AI-design defaults:**
- Cream background near `#F4F1EA` + high-contrast serif display + terracotta accent near
  `#D97757`
- Near-black background with one acid-green or vermilion accent
- Broadsheet layout, hairline rules, zero border-radius, dense newspaper columns

All three are legitimate for some briefs. They are not choices here; they are what gets
produced by default, and a reader who has seen four of these this month will register it.

**Do not ship generic portfolio furniture:**
- `01 / 02 / 03` numbered markers on content that isn't a sequence
- A skills section as logo tiles or percentage bars
- Gradient-on-dark hero with a big number and a small label
- Scroll-triggered fade-ins on every section
- A contact form that emails into a void

---

## 8. Quality floor — meet this without announcing it

- Responsive to 360px. Check the prose measure at every breakpoint.
- Visible keyboard focus on every interactive element. Logical tab order. Skip link.
- Semantic landmarks, one `h1` per page, heading levels never skipped.
- Contrast ≥ 4.5:1 for body text, ≥ 3:1 for large text and UI boundaries.
- `prefers-reduced-motion` respected. If the signature animates, it has a real pause
  control, not just a media query.
- Lighthouse: 100 accessibility, 100 SEO, 100 best practices, ≥ 95 performance on mobile
  throttling. Plus the Section 3 budget and the Section 4 header grades.
- Full metadata: canonical, OG, Twitter card, `robots: index, follow`, per-route
  descriptions, JSON-LD `Person` schema. Sitemap and `robots.txt` at build.
- Works with JavaScript disabled, except the one island — which degrades to its static
  poster frame rather than an empty box.
- Watch CSS specificity collisions between section-level and element-level selectors.
  Section padding and margin rules cancelling each other is the usual failure.

---

## 9. Order of work

1. **Design plan** (Section 6) + self-critique against Section 7. Show me both. **Stop.**
2. Scaffold: Astro, TypeScript strict, Tailwind v4 `@theme` tokens, `_headers`, CI with
   the Lighthouse budget wired in and failing on purpose so I can see the gate works.
3. Tokens and type scale. Screenshot at desktop and 360px. Report the subset font weight
   against the budget.
4. Home page, real content from Section 1, no placeholder lorem.
5. One case study route, fully written, as the template for the rest.
6. `/now`, metadata, JSON-LD, sitemap.
7. **Verification pass.** Report actual numbers, not claims: bundle sizes per route,
   Lighthouse mobile scores, securityheaders.com grade, Mozilla Observatory score,
   `npm audit` output. Anything that misses, fix before calling it done.
8. Final critique: screenshot, then remove one element. Tell me which and why.

Do not skip step 1. Do not start coding until I have approved the plan.
