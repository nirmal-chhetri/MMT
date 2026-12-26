# MMT Systems Architecture: Scaling to 1,000 Client-Side Microtools

**Status:** Proposed Systems Architecture (Non-Frontend Specification)  
**Scope:** Client-side catalog partitioning, per-tool execution and isolation, dual-mode (`file://` vs HTTP/CDN) delivery, CSP Level 3 security boundaries, $0-budget static edge hosting, and maintainer scaling to 1,000 tools.  
**Related Documents:** [Engineering Guide](engineering.md) · [Research, Traffic & Monetization](research-traffic-monetization.md) · [AI Harness & Token Budget](ai-harness-token-budget.md) · [Frontend Integration Contract](frontend-integration-contract.md) · [Contributing](../CONTRIBUTING.md) · [README](../README.md)

---

## 1. Architectural Objectives & Constraints

MMT ("1000 microtools in one place") must scale from its 12-tool working baseline to **1,000 distinct browser microtools** while preserving four non-negotiable invariants defined in [the engineering guide](engineering.md) and [README](../README.md):

1. **Zero-Network-After-Load Privacy:** Once a page has loaded, entering data, processing, error recovery, copying, exporting, and clearing MUST emit **zero network requests** (`connect-src 'none'`). User data never leaves the browser tab; links carry only tool identifiers.
2. **Everyday-Device Speed:** Fast initial paint and responsive input across midrange phones (360 × 800 viewport, 4× CPU slowdown) targeting Core Web Vitals (`LCP <= 2.5 s`, `INP <= 200 ms`, `CLS <= 0.1`, feedback `< 100 ms`).
3. **$0-Budget Static Delivery:** Hosted purely as static files on a $0 free-tier CDN with zero backend servers, zero databases, and zero paid search/build APIs.
4. **Dual-Mode Portability & Maintainer Clarity:** Must support both a zero-build `file://` local checkout (up to a curated baseline or classic-bundle subset) and a static-generated HTTP/CDN multi-page production build, partitioned so contributors and AI assistants never get lost at 1,000 tools.

---

## 2. Empirical 12-Tool Baseline & Budget Reconciliation

### 2.1 Measured Baseline on Disk

Direct byte measurement of the current 12-tool repository reveals that the monolithic single-bundle architecture already consumes over 90% of the starting budgets proposed in [docs/engineering.md](engineering.md#measure-speed-and-size):

| Asset | Role in 12-Tool Monolith | Uncompressed Size (Bytes) | Share of 100 KiB Total Budget |
| --- | --- | ---: | ---: |
| `index.html` | Shell + 5 `<template>` panels + privacy `<dialog>` | 9,568 B | 9.34% |
| `styles.css` | Tokens, layout, directory, all panel styles | 17,911 B | 17.49% |
| `mark.svg` | Brand mark & favicon | 151 B | 0.15% |
| `fonts/geist-latin-wght-normal.woff2` | Local Geist variable font (`@fontsource-variable/geist` 5.3.1) | 29,400 B | 28.71% |
| **Non-JS Subtotal** | — | **57,030 B** | **55.69%** |
| `icons.js` | 19 shared inline SVG path definitions + `icon()` | 2,473 B | 2.42% |
| `tools.js` | Pure operations for 10 non-image tools | 5,668 B | 5.54% |
| `images.js` | Image validation, Canvas export, `setupImage()` | 7,123 B | 6.96% |
| `workspace.js` | `setupText()`, `setupNumbers()`, `setupColor()`, `toolPanels` | 10,205 B | 9.97% |
| `app.js` | 12-tool `catalog`, search, favorites, `#/` hash router | 11,556 B | 11.29% |
| **JS Subtotal** | **Target cap: 40 KiB (40,960 B)** | **37,025 B** | **36.16% (90.40% of JS cap)** |
| **Cold Load Total** | **Target cap: 100 KiB (102,400 B)** | **94,055 B** | **91.85% (8,345 B headroom)** |

**Empirical Scaling Proof:** At 12 tools, only **3,935 B** of JS headroom and **8,345 B** of total headroom remain. Naive linear extension of `app.js` + `tools.js` + `workspace.js` + `index.html` to 1,000 tools would yield ~150 KiB in verbose catalog objects alone plus ~1.5–2.5 MiB of tool logic and templates—exceeding the 40 KiB JS budget by **40×–65×** and the 100 KiB total budget by **15×–25×**.

### 2.2 Reconciled Budget Architecture (Tier-0 Hub vs Per-Tool Route)

To honor `docs/engineering.md` at 1,000 tools without sacrificing offline readiness or font typography, MMT reconciles the 40 KiB JS / 100 KiB total cold-load budget as a **per-route budget** rather than a whole-1,000-tool sum:

```text
12-Tool Monolith (37,025 B JS)
  ├── Shell + Directory + Router (icons.js + app.js) ─────── 14,029 B
  └── Tool Execution + Panels (tools.js + images.js + workspace.js) ── 22,996 B  <-- Loaded unnecessarily on directory!
```

Decoupling tool execution code (`22,996 B` JS) and tool-specific templates (`~4,500 B` HTML) out of the directory shell immediately reclaims **~23 KiB of JS** and **~4.5 KiB of HTML**, enabling the 1,000-tool architecture to stay under budget on every initial page load:

| Route Type | JS Cold-Load Budget (Uncompressed) | Total Cold-Load Budget (Uncompressed) | What Loads Upfront | What Loads Lazily / On Demand |
| --- | --- | --- | --- | --- |
| **Tier-0 Directory Hub (`/`)** | **<= 40 KiB** (~18–26 KiB target) | **<= 100 KiB** (~76–88 KiB target) | Shell router/UI (~12 KiB), `icons.js` (<= 3.5 KiB), Tier-0 catalog tuple shard (Ranks 1–50, ~6 KiB), `styles.css` (<= 18–20 KiB), `mark.svg` (151 B), Geist WOFF2 (29.4 KiB) | Full search index shard (on `query` focus / `Ctrl K` / idle), Tier 1–3 catalog shards (on category expand / "Show more"), tool modules |
| **Standard Tool Route (`/tools/<id>/`)** | **<= 40 KiB** (~15–28 KiB target) | **<= 100 KiB** (~70–90 KiB target) | Minimal tool-page shell (~6 KiB), `icons.js` (<= 3.5 KiB), single-tool `core.js` + `panel.js` (~3–12 KiB), shared `styles.css` (<= 18–20 KiB), Geist WOFF2 (29.4 KiB) | Global search index (loaded **only** on search bar focus / `Ctrl K`), optional tool-specific CSS |
| **Heavy Media / Crypto / WASM Route** *(ADR-gated exception)* | **<= 40 KiB main-thread JS** + lazy Worker/WASM budget | **<= 100 KiB initial shell** + explicit user-triggered or lazy Worker payload | Tool shell + input validator (`<= 40 KiB` JS); displays declared payload size before or during lazy Worker/WASM load | Dedicated `worker.js` and local `.wasm` module (e.g., PDF/audio/OCR tools), capped per tool ADR |

### 2.3 Hard Growth Caps for Shared Assets

Without explicit caps on shared files, 1,000 tools would silently bloat `icons.js`, `styles.css`, and `<template>` blocks:

1. **`icons.js` Cap (<= 3.5 KiB uncompressed):** Never add 1,000 bespoke SVG icons. Reuse **25–35 shared category and archetype icons** (e.g., `text`, `code`, `image`, `audio`, `pdf`, `math`, `security`, `time`, `color`, `file`, plus UI chrome icons).
2. **`<template>` Markup Cap (<= 5 generic templates in shell):** Retain the 4 generic reusable templates (`text`, `numbers`, `color`, `image`) plus at most 1 `file-binary` template in the shared shell. Any bespoke UI (e.g., Cron builder, Diff viewer, JWT inspector) MUST live strictly in that tool's own `/tools/<id>/index.html` or `panel.js`—never in the global shell.
3. **`styles.css` Cap (<= 20 KiB uncompressed):** Restrict `styles.css` to design tokens, typography, header/footer, directory grid/list, and shared form/card primitives. Tool-specific styles (e.g., syntax highlighter palettes, audio waveform layouts) belong in per-tool stylesheets loaded only on that tool's route.
4. **Font Trade-off (`29,400 B` Geist WOFF2):** Geist Latin variable font consumes **28.7% of the 100 KiB total budget** (`29,400 B`). Retaining it is feasible because HTTP `Cache-Control: public, max-age=31536000, immutable` caches it across all 1,000 routes after visit #1. However, if total compressed/uncompressed shell growth ever pressures the 100 KiB ceiling, an explicit ADR can evaluate either (a) static-weight subsetting (e.g., weights 400/600 only, ~12–15 KiB) or (b) `system-ui` fallback (`0 B`), trading typographic brand consistency for ~29 KiB of headroom.

---

## 3. High-Level System Architecture

MMT separates **static route generation (build time)**, **ranked catalog discovery (Tier 0–3 shards + lazy search index)**, **tool execution isolation (Core / Panel / Worker)**, and **strict browser security headers (Cloudflare Pages `_headers`)**:

```text
+-----------------------------------------------------------------------------------+
|                        STATIC EDGE CDN (Cloudflare Pages, $0)                     |
|  HTTP Headers (_headers): CSP (connect-src 'none', frame-ancestors 'none'),       |
|  Referrer-Policy: no-referrer, X-Content-Type-Options: nosniff, immutable assets  |
+-----------------------------------------+-----------------------------------------+
                                          | HTTPS Static Fetch (HTML/CSS/JS/WOFF2)
                                          v
+-----------------------------------------------------------------------------------+
|                     BROWSER TAB (Zero Network After Ready)                        |
|                                                                                   |
|  +---------------------------+        +----------------------------------------+  |
|  |   Directory Hub (/)       |        |   Direct Tool Route (/tools/<id>/)     |  |
|  | - Tier-0 Shell (<=40KiB JS|        | - <html data-tool="<id>"> (CLS = 0)    |  |
|  | - Ranks 1..50 upfront     |        | - Loads ONLY <id> core.js + panel.js   |  |
|  | - Paged/virtual DOM       |        | - Search index lazy-loaded on focus    |  |
|  +-------------+-------------+        +-------------------+--------------------+  |
|                |                                          |                       |
|                v (on Ctrl K / focus / idle)               v                       |
|  +-----------------------------------------------------------------------------+  |
|  |           Ranked Catalog & Search Engine (Local In-Memory)                  |  |
|  | - Shards: Tier 0 (1..50), Tier 1 (51..250), Tier 2 (251..600), Tier 3 (..1k)|  |
|  | - Search Index Shard (~35-45 KiB compact tuple table for all 1,000 tools)   |  |
|  | - localStorage (mmt.favorites preserves unloaded IDs, mmt.theme, mmt.layout)|  |
|  +-----------------------------------------------------------------------------+  |
|                |                                                                  |
|                v (Navigation / Mount with AbortController + version++)            |
|  +-----------------------------------------------------------------------------+  |
|  |                   3-Layer Per-Tool Execution Sandbox                        |  |
|  |  1. panel.js (DOM adapter, textContent, input limits, cleanup() lifecycle)  |  |
|  |  2. core.js  (Pure function, UMD-lite / ESM, zero DOM/storage/network)      |  |
|  |  3. worker.js (Optional; >50ms CPU, ReDoS guard, Transferable ArrayBuffer)  |  |
|  +-----------------------------------------------------------------------------+  |
+-----------------------------------------------------------------------------------+
```

---

## 4. Ranked Catalog Partitioning, Search & Favorites Invariant

### 4.1 Demand-Ranked Categories (Ranks `1..1000`)

Every tool is assigned a globally unique, contiguous integer `rank` from `1` (highest search demand) to `1000` (niche long-tail) across **10–12 top-level categories** evolving cleanly from the 5 initial categories in `app.js`:

1. `Text` (word counters, case, diff, regex tester, markdown)
2. `Developer` (JSON, JWT, Base64, URL, AST/SQL/YAML formatters)
3. `Images` (compress, resize, crop, WebP/AVIF convert, EXIF strip, SVG sanitizer)
4. `Converters` (units, color, timestamps, CSV/JSON/TOML, number bases)
5. `Calculators` (percentages, discounts, compound interest, aspect ratio, subnet)
6. `Security & Crypto` (client-side SHA/HMAC, UUID/ULID, password strength/generator)
7. `PDF & Documents` (local merge/split/page-count via isolated Worker)
8. `Audio & Video` (trim/waveform/container inspect via Worker/MediaRecorder)
9. `Time & Date` (timezone matrix, epoch, cron expression parser, duration math)
10. `Data & Spreadsheets` (TSV/CSV validator, pivot/column extractor, deduplicator)
11. `Accessibility & Web` (WCAG contrast checker, meta/JSON-LD validator, QR generator)
12. `Math & Science` (statistics, matrix, prime factorization, molar mass)

Within each category, tools are sorted strictly by ascending `rank` (most-searched first) so users immediately find the 80/20 utility tools without scrolling past specialized calculators.

### 4.2 Tiered Shards & Compact Tuple Encoding

Verbose JSON objects for 1,000 tools (`{ id, name, category, icon, description, tags, rank, route, ... }`) average ~220–260 B/tool (~220–260 KiB total). Instead, MMT uses a **string-table + compact tuple encoding**:

```js
// Example shard structure (JS wrapper for both script-src 'self' & offline file:// compatibility)
const CATS = ['Text', 'Developer', 'Images', 'Converters', 'Calculators' /* ... */];
const ICONS = ['type', 'braces', 'image', 'swap', 'percent' /* ... */];
// Tuple: [id, name, catIdx, iconIdx, description, tags] (ordered by ascending demand rank 1..50;
// template & /tools/<id>/ route resolution occur on tool mount or from the build manifest)
const TIER_0 = [
  ['words', 'Word counter', 0, 0, 'Count words, characters and reading time.', 'length lines statistics'],
  ['compress', 'Image compressor', 2, 2, 'Reduce file size and compare quality.', 'shrink jpg jpeg png webp photo']
  // ... 48 more highest-demand tools (~115-125 B/entry = ~5.8-6.2 KiB total)
];
```

| Tier | Rank Range | Tool Count | Approx. Tuple Size (Uncompressed) | When Loaded |
| --- | --- | ---: | ---: | --- |
| **Tier 0** | `1–50` | 50 | ~5.8–6.2 KiB | Bundled with Directory Hub (`/`); immediate first paint |
| **Tier 1** | `51–250` | 200 | ~23.0–25.0 KiB | Category expand, "Show more", or idle prefetch |
| **Tier 2** | `251–600` | 350 | ~40.0–44.0 KiB | Category expand or "Show more" (chunked by category/tier) |
| **Tier 3** | `601–1000` | 400 | ~46.0–50.0 KiB | Category expand or "Show more" |
| **Search Index Shard** | `1–1000` | 1,000 | ~38–45 KiB (no descriptions, `[id, name, catIdx, iconIdx, tags, rank]`) | **Lazy-loaded on first `query.onfocus` / `Ctrl K`** (or post-paint `requestIdleCallback` on Hub only) |

**DOM Rendering Scaling:** Never insert 1,000 `<article>` nodes into `#groups` on initial load. Render Tier 0 (50 cards) upfront, and render additional cards either **on category accordion/tab selection** or in **paged batches of 50** (or windowed virtual rows), keeping DOM node count under ~350–500 elements during normal browsing.

### 4.3 `Ctrl K` Search Completeness & Deterministic Ranking

A user pressing `Ctrl K` / `⌘ K` on `/` or any `/tools/<id>/` route MUST be able to find all 1,000 tools—not just Tier 0:

1. **Trigger:** On first `query.onfocus` or `Ctrl K` / `⌘ K`, if the all-tools search index shard (`search-index.js` or `search-index.json`, ~38–45 KiB uncompressed) is not yet in memory, load it asynchronously once and cache it in a module-level variable for the tab session. (If the user types before the ~15–40 ms local load finishes, immediately match Tier 0 and re-run `search()` upon index resolution.)
2. **Zero-Library Matching & Ranking:** No external fuzzy library (Fuse/Lunr) is required. Tokenize the query by whitespace (`terms`) and require every term to match `[name, category, tags, id]` (lowercased). Score matches deterministically:
   - Exact `id` or `name` match: `+1000`
   - `name` prefix match: `+400`
   - Whole-word match in `name` or `tags`: `+150`
   - Substring match in `tags` / `category`: `+40`
   - **Demand Tie-Breaker:** `+ 100 / Math.log2(rank + 1)` (since `rank >= 1`, `rank + 1 >= 2` and `Math.log2 >= 1`) so Rank #3 ("JSON formatter") always outranks Rank #840 ("JSON-LD schema validator") for query `"json"`.
3. **Bounded Result List:** Render at most the top **12–20** matches in `#matches` (or paged results in `#groups`) to preserve `< 16 ms` DOM update times.

### 4.4 `mmt.favorites` Preservation Fix (`app.js:81-82`)

In the 12-tool baseline (`app.js` lines 81–82):

```js
const storedIds = (preference('favorites') || '').split(',');
const saved = new Set(catalog.map(tool => tool.id).filter(id => storedIds.includes(id)));
```

If `catalog` only contains Tier 0 (50 tools) at boot, filtering `storedIds` against `catalog` **silently deletes every favorited tool from Ranks 51–1000** the next time the user stars or unstars any tool (`savePreference('favorites', [...saved].join(','))`).

**Required Fix:** Validate stored IDs syntactically with `/^[a-z0-9-]+$/`, store all valid IDs in `saved` regardless of whether their shard is currently loaded, and merge-render loaded favorites dynamically as shards or the search index load. Never prune an ID from `mmt.favorites` unless the user explicitly un-stars it (or an optional migration explicitly removes a retired tool ID).

---

## 5. Dual-Mode Execution (`file://` vs HTTP/CDN), Module Format & CSP Level 3

### 5.1 Separating Zero-Build `file://` Mode from Production HTTP/CDN Mode

Browser security rules treat `file://` documents as **opaque origins** (`origin === "null"`):
- Native `<script type="module">` (`import`/`export`) and dynamic `import()` are **blocked by CORS** on `file://` in Chromium, Firefox, and Safari.
- `new Worker('./worker.js')` throws `SecurityError` on `file://` in Chromium/Safari.
- Root-relative URLs like `/tools/json/` resolve to `file:///tools/json/` (the OS filesystem root) rather than the repository checkout.

Therefore, MMT cleanly distinguishes two runtime modes using the **same pure tool cores**:

| Capability | Mode A: Zero-Build Local Checkout (`file://`) | Mode B: Production Static Build (HTTP/CDN) |
| --- | --- | --- |
| **Entrypoint** | `index.html` opened directly from disk | `/` + 1,000 static MPA pages `/tools/<id>/index.html` |
| **Routing** | `#/<id>` hash routes (`location.hash`) | Canonical `/tools/<id>/` paths (`<html data-tool="<id>">`) + `#/<id>` redirect compatibility on `/` |
| **Module Loading** | Classic `<script defer>` tags with relative paths (`./tools/...`) | ESM `<script type="module">` or dynamic `import()` / classic `<script>` injection (`script-src 'self'`) |
| **Catalog Scope** | Curated baseline (or classic-script shard loader via `<script>` DOM injection, no `fetch()`) | Full 1,000-tool sharded catalog + lazy search index shard |
| **Web Workers** | Graceful main-thread fallback with chunked `setTimeout`/yield or explicit notice when Worker unavailable on `file://` | Dedicated `new Worker('./worker.js')` (`worker-src 'self'`) |
| **Network Requests** | Zero (`connect-src 'none'`) | Zero after page assets load (`connect-src 'none'`) |

### 5.2 Exact Dual-Format Pure-Core Pattern

To run identically inside Node.js (`node --test`), `file://` classic `<script defer>`, and HTTP ESM `import()` **without** causing `SyntaxError: Unexpected token 'export'` in classic scripts or empty `{}` exports under ESM, every pure tool core uses one of two deterministic patterns:

**Option 1 (Zero-Build UMD-Lite IIFE — works directly in `file://`, browser `<script>`, and Node `require()`):**

```js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    Object.assign(root.MMT, factory());
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function parseMass(value) { /* pure operation */ }
  return { parseMass };
}));
```

**Option 2 (ESM Source + Deterministic Build Wrapper — recommended at 1,000 tools):** Authors write clean ESM (`export function parseMass(value) { ... }`) tested directly by Node 22+ native ESM (`node --test`). The static build script emits:
- Unmodified ESM modules for HTTP `/tools/<id>/core.js` (`import()`), and
- Automated IIFE-wrapped classic bundles for any `file://` release archive.

Similarly, catalog shards served over HTTP without `fetch()` (preserving `connect-src 'none'` on HTML documents—see Section 5.3!) can be shipped either as JS modules (`export const SHARD_1 = [...]`) loaded via dynamic `import()` / `<script>` injection, or fetched only if a future ADR permits `connect-src 'self'` (not needed when JS modules are used!). **Using JS-wrapped shards (`import('./shards/tier1.js')` or `<script src="./shards/tier1.js">`) allows lazy shard loading while keeping `connect-src 'none'` strictly intact!**

### 5.3 CSP Level 3 Rules: `connect-src 'none'`, WASM & Service Workers

Per the W3C Content Security Policy Level 3 specification:

1. **Standard Hub & JS Tool Pages (`connect-src 'none'`):**
   - `connect-src 'none'` blocks `fetch()`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator.sendBeacon()`, and `<a ping>`.
   - Because JS-wrapped shards and tool modules load via `script-src 'self'` (ESM `import()` or `<script>`), **lazy sharding and lazy tool loading work with `connect-src 'none'` enforced in the HTTP response header!**
   - `frame-ancestors 'none'` MUST be sent in the HTTP response header (ignored inside `<meta http-equiv="Content-Security-Policy">`).
2. **WebAssembly Tools (`'wasm-unsafe-eval'` Exception):**
   - Under CSP3, `WebAssembly.compile()` / `WebAssembly.instantiate()` requires `'wasm-unsafe-eval'` in `script-src` (note: `'wasm-unsafe-eval'` permits WebAssembly compilation *without* permitting JavaScript `eval()` or `new Function()`).
   - Baseline `/` and standard JS routes MUST keep `script-src 'self'`. Only specific ADR-approved WASM tool routes (e.g., `/tools/pdf-merge/`) receive a scoped `_headers` rule adding `'wasm-unsafe-eval'` to `script-src` and `worker-src 'self'`.
3. **Service Worker Offline Launch (Separate ADR-Gated Capability):**
   - As [docs/engineering.md](engineering.md#define-the-privacy-boundary) notes, a *fresh offline launch* (reopening the site with airplane mode on) is separate from *zero network after load*.
   - Under CSP3, a Service Worker's `self.fetch()` and `cache.add()` calls are governed by the **Service Worker script's own HTTP CSP response header** (`connect-src 'self'` on `/sw.js`), **not** the HTML page's `connect-src 'none'`.
   - If a future ADR enables `/sw.js`:
     - Precache **only** the Tier-0 shell (`/` + `styles.css` + `icons.js` + `mark.svg` + `geist.woff2` + Tier-0 shard, `< 100 KiB`)—**never** precache 1,000 tools upfront (which would waste user bandwidth and hit storage quota).
     - Runtime-cache visited `/tools/<id>/` routes on navigation (`stale-while-revalidate` or versioned cache prefix `mmt-vN`).
     - Wrap `cache.put()` in `try/catch` to handle `QuotaExceededError` gracefully (browsers enforce origin quotas and evict best-effort storage all-or-nothing under disk pressure), and avoid silent `skipWaiting()` mid-session version skew without a user-visible reload prompt.

---

## 6. Per-Tool Isolation, Lifecycle & Heterogeneous-Tool Security Bounds

### 6.1 Three-Layer Tool Split & Lifecycle Invariants

Every tool is decomposed into three isolated layers:
1. **`core.js` (Pure Operation):** Takes validated JS primitives or `Uint8Array`/`ArrayBuffer` and returns deterministic results or throws an actionable `Error` (e.g., `"Choose a file under 5 MB."`). Zero DOM, zero `localStorage`, zero network.
2. **`panel.js` (DOM Adapter):** Connects inputs/options/export to `core.js`, renders outputs strictly with `textContent` or `.value` (never `innerHTML`), and returns a mandatory `cleanup()` callback.
3. **`worker.js` (Optional Off-Main-Thread Runner):** Required for any operation whose worst-case execution can exceed **50 ms** on a 4×-throttled midrange mobile CPU (heavy parsers, regex testers, cryptography, image/audio/PDF transforms).

**Mandatory Cleanup & Memory Lifecycle (extending `workspace.js` and `images.js`):**
- Create an `AbortController` per mounted tool + monotonic `version` counter per async operation (`request !== version` discards stale results).
- `cleanup()` MUST: (a) call `controller.abort()`, (b) increment `version`, (c) call `URL.revokeObjectURL()` on every active preview/download `blob:` URL, (d) reset any `<canvas>` via `canvas.width = canvas.height = 0`, and (e) call `worker.terminate()` on any tool Worker.

### 6.2 Heterogeneous-Tool Security Bounds (Beyond Text & Raster Images)

Scaling to 1,000 tools introduces tool classes with distinct denial-of-service and XSS risks that must be bounded at the input boundary:

| Tool Class | Threat Vector | Mandatory Architecture Guard |
| --- | --- | --- |
| **Regex Tester / Parser / Formatter** | **ReDoS (Catastrophic Backtracking):** e.g., `(a+)+$` against 30+ chars freezes main thread indefinitely | Execute regex/parser evaluation inside a dedicated `worker.js` with a hard watchdog (`setTimeout`, e.g., `1,000 ms`) that calls `worker.terminate()` and surfaces a recovery notice (`"Pattern timed out. Simplify quantifiers or shorten input."`). |
| **SVG Optimizer / Viewer / Icon Tools** | **Active Markup XSS:** SVG files can contain `<script>`, `onload=`, `<foreignObject>`, or `javascript:` `<a href>` | Never inject user SVG via `innerHTML`. Either parse with `DOMParser` (`image/svg+xml`) + strict tag/attribute allowlist stripping scripts/events/`<foreignObject>`/external `<use href>`, **or** render previews exclusively via `<img src="blob:...">` (where browsers disable scripts inside SVG images). |
| **Markdown / HTML / Rich-Text Preview** | **Stored/Self-XSS on Paste:** Pasted `<img>` or `<script>` executes in tab | Render raw code via `textContent`; for live HTML/Markdown preview, sanitize via allowlist DOM walker or render inside `<iframe sandbox="">` (empty `sandbox` disables scripts, forms, same-origin access, and popups) using `srcdoc` with `CSP`. |
| **Archive (ZIP/GZIP) / CSV / JSON Expanders** | **Decompression / Expansion Bombs:** A 10 KB `.zip` expanding to 2 GB OOMs mobile tabs | Stream-decompress chunk by chunk; track **both** output byte count (e.g., cap `50 MB` per file / `100 MB` total) and compression ratio (abort if ratio `> 100:1` after first `1 MB`), before allocating contiguous buffers. |
| **Raster / Canvas Media (`images.js` pattern)** | **Pixel / Memory Bombs:** Small PNG header declaring `65,535 × 65,535` pixels (`~17 GB` RGBA bitmap) | Enforce magic-byte sniffing (`file.slice(0, 12)`), `naturalWidth/Height <= 16,384`, `width * height <= 16,000,000` (16 MP), file size caps, and explicit `canvas.width = canvas.height = 0` in `finally`. |
| **Large Binary Transfers (`> 100 KiB`)** | **Structured-Clone Main-Thread Freeze:** Copying multi-MB arrays to Workers stalls INP | Pass `ArrayBuffer` via `postMessage(msg, [buffer])` (`Transferable`) for zero-copy ownership transfer between main thread and Worker. |

---

## 7. $0-Budget Edge Hosting & Maintainer Repository Scaling

### 7.1 Hosting Platform Designation: Cloudflare Pages vs GitHub Pages

[docs/engineering.md](engineering.md#define-the-privacy-boundary) requires `frame-ancestors 'none'` in the **HTTP response header** (since `<meta>` CSP cannot enforce `frame-ancestors`).

| Requirement / Limit | Cloudflare Pages (Free Tier) — **Designated Primary** | GitHub Pages (Free Tier) — **Mirror / Docs Only** |
| --- | --- | --- |
| **Monthly Cost** | **$0** | **$0** (public repository required) |
| **Bandwidth Limit** | **Unlimited** | 100 GB/month soft limit |
| **File Count / Site Size** | **20,000 files per deployment**, **25 MiB max per file** | 1 GB published site limit |
| **1,000-Tool Footprint Fit** | ~1,000 tool HTML routes + ~1,000 tool JS/Worker files + ~20 shared/shard files ≈ **2,020–3,000 files** (~10–15% of 20,000-file limit) | Fits within 1 GB, but subject to 100 GB/mo soft cap under viral traffic |
| **Custom HTTP Headers (`frame-ancestors 'none'`)** | **Supported natively via `_headers`** | **Not supported** natively (residual risk: clickjacking defense relies on JS/header proxy if hosted directly on `github.io`) |
| **Commercial / Monetization Policy** | Permitted (static OSS site + sponsorship links/offline bundles) | Restrictions on commercial e-commerce / SaaS hosting |

**Required `_headers` File (Cloudflare Pages):**

```text
/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' blob:; worker-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
```

*(Any ADR-approved WASM tool route adds a targeted `/tools/<wasm-tool>/*` override with `'wasm-unsafe-eval'` in `script-src`; any ADR-approved `/sw.js` adds `connect-src 'self'` strictly to `/sw.js`.)*

### 7.2 Maintainer Repository Scaling (`tools/<category>/<id>/`)

To prevent 1,000 tools from colliding in root `tools.js` or `workspace.js` (where merge conflicts and context bloat would cripple both humans and AI agents), organize tool sources into self-contained directories:

```text
MMT/
├── index.html                  # Shared shell (or built Tier-0 directory)
├── styles.css                  # Shared tokens & base layout (<= 20 KiB)
├── icons.js                    # 25-35 shared SVG icons (<= 3.5 KiB)
├── tools/                      # Per-tool self-contained units
│   └── <category>/
│       └── <id>/
│           ├── meta.json       # id, name, category, icon, rank, template, tags, limits
│           ├── core.js         # Pure operation (zero DOM/storage/network)
│           ├── panel.js        # Optional custom panel adapter (if not generic template)
│           └── core.test.js    # Unit tests (run via node --test)
├── scripts/
│   ├── validate-catalog.mjs    # CI gate: schema, unique id, contiguous rank 1..N, budgets
│   └── build.mjs               # Emits Tier 0-3 shards, search-index, /tools/<id>/index.html, sitemap.xml
├── docs/
└── tests/
```

**Automated CI Invariants (Zero-Cost GitHub Actions):**
1. **Unique & Contiguous Ranks:** Fail PR if any two tools share `id` or `rank`, or if `ranks` are not contiguous `1..N`.
2. **Schema & Privacy Validation:** Validate every `meta.json` against [docs/contracts/catalog-manifest.schema.json](contracts/catalog-manifest.schema.json); reject any forbidden URL/analytics/network APIs (`fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `innerHTML`) in `tools/**` via static AST/lint checks.
3. **Byte-Budget Gate:** Fail PR if Tier-0 directory shell exceeds `40 KiB` JS / `100 KiB` total, or if any standard `/tools/<id>/` route exceeds its per-route budget.
4. **Deterministic Test Pass:** Run `node --test` across all `tools/**` unit tests and contract tests.
