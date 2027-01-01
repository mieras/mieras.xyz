# Changelog

All notable changes to this project are documented here.

## [Unreleased]

### Added

- Homepage: work carousel above the footer, bento tiles with looping videos and a full-screen overlay per project: media carousel, why/how/result and facts (placeholder media and texts)
- Homepage: full-width "Start a project" pill below the work, straight to the calculator on `/services`; replaces the small pill in the contact block
- Menu: about, services and feed together in the right half; "about" replaces "info" and goes to `/#about` (was `/#information`)
- Umami: `position: menu` on menu clicks, and a `work` event (`project`) when a project is opened

### Changed

- Homepage: one statement with three short columns instead of the studio and about texts, with links to `/services` and photos.mieras.xyz (Umami: `nav` and `outbound` with `position: statement` or `what-you-get`)
- Homepage: KVK, BTW and IBAN pills next to each other again

### Fixed

- Links with a `#hash` to another page now land on that section instead of the top
- Netlify: text changes in `src/content/**/*.md` trigger a build again; only Markdown in the root is skipped

---

## 2026-12-29 (4)

### Fixed

- Sitemap: final URLs with trailing slash for `/services/`, `/terms/` and `/terms/nl/` (they redirected), and no more `lastmod` that was always today

---

## 2026-12-29 (3)

### Added

- `/services` calculator: Umami event `estimator-start` on the first interaction, once per page load

### Changed

- Homepage: the "not available for hire" marquee now points to `/services` ("need a website? let's build it, see services and prices")
- Umami: `position: marquee` on clicks on linked marquees
- `/services`: more specific page title for search results, "Website design & development in Rotterdam" (was "Websites")

### Fixed

- Linked marquees: the repeated copies are no longer keyboard stops

---

## 2026-12-29 (2)

### Added

- Homepage: "Start a project" pill in the contact block, with a rotating glow border in the marquee colours; links to `/services`, clicks are counted in Umami as `start-project`
- Umami: `copy` event (`field`: kvk, btw or iban) on the copy pills, and `position: contact` on the email, LinkedIn and terms clicks in the contact block

### Changed

- Homepage: KVK, VAT and IBAN stacked at the bottom of the contact block, with the terms link below
- `/services`: sticky section titles keep the section's top padding on desktop

---

## 2026-12-29

### Added

- PDFs of terms version 1.2 in `terms-archive/`

### Changed

- Terms version 1.2: maximum liability €10,000 (was €50,000), and new article 6.5 on disputing an invoice

---

## 2026-12-25

### Changed

- `/services` Statistics add-on: €15/mo (was €19), still €150 one-off

---

## 2026-12-24 (2)

### Added

- `/api/tickets/<site>` and `/api/tickets/<site>/status` (`netlify/functions/tickets.mts`): receives tickets from client Sanity Studios through a signed webhook, creates them in Notion and returns status and client-facing replies. Comes from `_standards` (`TICKETS.md`); off until the environment variables are set
- Tickets: the note "not linked to project and repo" is now a callout in Notion, and errors from Notion include the reason

---

## 2026-12-24

### Added

- `terms-archive/`: PDF archive of every published version of the terms, starting with 1.0 and 1.1

### Changed

- `/terms` and `/terms/nl`: version 1.1. New: stalled projects, hosting through an SLA, temporary content and AI use; 50% payment at the start and 50% before launch; approval after 14 days; sharper liability clause

---

## 2026-12-23

### Added

- `/terms` and `/terms/nl`: terms & conditions in English and Dutch with an EN/NL switch, rewritten in plain language, with a print button and print styles; linked under the KVK, BTW and IBAN numbers on the homepage, in the sitemap and `llms.txt`
- Umami event `spotify` (song, artist and page) on track links in the homepage marquee and on `/feed`

### Changed

- `/services` estimate card: max width of 48rem on wide screens, so labels and amounts stay readable as one line
- `/services` FAQ: clearer ownership (content, domain, code; reusable building blocks stay mine), leaving and stopping care, continuity; statistics no longer implied as included
- `/services` statistics: Umami is an add-on only ("Statistics", was "Extended statistics"); Umami plan details removed from the stack section and fine print; €19/mo (was €15)
- Dependencies: sass 1.109 → 2.3 (replaces Dependabot #81); the built CSS is the same apart from whitespace
- Dependencies: astro 7.5.3, @astrojs/netlify 8.3.0, @netlify/blobs, lenis, marked and prettier (replaces Dependabot #79 and #80)
- `npm audit fix`: 3 high and 12 moderate remain, all in build and dev tooling (`tar`, `svgo`, Netlify dev tools). No compatible fix yet: the suggested one downgrades Astro or the Netlify adapter

### Fixed

- `/services` "Most chosen" badge no longer overlaps the item list on mid-width screens
- Umami click tracking: dragging a marquee no longer counts as a click on the link under the cursor
- `/feed` shows up to 24 Spotify tracks again: the homepage and `/feed` shared one cache that ignored the requested amount

---

## 2026-12-21

### Added

- Umami click tracking site-wide (`src/lib/analytics.ts`): `nav` (internal link, with from/to/label), `outbound` and `email` events
- Form mail: `netlify/functions/form-mail.mts` (from `_standards` FORMS.md) emails each verified `/services` request to `FORM_NOTIFY_TO` via Mailgun (EU), with the requester as Reply-To; needs `MAILGUN_API_KEY`, `MAILGUN_DOMAIN`, `FORM_FROM` and `FORM_NOTIFY_TO` in Netlify
- Umami Cloud analytics on all pages: cookieless, only counted on `mieras.xyz` (not on deploy previews or localhost), respects Do Not Track; CSP allows `cloud.umami.is` (script) and `gateway.umami.is` (collect endpoint)
- Umami events on `/services`: `services-stack` (stack link clicks, per tool) and `services-faq` (which FAQ question gets opened)

### Removed

- `/services` sticky estimate, mobile total bar and bottom sheet (replaced by the estimate step), plus their chevron-up and close icons

### Changed

- `/services` events use `data-track` instead of `data-umami-event`: Umami's own link handler did a full page load and skipped the page transition
- Homepage link to `/services`: "See services and prices"
- `/services` estimator: the Personal care plan is only available with "A personal site" (`onlyFor` on the plan); for other starting points it is disabled and the package's suggested plan is picked
- `/services` estimator: the estimate is now step 5 "Your estimate", a check before "Your details", instead of a separate sticky block (desktop) or bottom sheet (mobile); `estimator-send` fires on "Next: Your details"
- `/services` privacy note on the request form: mentions the email copy of each submission; both are deleted within 90 days if no project starts
- `/services` hosting copy: sites run on my Netlify account, no Netlify plan prices; extra usage is passed on at cost after discussing it
- Dependencies: minor and patch updates (Dependabot #43), astro 7.5.1, security bumps for cross-spawn, toml and @netlify/zip-it-and-ship-it
- Dependencies: security bumps for vite 8.4.5 and semver 7.8.6 on staging instead of Dependabot PRs #67 and #68 to main

### Fixed

- `/services` request form: own chevron on the "When would you like to start?" select (the native arrow sat against the edge and differed per browser); fields get a max-width of 36rem
- Page transition "tick": the new page was visible for a few frames before the enter fade; it is now hidden in `astro:after-swap`, before the first paint

---

## 2026-12-12

### Added

- Pixel Icon Library (`@hackernoon/pixel-icon-library`, MIT) for the checks and FAQ chevron on `/services`, as CSS masks via `src/lib/pixel-icons.ts`
- `/services` request form: step 5 "Your details" sends the estimate plus contact details via Netlify Forms (`estimate`, registered in `public/__forms.html`); honeypot, privacy note, Umami event `estimator-submit` without personal data
- "Ready for AI search" feature on `/services` (llms.txt, robots rules for AI answers, no training)
- Text link to `/services` after the homepage studio intro
- `/services` wizard step 0 "What are you making?" (personal, studio, business, not sure) that presets package, add-ons and care plan; Umami event `estimator-type`
- `/services` wizard as a vertical progress stepper: one step open at a time, Next buttons, collapsed steps show the choice made; all steps stay open without JS
- `/services` sales page (stack, standard features, process, care plans, strip cards, FAQ) from the `services` content collection; prerendered, `noindex, nofollow` and not in the menu, sitemap or `llms.txt` yet
- Optional `robots` prop on `BaseLayout` / `SeoMeta`
- `/services` pricing wizard: build package, add-ons and care plan with live total, planning and a prefilled mail; Umami events ready (`estimator-*`, `services-cta`)
- `/services` fine print (Sanity free plan has a public dataset, USD prices, excl. VAT)

### Changed

- `/services` estimate block is inverted; its button opens the details step, email stays as fallback link
- `/services` desktop layout is 50/50 like the homepage: section title and intro on the left, sticky until the next section; the estimate sits sticky beside the wizard steps (container queries inside)
- `/services` hero reads "Let's build your new website" with a "Get a quote" button; section titles are real headings with a subtitle and a line on top, so both columns align
- `/services` estimate sits in the left column on desktop, sticky right below the section title and intro; on mobile it follows the last step
- `/services` "What are you making?" in 2 columns; package and care plan cards in 3 columns when they fit, otherwise 1; card dividers at 20% opacity
- `/services` hero title spans the full width (balanced, max 18ch); subtitle and intro start at the same height below it
- `/services` wizard starts with "A personal site" selected, so the estimate is real from the start
- `/services` is public: indexable, in the sitemap and in `llms.txt`

### Fixed

- `/services` cards wider than the screen on iOS Safari: all wizard grid tracks are `minmax(0, 1fr)`, cards stack on mobile, two columns from 40rem, three from 90rem
- `/services` on iOS: no sideways scroll (add-on prices and planning bar wrap, page clips overflow), custom checkboxes and radio with good contrast in dark mode, aligned with the add-on title; quantity field normalises input like "03"
- Netlify `ignore` rule always builds production: release merges were canceled as "no content change" because staging had the same tree

### Removed

- `/services` "No care plan" option: a care plan is part of every site

---

## 2026-10-21

### Added

- `/llms.txt` endpoint (llmstxt.org) with site summary and page index; linked from `<head>`
- `/feed` hover preview: Three.js box (book / music / film proportions) with Bayer dither post-process
- `.nvmrc` + `NODE_VERSION=22` and security headers in `netlify.toml`
- Page transitions: Astro `<ClientRouter />` with GSAP leave/enter (laag 3) and progress bar
- `/feed` page as a sticky specsheet list (Read / Listen / Watch) with Discogs, Spotify, Mixcloud, Goodreads, Trakt+TMDB; relative timestamps; fixed centered cover on hover; CDN durable cache + Netlify Blobs API cache
- Deploy workflow per `_standards/DEPLOY.md`: features via PR to `staging` (branch deploy on `staging--mierasxyz.netlify.app`), bundled releases to `main`. Branch protection on `staging`
- `netlify.toml` with an `ignore` rule: no build for commits that only touch docs
- `.github/dependabot.yml`: weekly grouped updates to `staging`
- AI readiness: `robots.txt` with Content Signals (`search=yes, ai-input=yes, ai-train=no`), AI crawler allow/disallow rules, and sitemap discovery
- Dynamic `/sitemap.xml` for SSR public routes
- Markdown content negotiation on `/` via `Accept: text/markdown` (clean Markdown from content collections)
- `Content-Signal` response header on HTML and Markdown responses
- Spotify marquee is now draggable/swipeable: click-drag or touch-swipe to scrub the marquee, InertiaPlugin throw on release, auto-scroll resumes afterwards

### Changed

- Feed row hover: full-row 10% tint instead of title underline
- About copy: AI for validating ideas, testing concepts, and getting to working prototypes
- Feed 3D preview: centered, smaller, fine ink-only Bayer dither (black on light / white on dark), top z-index
- Feed 3D preview: continuous rotation across hovers; 300ms dwell before show/swap
- Astro 6 → 7 and `@astrojs/netlify` 7 → 8; marked 17 → 18; patch/minor deps (gsap, lenis, sass, prettier)
- Remaining `npm audit` findings are transitive via `@astrojs/netlify` (dev tooling / `sharp`/`ipx`); no non-breaking fix without `--force`
- Header nav is `info` + `feed` (`info` → `/#information`); mail removed from header
- `CLAUDE.md` moved to `AGENTS.md` (`CLAUDE.md` now only imports it), workflow updated for `staging`
- Spotify marquee animation engine switched from custom GSAP ticker to `horizontalLoop` + `Draggable` + `InertiaPlugin`
- `horizontalLoop.ts` extended with `totalWidth` on the return type; Draggable integration moved to the component
- `tsconfig.json`: `forceConsistentCasingInFileNames` disabled to resolve GSAP internal type casing conflict

### Fixed

- `/feed` now includes the site footer (was missing)
- Intro `padding-right` only from 2-col breakpoint (`40rem`), not on mobile
- Marquee wrapper: tighter strip gap (`--space-2xs`) and `padding-block` on mobile
- Clients and services lists now animate in with GSAP stagger when scrolling into viewport (was missing `gsap.registerPlugin(ScrollTrigger)` call)
- Contact block moved to bottom on mobile via CSS `order: 10`
- Spotify API 429 rate limit errors: added 5-minute in-memory cache to `getRecentlyPlayed`
- Marquee refresh toggle hidden on touch devices via `@media (hover: none)`
- Spotify marquee track spacing (was nearly colliding) and vertical overlap between marquee rows in chaos mode
- Spotify marquee items overlapping at different speeds: switched to single-strip translateX loop (same engine as other marquees) with HMR cleanup
- Spotify marquee track gap tightened to `0.5em`

---

## 2026-03-19 (3)

### Added

- Scroll-direction control for all marquees: direction locks to last scroll direction and reverses when scrolling the other way
- Spotify marquee smoothly decelerates to a stop on hover instead of cutting instantly
- `--leading-body` design token for body text line-height
- `--font-sans` and `--font-mono` tokens in `_tokens.scss`
- KVK/BTW/IBAN labels hidden by default, revealed on hover with elastic spring animation

### Changed

- Marquee animation engine replaced: CSS `@keyframes` → `gsap.ticker` updating `style.transform` directly on one element per marquee
- Body text in main upgraded from `--step--1` to `--step-0`

---

## 2026-03-19 (2)

### Added

- "Now playing" label in Spotify marquee (pill, left-aligned, frosted glass)

### Fixed

- Load `.env` vars into `process.env` in dev via `loadEnv` in `astro.config.mjs`

---

## 2026-03-19

### Fixed

- Render date and year client-side in footer to prevent SSR hydration mismatch
- Renamed `PUBLIC_WEATHER_API_KEY` → `WEATHER_API_KEY` (server-side secret, not exposed to client)
- Use `process.env` instead of `import.meta.env` for server-side secrets
- Restored `gsap.registerPlugin(ScrollTrigger)` in marquee components after SSR refactor

### Changed

- Enabled SSR: migrated from static output to Netlify adapter + upgraded to Astro 6

---

## 2026-03-18

### Added

- Spotify recently played marquee (`SpotifyMarquee.astro` + `/api/spotify` endpoint)
- Weather icon next to temperature in footer

### Fixed

- Marquee jank and performance issues (deduplication of `registerPlugin`, fixed `will-change`)
- Spotify tracks now included in chaos mode shuffle

### Changed

- `ThemeToggle` moved to fixed bottom-right with blur circle style
- `ThemeToggle` component refactored for improved readability

---

## 2026-03-10

### Added

- Custom shuffle cursor with GSAP follow animation, circle style, and click-to-chaos interaction

### Changed

- Header refactored to 4-column CSS grid matching Figma layout
- Mobile chaos range and marquee styles adjusted for improved layout

---

## Earlier

- Marquee section with GSAP horizontal loop + ScrollTrigger
- Brutalist design system with Utopia fluid type & spacing
- Dark/light mode with `localStorage` persistence and OS preference fallback
- WeatherAPI integration for live temperature in footer (Rotterdam)
- SEO metadata and JSON-LD structured data
- Astro content collections for copy, marquee items, and SEO data
