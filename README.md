# Big Oak Technologies — redesigned site

Static HTML, CSS and vanilla JavaScript. No build step, no framework, no
third-party requests. Upload the folder and it runs.

**One requirement:** serve it over HTTP(S), not by double-clicking the files.
The hero sculpture loads as an ES module, and browsers block modules on
`file://`. Any host works — Netlify, Cloudflare Pages, cPanel, nginx. To
preview locally: `python3 -m http.server` in this folder, then open
`http://localhost:8000`.

---

## What changed

**Copy is untouched.** Every headline, paragraph, label, button, form option,
meta description and structured-data block is carried over word for word. The
calculator's maths and benchmark rates are unchanged too. What changed is the
design, the structure, and the performance.

### The drag, and what caused it

Measured, not guessed:

| Cause | Before | After |
|---|---|---|
| Live cross-origin iframes | 9, all loading at once, each laid out at 16x its box | 0 on load; one at a time, only when in view |
| `process-image.jpg` | 2.79 MB, 3648x5472 | 167 KB + a 94 KB WebP |
| `logo-white.png` | 161 KB at 1477px, shown 30px tall | 36 KB at 440px |
| `logo-black.png` | 243 KB | 45 KB |
| `favicon.png` | 205 KB at 640x640 | 6 KB |
| Total image weight | 3.79 MB | 457 KB (**88% smaller**) |

The iframes were the main problem. Each preview was sized `400% x 400%` and
then scaled to `0.25`, so every one laid out at sixteen times its own box while
downloading a whole third-party website — its fonts, its scripts, everything —
and all nine fired on page load.

Now each preview starts as a cheap drawn facade that costs nothing. The real
iframe mounts only when the card is near the viewport, only one at a time, and
at a fixed 1280x800 desktop viewport scaled to fit — a constant cost instead of
one that grows with the card. On mobile, or when Data Saver is on, previews
wait for an explicit tap on **Load live preview**, which is always available.

### Also removed

- **Google Fonts.** Fonts are self-hosted woff2 in `assets/fonts/` (216 KB).
  No external stylesheet blocking the render, nothing to break if Google is
  slow or blocked in a visitor's network.
- **The Three.js CDN.** Bundled and minified into `assets/js/hero3d.bundle.js`
  (126 KB gzipped) and loaded only on the home page.

The site now makes **zero third-party requests**.

---

## The design

Deep petrol slate as the dominant surface, with Qatar's national maroon
(`#8A1538`) as the accent and a pale polished steel (`#8FA9A9`) as the second — a colour that means something in the market you actually serve.
Rokkitt, a squared slab serif that reads as carved timber and trade signage,
over Instrument Sans. JetBrains Mono appears only where digits genuinely need
to align: the calculator readout and the preview address bars.

The old site leaned on violet ring-glows over near-black in every hero, which
is close to the house style of most AI product pages. That was the first thing
to go. There is no glassmorphism, no particle field, no mesh gradient, no bento
grid, and no glowing orb anywhere in this build.

### The hero sculpture

A small shop on a layered circular podium, orbited by tiles carrying the
channels a local business sells through: AI content, social, messaging,
search, video, web and checkout. The two wide base discs turn continuously;
the top plate stays still, so the shop has something solid to stand on rather
than appearing to slide. The podium settles first, the shop rises out of it,
then the tiles arrive one at a time and ring the roofline. The whole piece
leans toward the cursor and sinks as you scroll past.

**On the tile glyphs.** These are generic category marks, not replicas of the
Instagram, Facebook or other platform logos. Those are registered trademarks
with their own brand rules, and modelling them here would be reproducing
someone else's IP. If you want the official artwork, download it from each
platform's brand centre and map it onto a tile face as a texture — the code
comment at the top of `assets/js/hero3d.js` shows exactly how.

Guards are built in: pixel ratio capped, shadows desktop-only, tower count
reduced on mobile, rendering paused entirely when the hero leaves the viewport,
a single static frame under `prefers-reduced-motion`, and a graceful fall-back
if WebGL is unavailable.

The readable source is `assets/js/hero3d.js`; the page loads the bundled
`hero3d.bundle.js`. Rebuild instructions are in the comment at the top of the
source file. The values worth touching are the ring count, the `OUTER` radius,
and the material colours. Tower count and placement are set by the `layout`
array; brightness by `toneMappingExposure` and the light intensities.

### Each page has its own structure

They share one system — tokens, floating nav, footer — but no two pages are
laid out the same way.

| Page | Structure |
|---|---|
| **Home** | Full-bleed sculpture behind left-aligned type; services as a ledger of ruled rows, not a card grid; a horizontal scroll-snap filmstrip for portfolio |
| **Portfolio** | A sticky project index beside plates that alternate left and right, so the page never settles into a grid |
| **Calculator** | A machined control panel beside a sticky instrument readout, with a live comparison gauge driven by your numbers |
| **Academy** | A prospectus: narrow rail beside an expandable syllabus |
| **Blog** | A shelf — coloured spines, wide rows, filter as a segmented control |
| **Post** | A reading room: 68ch measure, drop cap, full-panel pull quotes, reading-progress rule |

### Navigation

The nav collapses below 1080px to the logo, the **Schedule a Call** button, and
a hamburger — the call-to-action stays reachable at every width, including on
the floating nav. The hamburger is three bars of stepped width with a pale steel
middle rule that square up on hover.

Labels no longer carry the small rule mark that used to sit before them; the
eyebrow text now stands on its own. The same mark was removed from the four
capability labels along the base of the hero, since it was the same device.

### Motion

Deliberately restrained. The old build faded and slid every section up on
scroll; that is gone. Motion is now only ever the sculpture, one orchestrated
hero entrance, or a direct response to something the visitor did — opening a
syllabus entry, submitting the calculator, loading a preview. The `.reveal`
class still exists so nothing breaks, but it is inert.

---

## Files

```
index.html  portfolio.html  calculator.html  academy.html
blog/index.html  blog/posts-data.js  blog/posts/*.html
assets/css/style.css      one stylesheet, sectioned and commented
assets/js/main.js         nav, menu, forms, preview loader, accordion
assets/js/calculator.js   unchanged maths, plus the gauge
assets/js/hero3d.bundle.js  sculpture + Three.js (home page only)
assets/fonts/  assets/img/  robots.txt  sitemap.xml
```

## Publishing a blog post

Unchanged from before:

1. Duplicate `blog/posts/_template.html`, rename it, write the post.
2. Add one entry to the `POSTS` array in `blog/posts-data.js` (newest first).
3. It appears on `blog/index.html` automatically.

## Swapping in your own photography

Two image slots use crops of your existing studio photograph, so the zip is
self-contained: `assets/img/photo-presence.jpg` (Oak Presence, home) and
`assets/img/photo-academy.jpg` (Academy rail).

Replace either file with your own photo at the same aspect ratio and it will
pick up the house treatment automatically — every photo sits inside a `.duo`
wrapper that desaturates it slightly and lays a light maroon wash over the top, so any
image reads as part of the brand rather than as a stock plate. Adjust the
strength in the `DUOTONE` section of `style.css`; `.duo--quiet` is a lighter
variant if a particular photo needs it.

## Two things worth knowing

**Framing refusals.** Some sites send `X-Frame-Options: DENY` and cannot be
embedded by anyone. If a preview stays blank, that is the target site's policy,
not a bug here — the loader waits 12 seconds and then moves on so one stubborn
site never blocks the rest. Those cards still link out correctly.

**"AI" in the copy.** You asked for nothing that reads as an AI website, which
this build follows visually. The word itself still appears in several places —
"Oak Presence (AI)", "AI-Generated Video & Images", "AI Automation", "AI Prompt
Engineering" — because copy was frozen. Say the word if you want those revised.

## Checked before handoff

Calculator maths verified against the original (4,000 visits at QR 350 → QR
453,600/yr gap, using the unchanged 1.8% and 4.5% benchmarks); currency
relabelling without resubmit; WhatsApp handoff carrying the figures; mobile menu
open and Escape-to-close; floating nav appearing only past the hero; syllabus
accordion; blog category filter; at most one preview mounted on load; no broken
internal links across all pages; keyboard focus visible throughout; and
`prefers-reduced-motion` honoured.

---

## Home page motion reel (September 2026)

The home page now opens with the motion reel: the particle Big Oak tree, the
word-by-word statement, the sliding video panels, the video that opens to full
screen, the counters, the services ticker and the "Big Oak" finale. It is
coloured with the site's own palette and set in Fraunces over Inter. The site's
nav and footer are unchanged, and the Services, Why Big Oak, Process, Results,
Portfolio, Oak Presence and lead form sections still sit between the reel and
the finale, so every nav link still lands.

Files: `assets/css/reel.css` (reel layout), `assets/css/home.css` (site
colours for the reel), `assets/js/reel.js`, `assets/js/tree-points.js`,
`assets/js/vendor/` (Three.js, GSAP, ScrollTrigger, Lenis, all local),
`assets/video/reel/` (the five clips and their poster frames).

The long loader plays on the first visit of a session only. Press **D** on the
home page to auto-scroll it for screen recording; add `?demo` to the address to
start that automatically after the loader.

Logos are now vector: `assets/img/logo-white.svg`, `logo-black.svg` and
`tree-mark.svg`. The PNG, WebP and icon files were regenerated from the same
vector. `og-image.jpg` is a photo composite and was left as it was.

The nav "Schedule a Call" button is now the **Book a free call** pill
(`.btn-call` in `style.css`) on every page.

The old hero video files and `hero3d*.js` are no longer used by any page and
can be deleted.

---

## Revision (28 September 2026)

**Navigation.** Every page now has the same five links: Oak Presence, Oak
Academy, Portfolio, Blog and Free Website (the calculator). On phones the
floating and top navs read logo, **Book a free call**, then the hamburger.

**Hero sculpture.** The particles cycle tree → growth chart → social sphere.
The chart is a tilted set of rising bars on a grid floor with a trend line and
arrow climbing above them. The sphere holds six icons orbiting inside it (like,
comment, play, share, @, #). These are generic symbols, not platform logos; to
use official artwork, add it from each platform's brand kit and sample it the
same way the `glyphs` array in `assets/js/reel.js` does.

**Type.** Bricolage Grotesque for hero-size headlines only; Plus Jakarta Sans
for everything else; JetBrains Mono only for calculator figures. All three are
self-hosted in `assets/fonts/`, and the site no longer calls Google Fonts.

**Home page.** The statement section after the hero, the portfolio preview and
the Oak Presence section were removed. Oak Presence and Oak Academy now appear
as two link cards under Services. Oak Presence has its own page,
`presence.html` (also added to `sitemap.xml`).

**Layout.** Cards on every page sit in evenly spaced grids with their own
border and rounded corners. Section spacing is tighter on all screen sizes, and
several mobile layouts (service cards, content cards, values) are more compact.

**Cursor.** The dot-and-ring cursor is gone. The site now uses a small arrow
drawn by the operating system (no lag), which turns gold over clickable items.
It is defined at the end of `style.css`.

**Copy.** Regional references now read internationally. The one regional line
is on the "Built for any market" card: rooted in the Middle East, building for
businesses across Africa, Europe, the Americas and Asia.

**Portfolio screenshots.** `assets/img/portfolio/` now holds WebP screenshots
for all six projects (whatsapp-webstore = Oakhaven, ecommerce-webstore = Aura,
arabic-clothing = WeAre Wear, qatar-moving, cassiar-consulting, dogfood). To add or replace a
screenshot, save a 1440px-wide WebP under the same file name.

## Speed fixes (28 September 2026)

- **Videos** no longer autoplay on load. Each one downloads only when it is
  about to scroll into view, and pauses when it leaves the screen
  (`reel.js`, bottom of the file). Homepage first load dropped from about
  17 MB to about 1.7 MB.
- **Smooth scroll** glide shortened from 1.25s to 0.8s. Phones keep their
  native scrolling.
- **Particles**: phones and low-power devices draw half the points (about
  5,500) at a lower pixel ratio, with slightly larger dots.
- **Film grain** is now a static layer the size of the screen, not an
  animated one twice its size.
- **Process photo**: the page now serves the 94 KB WebP, and the JPEG
  fallback was re-saved at 900px (2.8 MB → 170 KB).
- **Loading screen** shortened from about 3.5s to about 1.5s on first visit.

---

## Growth Audit MVP (December 2026)

The site now has a working product behind it, not only a brochure. A visitor
can scan a live website, get a scored report with the leaks ranked by revenue
impact in QAR, and the enquiry is stored in a pipeline you can work.

### Run it

```bash
ADMIN_TOKEN=$(openssl rand -hex 16) bun run server.ts   # http://127.0.0.1:8787
```

The server refuses to start without a private `ADMIN_TOKEN` of at least 12
characters, so the dashboard can never be left on a known password. No install
step and no dependencies: the server uses Bun's built-in HTTP, SQLite and
crypto. The static pages still work on any plain host; the APIs and the
dashboard need the server.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8787` | HTTP port |
| `HOST` | `127.0.0.1` | Bind address; use `0.0.0.0` only inside a container |
| `ADMIN_TOKEN` | none, required | Password for `/dashboard.html`; 12 characters or more |
| `WA_NUMBER` | `97466496866` | WhatsApp number used for handoffs |
| `DATA_DIR` | `./data` | Where `oak.sqlite` lives |

### New files

```
server.ts               HTTP server, APIs, static hosting
audit.ts                20-check audit engine + revenue model
db.ts                   SQLite schema and queries (leads, audits, events)
audit.html              customer-facing audit page
report.html             printable shareable report (report.html?r=slug)
dashboard.html          internal pipeline (token gated)
assets/js/audit.js      scan form and results renderer
assets/js/report.js     report renderer
assets/js/dashboard.js  pipeline UI
assets/css/audit.css    audit + dashboard styles
assets/css/report.css   print stylesheet (A4)
```

### API

| Method | Path | Notes |
|---|---|---|
| POST | `/api/audit` | `{url, vertical, phone?, name?, business?, consent?, visits?, avgSale?}` → score, checks, revenue, `slug`, WhatsApp link. Rate-limited to 12/hour per IP. |
| GET | `/api/report/:slug` | The saved audit, for the shareable report link. |
| POST | `/api/lead` | `{name, phone, email?, service?, message?, page?, consent?}`. Repeat phone numbers update the existing lead. |
| POST | `/api/event` | Funnel events (`audit_run`, `whatsapp_click`, `audit_view`). |
| GET | `/api/admin/summary` | Token in `x-admin-token`. KPIs and weakest scans. |
| GET | `/api/admin/leads` | Token in `x-admin-token`. Full pipeline. |
| POST | `/api/admin/leads/:id` | `{stage}` — `new`, `contacted`, `audit_sent`, `proposal`, `won`, `lost`. |

### What the audit measures

Five groups, 20 checks, 100 points: conversion paths (25), speed (25), search
readiness (20), mobile (15), trust (15). Everything is measured from one HTTP
request — response time, HTML weight, script count, compression, viewport,
`srcset`, `wa.me`/`tel:` links, forms, H1, HTTPS, JSON-LD, `og:image`, title and
meta description length, canonical and language. It also fingerprints the
stack (WordPress, Shopify, Wix, Next.js…) and the pixels present (Meta, Google,
Snap, TikTok), which is what makes the first sales call specific.

The revenue estimate is deliberately conservative and shown with its
assumptions: baseline 1.8% conversion, 4.5% achievable, scaled by the distance
between the score and 100. It is a model to argue with, not a promise.

### Consent

Every stored enquiry carries `consent_at`, `consent_text` and a hashed IP.
Qatar's PDPPL (Law 13/2016) requires prior, explicit consent for direct
marketing and does not recognise implied consent, so marketing messages need
the opt-in on the audit form. A reply to an enquiry is a response, not marketing.

### Deploying

The server is a single Bun process with a SQLite file on disk. That means a
VPS or a container, not a static-only CDN. If you host the marketing pages
statically, keep the APIs on a subdomain and point the fetch calls there.

### Known limits

- The audit reads HTML and headers only. It does not run JavaScript, so
  client-rendered sites can look thinner than they are.
- Scores are comparative, not an official standard. A score is not a guarantee
  of revenue.
- No payment collection yet. Invoicing is manual; add QPay, Sadad or SkipCash
  when subscriptions start (Stripe does not operate in Qatar).
