# ADR 001: Optional Opt-In Hosted Display Monetization

- **Status:** Accepted (Opt-In Only; Disabled by Default)
- **Scope:** Public custom-domain static builds (`dist/`) only; never default builds, preview builds, or `file://` local checkouts
- **Related documents:** [CSP Policy Contract](../contracts/csp-policy.json) · [Engineering Guide](../engineering.md) · [Search Visibility & Launch Checks](../seo.md) · [Cloudflare Pages Deployment](../deployment.md) · [Monetization Research](../monetization-research.md)

## Context

MMT's core product commitment is local-first, privacy-preserving execution:

1. Every tool processes user text, images, numbers, and PDFs strictly on-device in browser memory or local Web Workers with zero uploads.
2. Default builds and local `file://` checkouts enforce a strict Content Security Policy (`default-src 'none'`, `script-src 'self'`, `connect-src 'none'` on disk/previews or the site's own `/robots.txt` path on configured hosts, `frame-ancestors 'none'`) and zero third-party network calls.
3. Cold-load route budgets stay strictly bounded (`<= 40 KiB` JavaScript including Web Workers, `<= 100 KiB` total uncompressed payload, `CLS <= 0.1`).

Long-term hosting on a custom domain, accessibility testing, and ongoing maintenance can introduce recurring costs. While voluntary support and grants remain the primary funding path, a maintainer operating an independent custom domain may later choose to enable policy-compliant display advertising (Google AdSense) on that hosted origin without weakening MMT's default privacy guarantees for open-source users, preview deployments, or offline checkouts.

## Current launch policy

The [launch procedure](../deployment.md#adsense-launch) supersedes the original activation and placement details below. A publisher ID alone produces only ads.txt. `scripts/build.mjs` includes an ownership-verification-only fallback (`ads.txt` plus the homepage AdSense `<meta>` tag, never `ads.js` or ad slots) for `https://mmt-tools.pages.dev`, consistent with [deployment.md](../deployment.md#adsense-launch). Serving requires a numeric slot and CMP. Only the homepage and category pages load these scripts. The loader uses TCF signals, without a separate Consent Mode implementation.

## Original decision

Introduce a **strictly opt-in, default-off** hosted display monetization pathway implemented in `scripts/lib/monetization.mjs` and wired conditionally by `scripts/build.mjs`:

### 1. Default Builds and `file://` Stay 100% Zero-Ad and Zero-Network

- Running `node scripts/build.mjs` without explicit monetization flags (and without `MMT_ADSENSE_PUB_ID`) produces **zero** `ads.txt`, **zero** `ads.js`, **zero** `.ad-slot` markup, and **zero** third-party CSP origins.
- Preview builds (`.invalid` hostnames) and local `file://` checkouts (`index.html`) **never** emit or load advertising code even if environment variables are accidentally set.
- `dist/ads.js` independently bails out with zero work whenever `window.location.protocol === 'file:'`, `navigator.onLine === false`, or no `.ad-slot` element exists on the page.

### 2. Explicit Opt-In Activation

Hosted monetization activates **only** when a maintainer explicitly configures a verified, non-`.invalid` HTTPS origin together with a valid Google AdSense publisher ID:

- `--adsense-pub <pub-XXXXXXXXXXXXXXXX>` (or `MMT_ADSENSE_PUB_ID`), normalized strictly to `pub-XXXXXXXXXXXXXXXX` (accepting `ca-pub-` prefix and rejecting malformed values or control characters).
- Optional `--cmp-script <https://...>` (or `MMT_CMP_SCRIPT_URL`), validated as an absolute `https://` URL with no credentials, whitespace, or wildcards, to load a Google-certified IAB TCF v2.4 Consent Management Platform.

When enabled, the build emits:

- `dist/ads.txt` in exact IAB format: `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`.
- `dist/ads.js` (`ADS_LOADER_JS`), referenced via external `<script defer src="...ads.js" data-ad-client="ca-pub-...">` tags with **zero inline `<script>`** blocks.
- Fixed-height manual `<aside class="ad-slot" aria-label="Advertisement">` containers placed strictly below `#workspace` (never above the fold, with `>= 150px` visual clearance from interactive tool controls, and without `data-ad-format="auto"` or `data-full-width-responsive="true"` overrides so CSS min-height locks prevent cumulative layout shift).

### 3. Hard Route Exclusions and Dynamic Privacy Disclosure

The following static trust and compliance routes (`EXCLUDED_AD_ROUTES`) **never** render ad slots or load ad scripts:

- `/about/`
- `/privacy/`
- `/contact/`
- `/editorial-policy/`
- `/terms/`
- `/benchmarks/`

`/privacy/` dynamically reflects the active build mode:

- **Default build:** Confirms zero ads, zero tracking cookies, and zero third-party network requests.
- **Opt-in monetized build:** Transparently discloses Google AdSense display advertising (including the active publisher ID), advertising cookies, EEA/UK/Switzerland IAB TCF v2.4 consent management, Google Consent Mode v2, and US state privacy opt-out rights (CPRA / "Do Not Sell or Share My Personal Information" and Global Privacy Control), while clarifying that local tool inputs and files still remain strictly on-device and are never sent to MMT or ad scripts.

### 4. ADR-Gated CSP Exceptions

Per [docs/contracts/csp-policy.json](../contracts/csp-policy.json), relaxing the baseline CSP requires an explicit ADR. When and only when opt-in hosted monetization is enabled, `monetizedCspExtensions(pubId, cmpScriptUrl)` appends **exact HTTPS origins only** to the hosted document CSP:

| Directive | Permitted Opt-In Origins (in addition to baseline) |
| --- | --- |
| `script-src` | `https://pagead2.googlesyndication.com`, `https://fundingchoicesmessages.google.com`, `https://tpc.googlesyndication.com`, `https://ep1.adtrafficquality.google`, `https://ep2.adtrafficquality.google`, plus the exact origin of `--cmp-script` if provided |
| `frame-src` | `https://googleads.g.doubleclick.net`, `https://tpc.googlesyndication.com`, `https://pagead2.googlesyndication.com`, `https://fundingchoicesmessages.google.com`, `https://ep2.adtrafficquality.google`, plus `--cmp-script` origin if provided |
| `img-src` | `https://pagead2.googlesyndication.com`, `https://googleads.g.doubleclick.net`, `https://tpc.googlesyndication.com`, `https://ep1.adtrafficquality.google`, `https://fundingchoicesmessages.google.com`, plus `--cmp-script` origin if provided |
| `connect-src` | `https://pagead2.googlesyndication.com`, `https://googleads.g.doubleclick.net`, `https://fundingchoicesmessages.google.com`, `https://ep1.adtrafficquality.google`, `https://ep2.adtrafficquality.google`, plus `--cmp-script` origin if provided |
| `style-src` | `https://fundingchoicesmessages.google.com`, plus `--cmp-script` origin if provided |

**Non-negotiable security invariants retained even when monetization is enabled:**

- **Never** add `'unsafe-inline'`, `'unsafe-eval'`, `*`, `http:`, `https:`, or `data:`.
- Keep `default-src 'none'`, `base-uri 'none'`, `form-action 'none'`, and `frame-ancestors 'none'` intact.
- `dist/ads.js` avoids `eval`, `new Function`, `innerHTML`, `document.write`, `fetch`, and `XMLHttpRequest`; it creates `<ins class="adsbygoogle">` and `<script async>` via DOM APIs only after `IntersectionObserver` detects an approaching `.ad-slot` and consent state resolves.

### 5. CMP / IAB TCF v2.4 and Regulatory Prerequisites

Before activating `--adsense-pub` on a live public deployment serving visitors in the EEA, UK, or Switzerland:

1. Configure a Google-certified **IAB TCF v2.4** Consent Management Platform (Google Funding Choices in the AdSense Privacy & Messaging console, or a certified third-party CMP supplied via `--cmp-script`).
2. Ensure **Google Consent Mode v2** defaults are honored before personalized ad requests fire. `dist/ads.js` detects `window.__tcfapi` and waits for `tcloaded`, `useractioncomplete`, or `gdprApplies === false` before injecting `adsbygoogle.js`.
3. Enable **US state privacy messaging** (CPRA / "Do Not Sell or Share My Personal Information") in the CMP so California and other applicable state visitors have clear opt-out controls.

### 6. Custom-Domain Prerequisites

Google AdSense site review requires a root custom domain owned and controlled by the publisher (shared subdomains such as `*.pages.dev` are typically ineligible for standalone AdSense site approval). Before enabling opt-in ads in production:

1. Attach a custom root domain on Cloudflare Pages and redirect `*.pages.dev` to the canonical HTTPS custom domain (see [deployment.md](../deployment.md#first-deployment-and-public-launch)).
2. Verify all six static trust pages (`/about/`, `/privacy/`, `/contact/`, `/editorial-policy/`, `/terms/`, `/benchmarks/`) return HTTP 200 and are linked from the site footer.
3. Verify `/ads.txt` serves `200 OK` with `text/plain` at the root domain.
4. Confirm Google Search Console indexing and complete AdSense site approval before relying on live impressions.

## Consequences

### Positive

- **Zero regression for default users:** Default `dist/` builds, CI, preview builds, and offline `file://` checkouts remain 100% ad-free, zero-network, and compliant with `connect-src 'none'` (or `/robots.txt`-only hosted checks).
- **CSP and CLS discipline:** External-only deferred scripts, exact origin allowlists, fixed-height containers below `#workspace`, and lazy `IntersectionObserver` loading prevent inline-script CSP regressions and layout shifts.
- **Full transparency:** `/privacy/` stays automatically truthful to the deployed build configuration.

### Negative and Residual Risks

- **Third-party scripts on opt-in builds:** Any hosted deployment that explicitly enables `--adsense-pub` introduces third-party ad network requests and cookies subject to CMP consent, breaking the strict "zero third-party requests" posture on that specific deployment (though tool file/text processing itself remains local).
- **Ad creative runtime weight:** Lazy-loading via `IntersectionObserver` avoids blocking initial LCP and keeps initial cold-load JS minimal, but scrolling to an ad slot loads Google's `adsbygoogle.js` runtime on opt-in deployments.
- **CSP maintenance:** If Google changes AdSense or Funding Choices hostnames in the future, `monetizedCspExtensions()` must be updated and verified in a staging environment with DevTools CSP reporting before production rollout.

## Verification

- `node --test tests/monetization.test.js` verifies ID/URL validation, `ads.txt` formatting, zero inline scripts, route exclusions, CSP token invariants, dynamic `/privacy/` disclosures, and `ads.js` behavior.
- Default builds (`node scripts/build.mjs --base-url https://mmt-tools.pages.dev`) are verified by `scripts/validate-catalog.mjs --require-dist --strict-ranks` and `scripts/verify-browser.mjs` to emit zero `ads.txt`, zero `ads.js`, zero `.ad-slot`, and zero third-party network activity.
- Opt-in builds should be smoke-tested in an isolated temporary output directory before enabling production environment variables.
