# MMT AI Harness & Software Factory Walkthrough

**Audience:** Contributors and AI-assisted builders adding or reviewing MMT microtools.  
**Prerequisites:** Node.js `>= 22`, zero external npm runtime dependencies.  
**Related Guides:** [`docs/ai-harness-token-budget.md`](./ai-harness-token-budget.md) · [`docs/architecture.md`](./architecture.md) · [`docs/research-traffic-monetization.md`](./research-traffic-monetization.md) · [`docs/engineering.md`](./engineering.md) · [`AGENTS.md`](../AGENTS.md) · [`CONTRIBUTING.md`](../CONTRIBUTING.md)

---

## Why MMT Uses an Agent Harness

At 12 tools, a single developer or AI chat session could hold the entire codebase in working memory. Scaling toward 1,000 offline browser tools breaks that workflow in three predictable ways:

1. **Context rot & lost-in-the-middle errors:** Stuffing dozens of tool implementations into one prompt degrades recall in the middle of the context window, causing subtle regressions (for example, omitting `URL.revokeObjectURL()` or breaking `mmt.favorites` for unloaded tools).
2. **Monolith merge collisions:** Putting every tool inside root `tools.js` or `workspace.js` forces concurrent writers onto the same files and inflates every page load past the `40 KiB` JS budget.
3. **Wasted tokens on repetitive plumbing:** Asking an LLM to invent boilerplate `meta.json` schemas, UMD wrappers, catalog shards, and `sitemap.xml` per tool burns tokens on work that deterministic Node scripts do faster and with zero syntax drift.

MMT's harness solves this by pairing **deterministic scaffolding, sharding, and validation scripts** (`scripts/`) with **cache-friendly, isolated AI worker and judge prompts** (`scripts/harness.mjs`), guided by the economics modeled in [`docs/ai-harness-token-budget.md`](./ai-harness-token-budget.md).

---

## Multi-Shard Catalog Architecture at a Glance

MMT scales cleanly across ranked tiers on top of the 12-tool baseline (**1,000/1,000 tools complete**: Tier 0 `50/50` + Tier 1 `200/200` + Tier 2 `350/350` + Tier 3 `400/400`):

- **1,000 tools across 8 categories** (contiguous ranks `1..1000`: Tier 0 `1..50`, Tier 1 `51..250`, Tier 2 `251..600`, Tier 3 `601..1000`): `Text`, `Developer`, `Images`, `Converters`, `Calculators`, `Security & Crypto`, `Time & Date`, and `Data & Web`.
- **Per-tool self-contained units (`tools/<cat-slug>/<id>/`):** Each tool owns its `meta.json`, pure `core.js` (UMD-lite IIFE), `core.test.js` (`node:test`), optional `panel.js` / `panel.css` (for `custom` or specialized UIs such as `image-convert`), and optional `<id>.worker.js` (for CPU-heavy or ReDoS-prone tasks like `regex`).
- **Deterministic Hybrid Software Factory (`scripts/factories/`):** High-volume tool batches (`wave4-*.mjs`, `wave5-*.mjs`, `wave6-*.mjs`) compile declarative specs + reusable zero-dependency pure-JS engines into standalone, byte-for-byte deterministic tool directories under `tools/<cat-slug>/<id>/`, cutting LLM token burn while preserving per-tool isolation and full unit test coverage.
- **Dual-mode delivery (`file://` + static MPA `dist/`):**
  - **Local checkout (`index.html`):** Opens directly over `file://` with zero build step using committed `shards/tier-0.js`, lazy sub-sharded tiers (`shards/tier-1.js`, `shards/tier-2-1.js`, `shards/tier-2-2.js`, `shards/tier-3-1.js`, `shards/tier-3-2.js`, `shards/tier-3-3.js`, each `<= 64 KiB`), partitioned search index (`shards/search-index.js`, `shards/search-index-2.js`, `shards/search-index-3.js`, each `<= 48 KiB`), and `catalog/manifest.json` via classic `<script>` loading (no `fetch()`).
  - **Production build (`dist/`):** `node scripts/build.mjs` emits 1,009 static HTML routes (`dist/index.html` capped at 50 Tier-0 SSR cards + multi-shard `#load-more`, 8 `dist/categories/<slug>/index.html` capped at 40 SSR cards + `#load-more` for large categories, 1,000 `dist/tools/<id>/index.html`), `dist/sitemap.xml` ordered by ascending rank, `dist/robots.txt`, and Cloudflare Pages `dist/_headers`.
- **Zero-network privacy & $0-budget sustainability:** Disk and preview pages enforce `connect-src 'none'` (see the [hosted robots.txt exception](seo.md)) and `<meta name="referrer" content="no-referrer">`; `dist/_headers` adds `frame-ancestors 'none'` and `worker-src 'self'` per [`docs/contracts/csp-policy.json`](./contracts/csp-policy.json). Cold loads stay within **`<= 40 KiB` (`40,960 B`) JS** and **`<= 100 KiB` (`102,400 B`) total** per route (`styles.css <= 20 KiB`, `icons.js <= 3.5 KiB`). An unobtrusive outbound **Support MMT** link (`https://github.com/nirmal-chhetri/MMT#support`, see [Support MMT](../README.md#support)) provides $0-cost sponsorship with zero tracking pixels or third-party scripts.

---

## Step 1: Orient with the Repo Map (`<= 1,500` Tokens)

Instead of pasting dozens of source files into an AI session, start every session by generating a compact structural index:

```sh
node scripts/harness.mjs repomap
```

`scripts/harness.mjs` inspects `tools/*/*/meta.json` and emits a structured summary (~**588 tokens** across 1,000 tools in tiered summary mode, staying well under the hard **`1,500`-token cap**):

- Root shell files (`index.html`, `styles.css`, `icons.js`, `app.js`, `workspace.js`, `images.js`, `mark.svg`, `fonts/*`)
- Machine-readable contracts ([`docs/contracts/catalog-manifest.schema.json`](./contracts/catalog-manifest.schema.json), [`docs/contracts/csp-policy.json`](./contracts/csp-policy.json))
- Engineering docs and build/QA scripts
- Every tool's `id#rank[template:flags]` grouped by category (where flags `c`/`p`/`s`/`w`/`i` track `core.js`, `panel.js`, `panel.css`, `workspace.js`, and `images.js`)

**Why `<= 1,500` tokens matters:** Keeping the Repo Map compact leaves the model's attention budget free for the single tool you are actually building or reviewing, avoiding lost-in-the-middle degradation while still showing where shared contracts and golden exemplars live.

---

## Step 2: Build Prefix-Cached Context Packs (`worker` vs `judge`)

MMT separates **who writes the tool** (`worker`) from **who verifies it** (`judge`), and structures prompts so the stable prefix can be cached across batched tool runs:

```sh
# 1. Worker context pack (for implementing or refining a tool)
node scripts/harness.mjs context-pack --tool words --role worker

# 2. Fresh-context Judge pack (for independent read-only review)
node scripts/harness.mjs context-pack --tool json --role judge
```

Each context pack splits output into two sections:

1. **Cacheable Prefix (`=== CACHEABLE PREFIX ===`):**
   - [`AGENTS.md`](../AGENTS.md) rules
   - Pure-core, byte-limit, XSS, and `cleanup()` contract summary
   - The `repomap`
   - Golden exemplar [`tools/text/words/core.js`](../tools/text/words/core.js) and [`tools/text/words/core.test.js`](../tools/text/words/core.test.js)
2. **Dynamic Brief (`=== DYNAMIC BRIEF ===`):**
   - Role-specific instructions (`worker` implements inside `tools/<cat-slug>/<id>/`; `judge` performs a read-only audit against [`docs/engineering.md#review-a-tool`](./engineering.md#review-a-tool), `connect-src 'none'`, `<b>sample</b>` XSS safety, and `maxInputBytes`)
   - Only that target tool's files (`meta.json`, `core.js`, `core.test.js`, and any `panel.js` / `panel.css` / `<id>.worker.js`)

### Prompt-Prefix Caching & Token Economics (`0.3375x`)

As detailed in [`docs/ai-harness-token-budget.md`](./ai-harness-token-budget.md#21-explicit-modeling-assumptions), running tools in batched waves within provider cache TTLs gives an effective input multiplier of **`0.3375x`** (`75%` cache read at `0.10x` + `5%` cache write at `1.25x` + `20%` uncached dynamic input at `1.00x`).

Measured directly on this repository with `scripts/harness.mjs`:

| Context Pack | Prefix Tokens | Dynamic Tokens | Raw Total | Wave-Cached (`0.3375x`) | Warm Cache Read (`0.10x` prefix + dynamic) |
| --- | ---: | ---: | ---: | ---: | ---: |
| `words` (`--role worker`) | 1,920 | 880 | 2,800 | **945** | 1,072 |
| `json` (`--role judge`) | 1,920 | 1,016 | 2,936 | **991** | 1,208 |

Across a full 1,000-tool catalog, the architecture in [`docs/ai-harness-token-budget.md`](./ai-harness-token-budget.md#24-sensitivity-comparison-three-architectural-approaches-expected-scenario) cuts total raw tokens from **316.23M** (naive uncached monolith) to **133.73M** (cached spec-driven factory, **41.34M** cache-adjusted input) or **102.52M** (hybrid deterministic Tier A + agentic Tiers B/C, **31.69M** cache-adjusted input).

---

## Step 3: Scaffold a New Tool Deterministically

Before asking an assistant (or writing code by hand), freeze the brief using [`CONTRIBUTING.md`](../CONTRIBUTING.md#write-a-brief) and generate the tool directory deterministically (single-line form works identically in Windows PowerShell 5.1, bash, and zsh):

```sh
node scripts/scaffold-tool.mjs --id <id> --name "<Name>" --category "<Category>" --rank <N> --template <text|numbers|color|image|file|custom>
```

Useful optional flags supported by [`scripts/scaffold-tool.mjs`](../scripts/scaffold-tool.mjs):

- `--icon <icon>` — defaults by category (`type`, `code`, `image`, `swap`, `percent`, `lock`, `clock`, `table`)
- `--description "<desc>"` and `--tags "<tags>"`
- `--max-input-bytes <N>` — defaults to `12000000` for `image`, `1024` for `numbers`/`color`, `200000` otherwise
- `--worker` — generates `tools/<cat-slug>/<id>/<id>.worker.js` and wires `meta.json.worker`
- `--force` — overwrites an existing tool folder

### The Golden Exemplar Pattern (`tools/text/words/`)

Follow [`tools/text/words/core.js`](../tools/text/words/core.js) and [`tools/text/words/core.test.js`](../tools/text/words/core.test.js) when implementing `core.js`:

1. **Dual-environment UMD-lite IIFE:** Exports via `module.exports` in Node (`node --test`) and attaches `root.MMT.cores['<id>']` in the browser (both `file://` `<script>` and HTTP MPA).
2. **Zero DOM, storage, or network:** `core.js` accepts primitives or typed arrays and returns plain values or throws actionable recovery `Error`s.
3. **UTF-8 byte-limit guard:** Check `new TextEncoder().encode(input).length > maxInputBytes` early and test exact ASCII and multi-byte UTF-8 boundary cases (e.g., 4-byte emoji) in `core.test.js`.
4. **Template vs. custom panels:**
   - Standard `text`, `numbers`, `color`, and `image` tools export `panelConfig` from `core.js` and reuse shared templates in [`workspace.js`](../workspace.js) / [`images.js`](../images.js) (`meta.json.module` points to `./tools/<cat-slug>/<id>/core.js`).
   - `custom` tools (or specialized `image` panels like `image-convert`) add `panel.js` exporting `window.MMT.panels['<id>'] = { template, mount(workspaceEl, ctx) { ... return cleanup; } }` (`meta.json.module` points to `./tools/<cat-slug>/<id>/panel.js`).
   - Optional tool-specific CSS belongs in `panel.css` so shared `styles.css` stays `<= 20 KiB`.

---

## Step 4: Run the Automated Verification Loop

Every tool change passes through six deterministic verification stages before handoff:

### 1. Fast Unit & Contract Tests (`node --test`)

```sh
# Test a single tool while iterating
node --test tools/<cat-slug>/<id>/core.test.js

# Run the full suite (tests/tools.test.js, tests/contract.test.js, and all 1,000 core.test.js files)
node --test
```

`node --test` automatically skips `dist/` when `build.mjs` runs because `build.mjs` never copies `*.test.js` into `dist/`.

### 2. Build Shards, Manifest & Production MPA (`scripts/build.mjs`)

```sh
node scripts/build.mjs
```

Optionally override URLs for forks or staging environments:

```sh
node scripts/build.mjs --base-url https://tools.example --sponsor-url https://github.com/nirmal-chhetri/MMT#support
```

This updates committed `catalog/manifest.json`, auto-sub-sharded `shards/tier-*.js`, and partitioned `shards/search-index*.js` (so `file://` [`index.html`](../index.html) works immediately from a fresh clone) and rebuilds the gitignored `dist/` MPA output (`_headers`, `sitemap.xml`, `robots.txt`, hub, category pages, and tool pages).

### 3. Preview Locally with Exact CSP & Cache Headers (`scripts/serve.mjs`)

```sh
node scripts/serve.mjs
```

Serves `dist/` on `http://127.0.0.1:8788/` (override with `--port` / `--host` / `--dir`) applying the exact Cloudflare Pages `_headers` rules (`Content-Security-Policy`, `frame-ancestors 'none'`, `Cache-Control`), `308` directory trailing-slash canonicalization, and path-traversal guards.

### 4. Validate Schema, CSP, Privacy Lint & Byte Budgets (`scripts/validate-catalog.mjs`)

```sh
node scripts/validate-catalog.mjs --require-dist --strict-ranks
```

Validation enforces:

- [`docs/contracts/catalog-manifest.schema.json`](./contracts/catalog-manifest.schema.json) conformance, freshness vs. `tools/*/*/meta.json`, reserved category-slug protection, and unique/contiguous ranks
- VM execution check of all tier shards (`MMT_CATALOG` / `MMT_SHARDS` + `MMT_TOOL_ASSETS`) and partitioned search index (`MMT_SEARCH_INDEX` / `MMT_SEARCH_PARTS`)
- Static privacy/XSS lint across `icons.js`, `app.js`, `workspace.js`, `images.js`, `tools.js`, and `tools/*/*/*.js` with regex- and template-literal-aware comment stripping
- Matching CSP `<meta>`, `no-referrer`, `<noscript>`, and valid JSON-LD (`WebSite` / `CollectionPage` / `WebApplication`) across `dist/**/index.html`
- Cloudflare Pages `dist/_headers` verification (single-`*` splat limit, `<= 100` rules, `<= 2,000` chars/line, no duplicate `Cache-Control` concatenation), `dist/robots.txt`, and rank-ordered `dist/sitemap.xml`
- Per-route cold-load caps (`<= 40 KiB` JS including declared Web Workers, `<= 100 KiB` total, `styles.css <= 20 KiB`, `icons.js <= 3.5 KiB`)

### 5. Headless Browser Privacy & Runtime Verification (`scripts/verify-browser.mjs`)

```sh
node scripts/verify-browser.mjs
```

Exercises both HTTP (`dist/` via `scripts/lib/static-server.mjs` on `127.0.0.1`) and `file://` (`index.html`) in local Microsoft Edge, Google Chrome, or Chromium via CDP across all catalog tools, checking:

- Zero external requests ever, and zero post-ready network requests during input, calculation, error recovery, export, and clear (including persistent Web Worker reuse on `/tools/regex/`)
- Zero CSP violations or console errors
- `CLS <= 0.1` and zero horizontal overflow at `360x800` mobile viewport across every tool route
- Safe text/SVG/Markdown handling (`---`, `<b>sample</b>`, and `<svg onload="...">`)
- `mmt.favorites` preserves valid unloaded tool IDs across star/unstar toggles

### 6. Harness Status, Token-Budget Report & CI (`.github/workflows/ci.yml`)

```sh
node scripts/harness.mjs report
```

Prints tool/test/panel/worker counts, Repo Map token usage (automatically summarizing Tiers 1–3 if the full listing would exceed `1,500` tokens), a live `context-pack` token comparison (`raw` vs `0.3375x` cache-adjusted vs `warm-read`), validation route byte peaks (`max JS` and `max total`), and the 1,000-tool budget model summary.

GitHub Actions (`.github/workflows/ci.yml`) runs this exact build, shard-freshness drift gate, unit/contract test suite, validator, harness report, and headless CDP verification across `ubuntu-latest` (Node 22 & 24) and `windows-latest` (Node 24).

---

## Step 5: Independent Review & Handoff

Once all deterministic checks pass:

1. Start a **fresh context** with `node scripts/harness.mjs context-pack --tool <id> --role judge` so evaluation is free of implementation bias.
2. Audit `git diff` and raw command outputs against [`docs/engineering.md#review-a-tool`](./engineering.md#review-a-tool) and [`docs/engineering.md#define-the-privacy-boundary`](./engineering.md#define-the-privacy-boundary).
3. Emit the 6-field handoff block from [`CONTRIBUTING.md#hand-off-the-work`](../CONTRIBUTING.md#hand-off-the-work) stating exact files touched, verification commands run, and any remaining gaps.
