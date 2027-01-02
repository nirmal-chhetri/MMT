# \$0 Launch & Distribution Kit

Spend **\$0** until organic traffic and real user demand prove the site earns a custom domain back. Everything in this kit runs free on GitHub Pages/Actions, Cloudflare Pages, Search Console, Bing Webmaster Tools, and organic communities.

---

## 1. Verified Live Baseline (`https://mmt-tools.pages.dev/`)

Confirmed directly against production after Wave 4 (`b655510`):

- **Catalog:** `1,182` browser tools across `9` categories (`1,198` indexed URLs in `/sitemap.xml` and `/sitemap-index.xml`).
- **Search & AI crawlers (`/robots.txt`):** **30 / 30** search and AI crawlers allowed (`Allow: /`), verified via Why Won't AI `check_robots`.
- **Crawler HTML visibility (`compare_crawler_view`):**
  - `/` returns **HTTP 200** with **1,036 words (100% of rendered text)**, 91 internal links, and `WebSite` + `Organization` JSON-LD for Googlebot, Bingbot, OAI-SearchBot, GPTBot, ClaudeBot, PerplexityBot, and CCBot.
  - `/tools/pdf-compress/` returns **HTTP 200** with **379 words (87% of rendered text)**, 23 internal links, and `WebApplication` + `BreadcrumbList` JSON-LD (only 39 interactive control-label words render via JS).
- **Discovery files:** `/llms.txt` (`HTTP 200`), `/ads.txt` (`HTTP 200`), `/og-card.png` (`HTTP 200`), and `/missing-mmt-tool/` (`HTTP 404`).
- **Google ownership tag:** `google-site-verification` meta tag is already live on `/`.
- **Privacy guarantee:** Strict `Content-Security-Policy` with `connect-src 'none'` (default), zero runtime trackers, MIT license, and unprivileged Docker self-hosting (`Dockerfile` + `docker/nginx.conf`).

> For a full multi-category AI visibility score, run the free no-account scan at `https://whywontai.com/?url=mmt-tools.pages.dev` or sign in to the Why Won't AI plugin and run `scan_site`.

---

## 2. Five-Minute \$0 Analytics & Indexing Checklist

1. **Cloudflare Pages traffic analytics (\$0, zero client JS):**
   - Open **Cloudflare Dashboard → Workers & Pages → `mmt` → Analytics** to view edge-level requests, top paths, and referrers without adding any browser beacon or breaking `connect-src 'none'`.
2. **Google Search Console (\$0):**
   - Verify the URL-prefix property `https://mmt-tools.pages.dev/` (HTML tag is already live on `/`).
   - Submit `sitemap.xml` and `sitemap-index.xml` once under **Sitemaps**.
3. **Bing Webmaster Tools + IndexNow (\$0):**
   - Import the verified property from Google Search Console in one click inside Bing Webmaster Tools.
   - Generate a free 32-character hex key (`openssl rand -hex 16` or Node `crypto.randomBytes(16).toString('hex')`).
   - Add `MMT_INDEXNOW_KEY` in **Cloudflare Pages → Settings → Environment variables (Production)** and redeploy once so `https://mmt-tools.pages.dev/<key>.txt` returns HTTP 200.
   - Add the same `MMT_INDEXNOW_KEY` in **GitHub → Settings → Secrets and variables → Actions → Variables**.
   - Run **GitHub Actions → IndexNow Submit** once with `dry_run: true`, then again with `dry_run: false` (the workflow verifies the live `<key>.txt` file before submitting all `1,198` URLs).

---

## 3. Ready-to-Post Community Copy

Always disclose that you built the project, keep claims factual, and avoid spammy cross-posting on the same day.

### Hacker News (`Show HN`)

- **Title:** `Show HN: 1,182 free offline browser tools (zero-network CSP, PDF/image/crypto)`
- **First comment:**
  > I built MMT Tools (https://mmt-tools.pages.dev/, MIT-licensed: https://github.com/nirmal-chhetri/MMT) because most everyday browser utilities either upload sensitive files, slap watermarks on downloads, or bloat pages with megabytes of trackers.
  >
  > Architecture constraints enforced in CI:
  > - Every route ships a strict CSP (`default-src 'none'`, default `connect-src 'none'`, `frame-ancestors 'none'`). Open DevTools → Network while merging a PDF or compressing a passport photo: 0 bytes leave the browser.
  > - Cold-load route budgets: `<= 40 KiB` JS and `<= 100 KiB` total HTML/CSS/JS per route.
  > - Full static MPA build (`1,182` tools, `1,198` crawlable routes) plus local `file://` checkout and an unprivileged Nginx Docker image on port `8080`.
  >
  > Highlights people test first: target-KB PDF compression (`100/200/500 KB`), passport/exam photo sheets, screenshot blur/redaction with `Ctrl+V`, lossless EXIF/GPS stripping, AES-256-GCM Web Crypto text encryption (`MMT1:` envelopes), Wi-Fi QR cards, keyboard rollover/chatter test, and typing/reaction tests.
  >
  > Feedback on edge cases, mobile UX, or missing tasks is very welcome.

### `r/selfhosted`

- **Title:** `MMT Tools — 1,182 zero-network offline browser utilities in a tiny unprivileged Nginx container (MIT)`
- **Body:**
  > Sharing a self-hostable static suite of 1,182 browser tools (PDF merge/split/compress/redact, image compression/stitching/EXIF stripping/meme maker, calculators, developer formatters, device tests, and Web Crypto AES-256-GCM).
  >
  > - **Repo:** https://github.com/nirmal-chhetri/MMT (MIT)
  > - **Demo:** https://mmt-tools.pages.dev/
  > - **Zero database, zero telemetry, zero outbound requests** (`connect-src 'none'`).
  >
  > Run it locally:
  > ```sh
  > docker build -t mmt-tools .
  > docker run --rm -p 8080:8080 mmt-tools
  > ```
  >
  > Defaults to `noindex` (`https://mmt.invalid`) for private instances; pass `--build-arg MMT_PUBLIC_URL=https://your-host` if you expose it publicly.

### `r/privacy`

- **Title:** `Built 1,182 everyday PDF, photo & crypto tools that run 100% locally — open DevTools Network tab to verify 0 bytes uploaded`
- **Body:**
  > I wanted a single place for sensitive tasks—merging tax PDFs, resizing passport photos to 20 KB, blurring screenshots, stripping EXIF/GPS metadata, and generating Wi-Fi QR codes—without uploading files to unknown servers.
  >
  > Live site: https://mmt-tools.pages.dev/ | Source (MIT): https://github.com/nirmal-chhetri/MMT
  >
  > You can disconnect your Wi-Fi once a tool loads and keep working, clone it and open `index.html` offline, or self-host via Docker. Every tool page enforces a strict CSP with `connect-src 'none'`.

### `r/InternetIsBeautiful` & `r/webdev` (Short Blurb)

> **MMT Tools** — 1,182 free, open-source browser tools (PDF target-KB compress, passport photo sheet, screenshot redaction & mockups, EXIF stripper, favicon ZIP pack, Wi-Fi QR, typing/keyboard/gamepad/speaker tests) that run offline with zero uploads, zero sign-up, and no watermarks. Demo: https://mmt-tools.pages.dev/ | Code: https://github.com/nirmal-chhetri/MMT

### Free Directory Submissions

| Directory | Suggested one-line summary |
| --- | --- |
| **AlternativeTo** | Open-source, zero-upload offline alternative to iLovePDF, TinyPNG, and RapidTables with 1,182 browser tools under a strict zero-network CSP. |
| **awesome-selfhosted** | Static, unprivileged Nginx container serving 1,182 client-side PDF, image, developer, crypto, and calculator tools with no database or network calls. (MIT) |
| **awesome-privacy** | Client-side web utility suite processing PDFs, photos, EXIF removal, and AES-256-GCM encryption strictly in browser memory (`connect-src 'none'`). (MIT) |

---

## 4. Spend Gate (\$0 → Custom Domain)

Do **not** buy a custom domain or paid services until `https://mmt-tools.pages.dev/` clears at least one proof-of-demand signal:

- **500+ monthly organic clicks** in Google Search Console or Bing Webmaster Tools, **or**
- **5,000+ monthly visits** in Cloudflare Pages Analytics, **or**
- **100+ GitHub stars** on `nirmal-chhetri/MMT`.

When you do buy a domain later (~**\$10/yr** at-cost via Cloudflare Registrar), keep **custom email \$0 forever** using **Cloudflare Email Routing** forwarding to your existing inbox — no paid mailbox required.
