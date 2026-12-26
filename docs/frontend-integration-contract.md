# MMT Non-Frontend ↔ Frontend Integration Contract

**Status:** Active integration contract (v1.0.0)  
**Scope:** Interface, schema, security, lifecycle, storage, routing, and Git handoff boundaries between non-frontend architecture/tooling and the ChatGPT-owned browser frontend.  
**Machine-readable artifacts:**
- [Catalog Manifest & Shard Schema](./contracts/catalog-manifest.schema.json)
- [CSP & Security Header Policy](./contracts/csp-policy.json)

---

## 1. Ownership & Preservation Boundary

To allow independent progress without merge conflicts or regressions:

- **ChatGPT-owned frontend files (read-only to non-frontend tasks):** `index.html`, `styles.css`, `app.js`, `workspace.js`, `tools.js`, `images.js`, `icons.js`, `mark.svg`, `fonts/*`, `tests/tools.test.js`.
- **Non-frontend architecture & contract files:** `docs/contracts/catalog-manifest.schema.json`, `docs/contracts/csp-policy.json`, `docs/frontend-integration-contract.md`, `tests/contract.test.js`, and non-frontend design docs under `docs/`.
- **Contract test decoupling rule:** `tests/contract.test.js` MUST NOT read, parse, or assert against mutable frontend files (`index.html`, `app.js`, etc.). Frontend maintainers may freely add tools or refactor UI internals as long as runtime behavior adheres to the interfaces below.

---

## 2. Empirical Baseline & Budget Reconciliation

Measured directly on the 12-tool baseline against [docs/engineering.md](./engineering.md):

| Asset Group | 12-Tool Baseline (Uncompressed) | `docs/engineering.md` Target | Scaling Implication for 1,000 Tools |
| --- | ---: | ---: | --- |
| JS (`icons.js`, `tools.js`, `images.js`, `workspace.js`, `app.js`) | 37,025 B (36.16 KiB) | <= 40 KiB (40,960 B) | 90.40% consumed by 12 tools (3,935 B left) |
| Non-JS (`index.html`, `styles.css`, `mark.svg`, Geist WOFF2) | 57,030 B (55.69 KiB) | Included in 100 KiB total | Geist WOFF2 alone is 29,400 B; `styles.css` is 17,911 B |
| **Total cold load** | **94,055 B (91.85 KiB)** | **<= 100 KiB (102,400 B)** | **8,345 B remaining; monolith cannot reach 1,000 tools** |

### Budget Reconciliation Rules

In the 12-tool baseline, `tools.js` (5,668 B) + `images.js` (7,123 B) + `workspace.js` (10,205 B) = **22,996 B** of tool execution code is loaded even when a visitor only views the directory. Decoupling per-tool execution and templates out of the hub shell reconciles the budget as follows:

1. **Tier-0 Hub Shell (`/`):** Keep cold load `<= 40 KiB JS` and `<= 100 KiB total` uncompressed by shipping only the hub router/renderer, shared design CSS, `icons.js`, and Tier-0 catalog metadata (Ranks 1–50).
2. **Individual Tool Route (`/tools/<id>/`):** Standard tool routes stay `<= 40 KiB` total JS (shared shell + that tool's `core.js` + `panel.js`). Media/crypto/WASM tools requiring a lazy Web Worker or local WASM binary require an explicit Architecture Decision Record (ADR) documenting the exception budget.
3. **Shared Asset Growth Caps:**
   - `icons.js`: Reuse ~25–35 shared category/archetype SVG paths (`<= 3.5 KiB` cap). Never add 1,000 per-tool SVG paths.
   - Shell `<template>` elements: Retain only generic reusable templates (`text`, `numbers`, `color`, `image`, `file`). Tool-specific layouts live in per-tool modules or static route HTML.
   - `styles.css`: Shared design tokens and layout primitives only (`<= 20 KiB` cap); bespoke tool CSS loads only on that tool's route.

---

## 3. Catalog & Ranked Shard Contract

### 3.1 Preserved Baseline Schema & Non-Breaking Extensions

In `app.js`, every catalog item currently exposes 6 fields:

```json
{
  "id": "json",
  "name": "JSON formatter",
  "category": "Developer",
  "icon": "braces",
  "description": "Format, validate or minify JSON.",
  "tags": "pretty print beautify compact"
}
```

The 12 baseline IDs (`words`, `compress`, `json`, `units`, `color`, `percent`, `case`, `resize`, `base64`, `lines`, `discount`, `url`) and 5 baseline categories (`Text`, `Developer`, `Images`, `Converters`, `Calculators`) remain valid without renaming.

To scale to 1,000 tools ordered by global search demand, the canonical build manifest (`docs/contracts/catalog-manifest.schema.json`) adds:

| Field | Type / Constraint | Purpose |
| --- | --- | --- |
| `rank` | Unique integer `1..N` (`<= 1000`) | Contiguous global demand priority (`1` = most-searched) |
| `tier` | `0 \| 1 \| 2 \| 3` | Partition assignment (`0`: 1–50, `1`: 51–250, `2`: 251–600, `3`: 601–1000) |
| `template` | `'text' \| 'numbers' \| 'color' \| 'image' \| 'file' \| 'custom'` | Maps to `<template id="<template>-panel">` in `index.html` or custom mount |
| `module` | Optional `./tools/<path>.js` | Lazy per-tool module path |
| `worker` | Optional `./tools/<path>.worker.js` | Dedicated Web Worker path for tasks > 50 ms |
| `route` | `^/tools/[a-z0-9-]+/$` | Canonical HTTP landing URL (ID slug only, zero query parameters) |
| `maxInputBytes` | Integer `64..104857600` | Enforced input cap matching [docs/engineering.md](./engineering.md) |
| `offline` | `true` (const) | Confirms zero-network-after-load compliance |

### 3.2 Compact Tuple Shards & Lazy Search Index

Verbose 14-field JSON objects for 1,000 tools exceed ~250 KiB. Runtime directory shards therefore use **compact positional tuples** backed by top-level `categories[]` and `icons[]` string tables defined in [catalog-manifest.schema.json](./contracts/catalog-manifest.schema.json):

- **Directory Shard Tuple (Tier 0–3):**
  ```json
  ["json", "JSON formatter", 1, 3, "Format, validate or minify JSON.", "pretty print beautify compact"]
  ```
  Positions: `[id, name, catIdx, iconIdx, description, tags]`.  
  Tier 0 (50 tools) is ~6 KiB uncompressed and ships with the initial hub view. Tiers 1, 2, and 3 load on category expansion or "Show more" with paged/virtualized DOM insertion.

- **Lazy All-Tools Search Index Tuple (`searchIndex`):**
  ```json
  ["json", "JSON formatter", 1, 3, "pretty print beautify compact", 3]
  ```
  Positions: `[id, name, catIdx, iconIdx, tags, rank]`.  
  Loaded lazily on first search focus (`query.onfocus` / `Ctrl K` / `⌘ K`) or post-paint idle (`requestIdleCallback`), keeping Ranks 51–1000 absent from initial critical-path JS while ensuring `Ctrl K` always searches all 1,000 tools.

- **Deterministic Search Ranking:** Score matches cleanly without external search libraries by boosting exact `id` match, `id`/word-prefix match, and `1 / Math.log2(rank + 1)` demand weight.

---

## 4. Dual-Format Pure Core & Panel Lifecycle Interface

### 4.1 Dual-Format Pure Core (`core.js`)

In the baseline, `tools.js` uses classic globals plus `if (typeof module !== 'undefined') module.exports = {...}` so `index.html` `<script defer>` and `node --test` both work. To support `file://` classic scripts, Node `require()`, AND HTTP dynamic `import()` without `SyntaxError: Unexpected token 'export'` (in classic `<script>`) or empty `{}` module namespaces (in ESM `import()`), pure cores MUST follow one of two supported patterns:

1. **UMD-lite IIFE (zero-build compatible):**
   ```js
   (function (root, factory) {
     if (typeof module === 'object' && module.exports) {
       module.exports = factory();
     } else {
       root.MMT = root.MMT || {};
       Object.assign(root.MMT, factory());
     }
   }(typeof globalThis !== 'undefined' ? globalThis : this, function () {
     function wordStats(text) { /* pure logic */ }
     return { wordStats };
   }));
   ```
2. **Build-wrapped ESM (for HTTP production builds):** Author pure `export function ...` ES modules for HTTP `import()` and Node ESM tests, and wrap them at build time into classic scripts for the `file://` bundle.

**Pure-Core Boundary Rules:**
- Accept validated primitives or `TypedArray`s; return deterministic values or throw explicit recovery `Error`s.
- Zero access to `document`, `window`, `localStorage`, `fetch`, `XMLHttpRequest`, or `WebSocket`.

### 4.2 Panel Lifecycle Interface (`panel.js`)

Existing `workspace.js` registers panels via:

```js
toolPanels[id] = {
  template: 'text' | 'numbers' | 'color' | 'image',
  setup(id) {
    // ... bind workspace DOM inside #workspace ...
    return cleanup; // optional () => void
  }
};
```

New lazy-loaded HTTP modules and refactored panels extend this compatibly via a `mount(workspaceEl, ctx)` entrypoint:

```js
export function mount(workspaceEl, ctx) {
  // ctx = { id, noticeEl, field, copyResult, showValues, signal }
  // Setup event listeners with { signal: ctx.signal }
  return function cleanup() {
    // Abort pending tasks, revoke blob URLs, zero canvases, terminate workers
  };
}
```

### 4.3 Mandatory Lifecycle & Security Invariants

1. **Cancellation & Stale Result Protection:** Every panel with async work (`FileReader`, canvas `toBlob`, Web Worker) MUST track a monotonic `version++` token (as in `images.js`) AND listen to an `AbortController` `signal` aborted by `cleanup()` on navigation, reset, or input change.
2. **Memory Release:** On clear, error replacement, or `cleanup()`:
   - Call `URL.revokeObjectURL(url)` for every created blob URL.
   - Set `canvas.width = canvas.height = 0` in a `finally` block (as in `images.js`).
   - Call `worker.terminate()` on navigation or hard timeout.
3. **Heterogeneous-Tool Bounds:**
   - *ReDoS / CPU runaway:* Run regex, parser, or crypto operations exceeding ~50 ms in a dedicated Web Worker with a hard timeout invoking `worker.terminate()`.
   - *Untrusted text / SVG / HTML:* Render plain text strictly via `.textContent` or `.value`. SVG/HTML tools MUST sanitize with `DOMParser` allowlisting (stripping `<script>`, `on*` attributes, `<foreignObject>`, and external `<use href>`) or render inside sandboxed `<img src="blob:">`. Never inject untrusted markup into `innerHTML`.
   - *Archives / JSON / CSV:* Enforce pre-allocation decompression-ratio and max-output-byte bounds before expanding payloads into memory.

---

## 5. CSP Header & Meta Contract

Machine-readable policy definition: [docs/contracts/csp-policy.json](./contracts/csp-policy.json).

| Context | Mechanism | Effective Policy | Notes |
| --- | --- | --- | --- |
| `file://` local checkout & `index.html` fallback | `<meta http-equiv="Content-Security-Policy">` + `<meta name="referrer" content="no-referrer">` | `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' blob:; connect-src 'none'; base-uri 'none'; form-action 'none'` | `<meta>` cannot enforce `frame-ancestors`. |
| Cloudflare Pages HTTP (`/*`, `/index.html`, `/tools/*`) | `_headers` HTTP response headers | Adds `worker-src 'self'` and `frame-ancestors 'none'` to the CSP above, plus `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()` | A configured host permits connections only to its own [robots.txt path](seo.md). Framing stays blocked and workers remain same-origin. |
| WASM tool route *(ADR-gated only)* | Route-specific `_headers` rule | `script-src 'self' 'wasm-unsafe-eval'` while keeping `connect-src 'none'` and `frame-ancestors 'none'` | Never enabled on the hub or standard JS tools. |
| Service Worker *(ADR-gated only)* | `/sw.js` HTTP response header only | `default-src 'none'; script-src 'self'; connect-src 'self'` on `/sw.js` | The document policy is independent of service workers. |

**Hard Prohibitions:** `'unsafe-inline'`, `'unsafe-eval'`, wildcard `*`, and external HTTP/HTTPS origins are forbidden across all policies. Note that GitHub Pages does not support custom HTTP response headers, so `frame-ancestors 'none'` cannot be enforced on GitHub Pages mirrors (Cloudflare Pages is the designated header-capable host).

---

## 6. `localStorage` Namespace & `mmt.favorites` Preservation Fix

All storage keys MUST stay under the `mmt.` prefix and remain wrapped in `try/catch` (`app.js` `preference()` / `savePreference()`):

- `mmt.favorites`: comma-separated tool ID slugs
- `mmt.theme`: `'dark' | 'light'`
- `mmt.layout`: `'grid' | 'list'`

### Required Fix for Sharded Catalogs (`app.js` lines 81–82)

In the 12-tool baseline, `app.js` initializes favorites with:

```js
const storedIds = (preference('favorites') || '').split(',');
const saved = new Set(catalog.map(tool => tool.id).filter(id => storedIds.includes(id)));
```

**Why this breaks with shards:** When only Tier 0 (Ranks 1–50) is loaded at startup, any favorited tool in Tiers 1–3 (Ranks 51–1000) is absent from `catalog`, causing `saved` to omit it and `savePreference('favorites', [...saved].join(','))` to **permanently erase** the user's favorited tools on the next toggle.

**Contractual Fix:** Validate stored IDs strictly by slug syntax rather than against the currently loaded shard:

```js
const validId = /^[a-z0-9-]+$/;
const storedIds = (preference('favorites') || '').split(',').filter(id => validId.test(id));
const saved = new Set(storedIds);
```

- Unloaded valid IDs remain in `saved` across all reads and writes.
- Directory "Favorites" view resolves loaded tools immediately and triggers loading of any needed tier shards (or search index metadata) for remaining `saved` IDs not yet in the DOM.
- **Privacy Invariant:** `localStorage` MUST store bounded UI preferences only—never tool inputs, outputs, error messages, or user filenames.

---

## 7. Dual-Mode URL Routing & CLS-Free Boot Contract

### 7.1 Dual Execution Modes

1. **`file://` Local-Disk Mode:**
   - Entry: `index.html` using classic `<script defer>` tags and `#/<id>` hash routes (`index.html#/json`).
   - Constraints: Relative asset paths only; **no** dynamic `import()`, **no** `new Worker()`, and **no** root-relative `/tools/<id>/` navigation links.
2. **HTTP / CDN Production Mode (Cloudflare Pages):**
   - Entry: Crawlable static MPA routes at `/tools/<id>/index.html` (and directory links `<a href="/tools/<id>/">`), `rel="canonical"`, `WebApplication` JSON-LD metadata, and rank-prioritized `sitemap.xml`.
   - Redirects/Fallback: Optional `#/<id>` compatibility redirect or handler in the hub shell so legacy bookmarks continue to work.
   - **URL Privacy Invariant:** Links and routes carry only the tool ID (`<id>`). User text, files, or options MUST NEVER appear in URL paths, query strings, or hash fragments.

### 7.2 CLS-Free Boot Contract (`/tools/<id>/index.html`)

To eliminate Cumulative Layout Shift (`CLS <= 0.1`, targeting `0.00`) when opening a static `/tools/<id>/` page directly:

1. Static tool HTML sets `<html lang="en" data-tool="<id>">` (and/or `<meta name="mmt-tool" content="<id>">`) in the document head.
2. Static tool HTML renders `<section id="directory" hidden>` and `<section id="editor">` (without `hidden`), and sets `class="editing"` on `<body>` in the static markup itself—never waiting for deferred JS to toggle visibility after first paint.
3. Hub/boot JS reads `document.documentElement.dataset.tool` (before falling back to `location.hash`) synchronously during initialization, mounts the tool into `#workspace` (which reserves min-height matching the template), and leaves `#directory` hidden unless the user clicks `#back` (`All tools`).

---

## 8. Git & Multi-Assistant Handoff Protocol

All cross-boundary changes between ChatGPT (frontend owner) and architecture/build maintainers MUST follow [CONTRIBUTING.md](../CONTRIBUTING.md) and [AGENTS.md](../AGENTS.md):

1. **Pre-flight Baseline Check:**
   ```sh
   git status --short --branch
   git fetch origin
   git rev-parse HEAD
   git log -1 --oneline origin/main
   ```
2. **Branch Isolation (Single Writer per Area):**
   - Create a dedicated task branch from `origin/main` (e.g., `git switch --no-track -c feat/catalog-shards origin/main`), or use separate git worktrees when two assistants work concurrently.
   - Never mix frontend edits (`app.js`, `index.html`, `workspace.js`) and contract/schema changes in an uncoordinated commit; update `docs/contracts/*` first via PR, then integrate frontend adoption against the tagged schema version.
3. **Verification Gate Before Handoff:**
   - Run `node --test` (must pass both `tests/tools.test.js` and `tests/contract.test.js`).
   - Verify browser behavior against [docs/engineering.md#review-a-tool](./engineering.md#review-a-tool) (zero network requests after load, `CLS <= 0.1`, `mmt.favorites` preservation across Tier 0–3, `file://` checkout launch).
4. **Required Handoff Block (per [CONTRIBUTING.md](../CONTRIBUTING.md#hand-off-the-work)):**
   ```text
   Task and status    [issue or contract version, planned / in progress / ready for review]
   Where to resume    [branch, full commit ID, shared or local, uncommitted files]
   Changes            [files, schema/interface changes, decision and why]
   Verification       [node --test output, browser checks, untested cases]
   Open questions     [blocker or ADR needed, owner]
   Next action        [one concrete step, owner and expected result]
   ```
