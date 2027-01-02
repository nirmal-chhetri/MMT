# Growth, Keyword, SEO/GEO & Rebrand Playbook

**Status:** Active Execution Reference  
**Scope:** Market benchmarks, keyword architecture, UX conversion standards, SEO/GEO distribution, and the rebrand/domain-cutover checklist for MMT.  
**Related:** [Zero-cost launch kit](launch-kit.md) · [Search visibility & launch checks](seo.md) · [Research grounding & monetization](research-traffic-monetization.md) · [Tool coverage](tool-coverage.md) · [Engineering guide](engineering.md)

---

## 1. Traffic Benchmarks & The 80/20 Reality

Online utility hubs attract durable, high-intent organic traffic because they solve immediate, repeatable browser tasks that general chat models cannot safely replace (e.g., merging sensitive PDFs locally or shrinking a passport photo to an exact KB ceiling).

### Market Landscape (Public Similarweb Benchmarks)

| Platform | Approx. Monthly Visits | Core Traffic Engine | Why They Win |
| --- | --- | --- | --- |
| **iLovePDF** | ~270M+ | PDF merge, compress, PDF→Word, JPG→PDF | Clean action grid, exact-intent pages, global + high India/US student and office demand |
| **Smallpdf** | ~42M+ | PDF compress, sign, convert, edit | High domain authority + multi-language localization |
| **Calculator.net** | ~37M+ | Mortgage, BMI, percentage, loan, age, scientific | Minimal zero-bloat speed, instant above-the-fold calculators |
| **RapidTables** | ~5.8M | Unit converters, color codes, math/engineering refs | Huge long-tail breadth, dead-simple reference pages |
| **Omni / PDF24 / TinyPNG / Photopea / WordCounter.net** | Millions–tens of millions | Deep vertical mastery | Best-in-class single-task UX and natural editorial backlinks |
| **IT-Tools / Squoosh / BentoPDF / Stirling PDF** | Strong developer & privacy traction | Client-side / self-hosted utilities | Word-of-mouth on Reddit (`r/selfhosted`, `r/privacy`), Hacker News, and GitHub |

### The 80/20 Rule of Tool Hubs

Programmatic utility-tool audits consistently show:
- The **top ~10% of pages** capture **~84%+ of organic traffic**.
- **~40%+ of pages** generate near-zero clicks if they are obscure or thin keyword swaps.
- Categories play different roles:
  - **Volume kings:** PDF tools, Image compression/conversion/resizing, Everyday/Finance/Health calculators, QR & barcode generators.
  - **Retention & backlink kings:** Developer tools (`json`, `regex`, `jwt`, `base64`, `diff`, `cron`), Text tools (`words`, `case`, `notepad`), Security tools (`password`, `hash`).

---

## 2. Keyword Architecture

Users rarely search "all-in-one microtools website." They search the exact immediate task across three layers:

1. **Head terms (highest volume, toughest competition):**
   - PDF: `compress pdf`, `merge pdf`, `pdf to word`, `jpg to pdf`, `split pdf`, `sign pdf`, `pdf to jpg`
   - Images: `compress image`, `resize image`, `image converter`, `png to jpg`, `webp to jpg`, `signature maker`
   - Calculators: `percentage calculator`, `mortgage calculator`, `loan / emi calculator`, `bmi calculator`, `age calculator`, `cgpa calculator`, `compound interest calculator`
   - Converters & utilities: `unit converter`, `word counter`, `qr code generator`, `barcode generator`, `password generator`, `json formatter`, `countdown timer`, `stopwatch`, `online notepad`
2. **Format-to-format & exact target-size modifiers (highest ROI for new sites):**
   - Target byte limits: `compress image to 20kb`, `50kb`, `100kb`, `200kb`; `compress pdf to 100kb`, `200kb`, `500kb`, `1mb` (passports, signatures, visas, exam portals, resumes).
   - Exact format pairs: `heic to jpg`, `webp to jpg`, `webp to png`, `png to webp`, `jpg to pdf`, `csv to json`.
3. **Trust & anti-paywall modifiers (rising rapidly — matches local architecture):**
   - `without uploading`, `offline`, `client side`, `private`, `local`, `free no signup`, `no watermark`, `no limit`, `no ads`.

### Deferred Feature Note: HEIC to JPG

Client-side HEIC decoding works natively only in Safari (and limited OS decoders). Supporting HEIC→JPG reliably on Chrome and Firefox requires shipping a large third-party WASM decoder (`libheif`-class), which exceeds MMT's `<= 40 KiB` JS cold-load budget and requires an ADR before bundling. Until an ADR approves a worker-isolated lazy WASM codec, HEIC-to-JPG remains documented as deferred.

### Shipped Wave 2–4 High-ROI Additions

The catalog now includes **1,182 tools**:
- **Wave 2** shipped a root MIT `LICENSE`, target-KB fitting on `pdf-compress` (`100 KB / 200 KB / 500 KB / 1 MB` presets), `passport-photo`, `image-blur`, `svg-to-png`, `wifi-qr`, `favicon-maker`, `exif-strip`, `sip-calc`, and `spin-wheel` — featured across Tier 0 and the homepage **Popular tools** section.
- **Wave 3** shipped 10 zero-dependency, offline interactive/device/creator/productivity magnets: `typing-test`, `keyboard-test`, `image-watermark`, `pomodoro-timer` (Tier 0), plus `dice-roller`, `metronome`, `circle-crop`, `screen-test`, `reaction-test`, and `image-split` (top of Tier 1).
- **Wave 4** shipped 10 more zero-dependency, offline creator/crypto/device/finance tools: `meme-maker`, `fancy-text`, `aes-encrypt`, `image-stitch` (Tier 0), plus `screenshot-mockup`, `palette-extract`, `gamepad-test`, `speaker-test`, `fd-rd-calc`, and `image-ascii` (top of Tier 1).

---

## 3. UX Conversion & Retention Standards

Community complaints against legacy PDF and image sites center on five patterns: bait-and-switch paywalls at download, aggressive watermarks, artificial hourly/MB caps, privacy fears over uploading sensitive IDs/tax forms, and dark-pattern ad clutter.

Every flagship tool should meet these standards:
- **Above-the-fold utility:** Interactive input/dropzone renders immediately at the top of `/tools/<id>/`.
- **Zero-hunting ingestion:** Whole-viewport drag-and-drop and global `Ctrl+V` / `Cmd+V` clipboard paste for image tools.
- **Target-KB solver:** One-click presets (`20 KB`, `50 KB`, `100 KB`, `200 KB`) plus custom KB cap for `compress`, iterating quality and downscaling locally.
- **Honest feedback & privacy proof:** Live before/after byte counts, percentage saved, deterministic progress + Cancel, and visible local-only processing notice.
- **Safe batch & stale-result handling:** Individual failures never discard valid outputs in a batch; any option change clears stale downloads immediately.
- **Fast repeat access:** `Ctrl K` / `/` instant catalog search, favorites, recent tools, and zero-network offline execution.

---

## 4. SEO, GEO & Distribution Playbook

### Technical & On-Page Foundations
- **Custom domain over `.pages.dev`:** Free hosting subdomains (`pages.dev`, `vercel.app`, `github.io`) dilute CTR, backlink trust, and domain reputation. Point a dedicated custom domain to Cloudflare Pages before major outreach.
- **Demand-aligned Tier 0 (`ranks 1..50`):** Keep the top 50 highest-demand tools in Tier 0 so homepage SSR, sitemap ordering, and search tiebreakers prioritize what users actually search for.
- **High-CTR titles (`<= 60` chars rendered):** Lead with the exact task plus the fear-eliminating differentiator (`Free`, `No Upload`, `Offline`, `No Watermark`, `Target KB`).
- **Navboost / task completion:** Fast client-side execution with zero popups and instant exact-target results reduces pogo-sticking back to search results.
- **Index health:** After launch, audit Search Console's *Crawled – currently not indexed* report and focus quality improvements on the demand-bearing tools rather than generating thin keyword duplicates.

### AI Search / GEO Readiness
- Publish `/llms.txt` at the site root summarizing privacy guarantees, categories, and Tier-0 flagship URLs.
- Keep explicit machine-readable statements on flagship pages (`client-side`, `zero uploads`, `offline`, `free`, `no watermark`).
- Maintain accurate `WebApplication`, `Organization`, and `BreadcrumbList` JSON-LD with Git-derived `<lastmod>` sitemap dates.

### Authority & Backlink Launch Checklist
1. Verify ownership and submit `/sitemap.xml` in Google Search Console and Bing Webmaster Tools (plus optional IndexNow via `scripts/notify-indexnow.mjs`).
2. Confirm repository licensing before publishing signed offline releases or a self-hostable Docker image for `r/selfhosted`.
3. Launch transparently with the *"Open DevTools Network tab — 0 bytes uploaded"* proof on:
   - Hacker News (`Show HN`)
   - Reddit (`r/InternetIsBeautiful`, `r/privacy`, `r/selfhosted`, `r/webdev`, `r/pdf`)
   - Directories & open-source lists (`AlternativeTo`, `awesome-selfhosted`, `awesome-privacy`, GitHub releases)
4. Publish short-form searchable tutorials / carousels showing concrete workflows (e.g., *"resize signature to 20 KB offline without uploading"*).

---

## 5. Brand & Naming Audit (Rebrand Checklist)

### Why "MMT" Should Be Renamed Before Public Growth Push
- **Brand collision:** In India and South Asia (a massive market for PDF, image, exam, and calculator utilities), **"MMT" is strongly associated with MakeMyTrip**. Globally, **"MMT" collides with Modern Monetary Theory** and medical *Manual Muscle Testing*.
- **Low intent clarity:** A 3-letter acronym does not communicate privacy, speed, or everyday utility to a cautious user handling sensitive documents.

### Naming & Domain Criteria
- Own #1 for the brand name on Day 1 (zero trademark/acronym collision).
- Pass the spoken/mobile test: 2–3 syllables, obvious spelling, 6–12 characters.
- Signal local/private utility or everyday workbench without boxing into one tool vertical.
- **TLD preference:** `.com` is strongest for broad consumer trust and direct type-in traffic. `.tools` or `.app` (HSTS-enforced HTTPS) are strong runners-up for crisp 1-word handles. Avoid `.pages.dev`, hyphens, and spammy suffixes.
- **Positioning directions:**
  - *Local / Privacy-first:* e.g., `LocalKit`, `OfflineBench`, `StayLocal`, `BrowserKit`, `ZeroUpload`
  - *Workbench / Everyday suite:* e.g., `ToolBench`, `BenchKit`, `DeskKit`, `PocketBench`, `UtilityDeck`
  - *Fast / Plain:* e.g., `PlainTools`, `PureTools`, `CleanTools`, `QuickBench`
  - *Short brandable coined word:* 4–5 letters paired with `.tools` / `.app` or `<name>tools.com`

*(Verify live registrar and trademark availability before selecting a name.)*

### Files to Update When Executing the Rebrand / Domain Cutover

Do **not** rename until the final brand name and domain are chosen. When ready, update these files in a single coordinated change:

- `scripts/lib/html-templates.mjs` (`<title>`, `og:site_name`, `WebSite`/`Organization` JSON-LD, header brand, dialog copy, `renderHomeStart`)
- `scripts/lib/site-pages.mjs` (brand references across `/about/`, `/privacy/`, `/contact/`, `/editorial-policy/`, `/terms/`, `/benchmarks/`)
- `scripts/build.mjs` (`buildLlmsTxt`, `404.html`, `DEFAULT_BASE_URL` / `MMT_PUBLIC_URL`, `ads.txt` host check if applicable)
- `scripts/verify-seo.mjs` (expected `/llms.txt` heading and `Organization` assertions)
- `scripts/lib/tool-guides.mjs` (any brand references in titles/descriptions)
- `index.html` (offline shell title, header, footer, regenerated `<!-- home:start -->...<!-- home:end -->`)
- `README.md` and `docs/seo.md` (name, public canonical URL, Search Console property, IndexNow verification)
- Production hosting environment: set `MMT_PUBLIC_URL` (or renamed equivalent) to the new verified HTTPS origin and configure redirects from `mmt-tools.pages.dev` if retaining the old host.
