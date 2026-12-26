# MMT AI Agent Harness, Software Factory Guide & 1,000-Tool Token Budget

**Scope:** Non-frontend engineering learning guide and build-time token budget for scaling MMT from its 12-tool baseline to 1,000 privacy-first, offline-capable microtools.  
**Repository Baseline:** `AGENTS.md`, `CONTRIBUTING.md`, [`docs/engineering.md`](./engineering.md), [`tools.js`](../tools.js), [`tests/tools.test.js`](../tests/tools.test.js) (8/8 passing on `node --test`).  
**Cross-References:** [`docs/architecture.md`](./architecture.md) · [`docs/frontend-integration-contract.md`](./frontend-integration-contract.md) · [`../AGENTS.md`](../AGENTS.md) · [`../CONTRIBUTING.md`](../CONTRIBUTING.md)

---

## Executive Summary

Scaling MMT from 12 tools to 1,000 tools is both a **browser systems problem** (staying fast and offline under strict `connect-src 'none'` privacy) and a **production AI engineering problem**: a single unassisted AI chat session cannot reliably build, test, and integrate 1,000 tools without suffering **context rot**, breaking existing tools, or burning tokens on repeated rework.

1. **Part 1 (Learning Guide & Software Factory):** Defines the 11 core production AI-harness concepts grounded directly in MMT's repository rules ([`../AGENTS.md`](../AGENTS.md), [`../CONTRIBUTING.md`](../CONTRIBUTING.md)) and primary engineering literature, then provides a concrete 5-stage MMT tool-factory loop, copy-pasteable templates, and a playbook for transferring these patterns to future production systems.
2. **Part 2 (Transparent 1,000-Tool Token Budget):** Itemizes the **one-time build-time** token cost across 500 Tier A (simple pure/config), 350 Tier B (medium parser/SVG/multi-option), and 150 Tier C (complex Worker/Canvas/binary) tools plus shared platform tooling:
   - **Cached Spec-Driven Factory (Expected):** **122,500,000 raw input tokens** (**41,343,750** cache-adjusted billing-equivalent input tokens) + **11,225,000 output tokens** = **133,725,000 raw tokens** total (Low: **86,825,000**; High: **217,750,000**).
   - **Hybrid Deterministic Tier A + Agentic Tiers B/C (Expected):** **93,900,000 raw input** (**31,691,250** cache-adjusted input) + **8,615,000 output** = **102,515,000 raw tokens**—a **~74.8% to ~80.6% effective cost reduction** compared to a naive uncached single-agent approach (**316,230,000 raw tokens**), while preserving independent verification.
   - **Runtime cost remains $0:** All tokens are strictly build-time authoring/QA costs; deployed MMT pages make zero AI or network requests after load.

---

## Part 1: AI Agent Harness & Software Factory Learning Guide

### 1.1 Production Vocabulary Mapped to MMT

Modern AI-assisted engineering separates **the model** (stochastic reasoning) from **the harness** (deterministic scaffolding, context curation, sandboxing, and verification). Below are the 11 core production terms and how each maps directly to MMT.

#### 1. Agent Harness
* **Definition:** The deterministic software wrapper around an LLM—comprising initialization scripts, structured task state, tool interfaces, environment reset hooks, and verification checks—that enables reliable, repeatable work across multiple sessions without human babysitting. As Anthropic documents in *"Effective harnesses for long-running agents"* (Nov 2025), raw models suffer from "shift-work amnesia," "premature victory" (declaring done prematurely), and environment decay across context windows unless an **Initializer** creates persistent state (`init.sh`, `feature_list.json`, progress logs, clean Git commit) and each **Coding Agent** shift reads state, builds one slice, verifies it end-to-end, and commits a clean handoff.
* **In MMT:** MMT already has the manual seed of a harness in [`../AGENTS.md`](../AGENTS.md) (rules loaded on session start), [`../CONTRIBUTING.md`](../CONTRIBUTING.md) (brief + handoff protocol), and `node --test` ([`../tests/tools.test.js`](../tests/tools.test.js)). Scaling to 1,000 tools turns this into an automated harness: a tool-status manifest (`todo` / `core_passed` / `panel_passed` / `judged`), per-tool directory scaffolding (`tools/<category>/<id>/`), deterministic `node --test` + Playwright runners, and automated diff/CSP checks.

#### 2. Context Engineering
* **Definition:** Moving beyond static "prompt engineering" to dynamically curating, structuring, and constraining the exact set of tokens entering the model's context window at each step so every token earns its place. Anthropic's *"Effective context engineering for AI agents"* (Sep 2025) frames this around four operations—**Write, Select, Compress, and Isolate**—alongside keeping system prompts at the "right altitude" (specific invariants without brittle step-by-step micro-scripts) and minimizing overlapping tools.
* **In MMT:** Instead of pasting all 12 (or 1,000) tools, `styles.css`, and full docs into every prompt, the harness **selects** only the shared contract summary, 1–2 golden reference files (e.g., [`../tools.js`](../tools.js) and [`../tests/tools.test.js`](../tests/tools.test.js)), and the single target tool brief, while **isolating** browser checks or independent QA into separate agent contexts.

#### 3. Context Rot, Attention Budget, and Lost-in-the-Middle
* **Definition:**
  * **Attention Budget:** Model working memory degrades as total tokens grow, even well before the advertised context limit.
  * **Lost-in-the-Middle:** Liu et al. (*TACL*, 2024) demonstrated a U-shaped accuracy curve—models recall and reason reliably over facts placed at the **beginning** or **end** of long contexts, while accuracy drops sharply for facts buried in the **middle**.
  * **Context Rot:** Hong, Troynikov, and Huber (Chroma Research, Jul 2025) showed across 18 frontier models that increasing input length and semantic distractors causes progressive, non-uniform performance decay even on simple tasks.
* **In MMT:** If you run one long session to implement 50 tools in [`../app.js`](../app.js) and [`../tools.js`](../tools.js), prior tool code and stale terminal logs act as distractors in the middle of the window, causing subtle regressions (e.g., forgetting `URL.revokeObjectURL` or accidentally pruning unloaded favorites). **Mitigation:** Start a fresh context per tool (or small cohesive batch), place immutable rules/contracts at the **top** (and prompt-cached) and the specific tool's acceptance test/diff at the **very end**.

#### 4. Spec-Driven Development Loop
* **Definition:** A disciplined workflow where human or orchestrator intent is frozen into an unambiguous, testable specification **before** code generation: `Brief -> Interface/Schema Contract -> Failing Deterministic Test -> Minimal Implementation -> Verification -> Handoff`.
* **In MMT:** Directly codified in [`../CONTRIBUTING.md#write-a-brief`](../CONTRIBUTING.md#write-a-brief) (`Outcome`, `Example`, `Edge case`, `Scope`, `Acceptance`, `Owner`). For example, before writing code for `units`, the brief specifies *"1.25 kg -> 1,250 g; blank shows prompt, never 0; temperature below `-273.15 °C` throws recovery error."* That synthetic example becomes the deterministic assertion in `node --test` before UI wiring begins.

#### 5. DAG & Milestone Decomposition
* **Definition:** Breaking a large goal into a **Directed Acyclic Graph (DAG)** of small milestones where root nodes lock shared interfaces/contracts and downstream leaf nodes execute independently in parallel without circular dependencies.
* **In MMT:**
  * *Root nodes (serial, done once):* Catalog schema, dual-format UMD/ESM wrapper, CSP policy, and reusable panel templates (`text`, `numbers`, `color`, `image`, `file`).
  * *Parallel branches (1,000 leaves):* Each tool `tools/<category>/<id>/` depends only on the locked contracts, never on sibling tools.
  * *Join node (deterministic):* Automated build script validates all tool manifests, generates ranked catalog shards, `/tools/<id>/` static pages, and `sitemap.xml`.

#### 6. Single-Writer / Disjoint File Ownership
* **Definition:** Assigning exactly one active writer (human or agent) to each file or directory at any point in time, eliminating merge conflicts, silent overwrites, and coordination thrashing.
* **In MMT:** Grounded in [`../AGENTS.md`](../AGENTS.md) (*"name a single writer for each area"*) and [`../CONTRIBUTING.md#start-or-resume-work`](../CONTRIBUTING.md#start-or-resume-work) (*"Give concurrent writers separate branches and separate checkouts or worktrees"*). Today, ChatGPT owns the root frontend files (`index.html`, `app.js`, `workspace.js`, `tools.js`, etc.), while non-frontend architecture and contracts live under `docs/` and `tests/contract.test.js`. At 1,000-tool scale, each tool worker owns **only** `tools/<category>/<id>/*` and never edits a shared monolithic `tools.js` or `app.js`.

#### 7. Tool-Use & Sandboxing
* **Definition:** Giving agents minimal, unambiguous, error-explicit tools (file read/edit, scoped command execution, headless browser inspection) inside restricted execution boundaries (read/write path rules, command allowlists, zero network/secrets exposure) so a mistake cannot corrupt unrelated files or leak real user data.
* **In MMT:** [`../AGENTS.md`](../AGENTS.md) enforces synthetic-only inputs (no real user files, secrets, or PII in prompts/logs/tests) and offline-zero-network testing. In a software factory, coding agents run with path-scoped write guards (only their assigned tool folder) and Playwright/Chromium configured to **fail on any non-local network request** (catching accidental external CDN, font, or beacon leaks).

#### 8. Deterministic vs. Stochastic Pipeline Stages
* **Definition:** Anthropic's *"Building effective agents"* (Dec 2024) draws a sharp line between **workflows** (predefined deterministic code paths) and **agents** (LLM-directed dynamic loops), advising teams to keep everything deterministic that *can* be deterministic and reserve stochastic LLM inference strictly for judgment, synthesis, and non-trivial code generation.
* **In MMT:**

| Pipeline Stage | Best Mechanism | Why |
| --- | --- | --- |
| Scaffolding folder & boilerplate (`core.js`, `core.test.js`) | **Deterministic** CLI script | Zero hallucinated filenames, 100% consistent UMD/ESM header |
| Generating pure logic, edge cases & unit tests (Tier B/C) | **Stochastic** (LLM + test loop) | Requires domain reasoning (e.g., UTF-8 BOM, JSON token preserving) |
| Running `node --test`, schema validation, rank uniqueness, CSP lint | **Deterministic** (`node --test`, JSON schema) | Exact pass/fail oracle with zero token cost |
| Building ranked catalog shards, `/tools/<id>/` HTML, `sitemap.xml` | **Deterministic** build script | 1,000× cheaper and 100% consistent vs. asking an LLM per tool |
| Checking usability, error clarity, and privacy edge cases | **Stochastic** (Fresh-Context Judge + Playwright) | Catches subtle UX/security flaws automated linters miss |

#### 9. Agent-as-Judge / Independent Verification Gate
* **Definition:** Separating the **generator** (coding agent) from the **evaluator** (a fresh-context judge agent armed with deterministic tool outputs), corresponding to Anthropic's *Evaluator-Optimizer* pattern and independent browser QA. Because an agent that just wrote code carries conversational confirmation bias ("premature victory"), an independent judge reads only the brief, the `git diff`, raw command output (`node --test`), and runtime browser evidence—never trusting self-reported "all tests pass."
* **In MMT:** Maps directly to [`./engineering.md#review-a-tool`](./engineering.md#review-a-tool) (Correctness, Network, Data handling, Usability, Compatibility/Speed, Handover). An independent judge verifies that `<b>sample</b>` stays literal text, network logs show 0 requests post-load, `cleanup()` revokes blob URLs/workers, and `tests/tools.test.js` + tool tests actually ran and passed.

#### 10. Repo Maps & Progressive Disclosure
* **Definition:** Providing the agent a compact structural map of the repository (file paths, exported symbols, and signatures—popularized by Aider's Tree-sitter + PageRank Repo Map targeting ~1,024 tokens) and loading full file bodies **just in time** only for the files needed in the current step.
* **In MMT:** At 1,000 tools (~3,000+ files), passing full files into context is impossible. Instead, the harness passes a ~1,000–1,500 token **Repo Map** (`docs/contracts/*` paths, shared panel templates, helper signatures) plus progressive disclosure: only the target tool's 1-page brief and 1 reference exemplar are loaded during generation.

#### 11. Structured Handoffs
* **Definition:** A machine- and human-readable state record emitted whenever work pauses, transfers between agents, or crosses a human review gate, ensuring the next actor can resume deterministically without access to the prior private chat.
* **In MMT:** [`../CONTRIBUTING.md#hand-off-the-work`](../CONTRIBUTING.md#hand-off-the-work) defines MMT's canonical 6-field handoff (`Task and status`, `Where to resume`, `Changes`, `Verification`, `Open questions`, `Next action`), while [`../AGENTS.md`](../AGENTS.md) mandates inspecting `git diff`, listing exact checks passed/failed, and distinguishing local changes from published work.

---

### 1.2 Concrete MMT Software Factory Workflow (5 Stages)

Here is the repeatable, end-to-end pipeline for building any new MMT tool—operable manually today with AI assistants, or automated via a runner script as the catalog scales toward 1,000 tools:

```text
[1. Brief & Contract Pinning]  (Human / Spec Agent)
   └─ Output: 6-line CONTRIBUTING.md brief + synthetic I/O examples + rank/category + tier
        │
        ▼
[2. Pure Core + Unit Tests]    (Worker Agent — scoped to core.js + core.test.js)
   └─ Loop: Write UMD-lite/ESM pure core -> run `node --test` -> fix until 100% green
        │   (Zero DOM, zero localStorage, zero fetch/XHR; explicit bounds & recovery Errors)
        ▼
[3. Panel Adapter]             (Worker Agent — scoped to panel.js / template binding)
   └─ Bind core to generic template (or custom panel) + AbortController/version + cleanup()
        │
        ▼
[4. Deterministic + Headless Browser Gate]  (Zero-LLM Scripts + Playwright/CDP)
   ├─ `node --test` (unit + contract schema + rank uniqueness + bundle byte ceiling)
   └─ Playwright offline/CSP check: block external origins (fail on any request),
      test `<b>sample</b>` XSS, test 320px/200% zoom, measure CLS <= 0.1 & input < 100ms
        │
        ▼
[5. Fresh-Context Agent-as-Judge]  (Clean session — read-only + diff/output inspection)
   └─ Verifies git diff + raw test/Playwright logs against docs/engineering.md checklist
        │   ├─ PASS -> Deterministic build regenerates catalog shards + /tools/<id>/ + sitemap
        │   └─ FAIL -> Returns actionable defects to Stage 2/3 (max 2 retries before human triage)
```

#### Why `pure core -> node --test -> panel adapter -> Playwright/CDP -> fresh judge` Works So Well for MMT
1. **Fast, cheap oracle first:** Pure math/text/parser bugs are caught in `<200 ms` by `node --test` (baseline [`../tests/tools.test.js`](../tests/tools.test.js) runs 8 tests in ~190 ms) without spinning up a browser or burning visual/DOM tokens.
2. **Enforces MMT's privacy & memory architecture by construction:** Because Stage 2 (`core.js`) has no access to `window`, `document`, `fetch`, or `localStorage`, business logic stays pure and portable across `file://` and HTTP builds.
3. **Eliminates silent UI/privacy regressions:** Stage 4's headless Playwright/CDP check programmatically catches what pure unit tests cannot—attempted network beacons blocked by CSP, layout shifts (`CLS > 0.1`), `innerHTML` injection of `<b>sample</b>`, or leaked `blob:` URLs.

---

### 1.3 Reusable Templates for MMT & Future Production Systems

#### Template A: MMT Tool Factory Worker Prompt (Adapts `../CONTRIBUTING.md`)
Use this in a fresh session (or automated runner) for each tool or small batch:

```text
Read AGENTS.md, docs/engineering.md, and docs/frontend-integration-contract.md.
Mode: implement
Task: Build tool `<id>` (<Tool Name>, Category: <Category>, Rank: <N>, Tier: <A|B|C>).
Brief:
  Outcome: <who does what>
  Example: <synthetic input> -> <exact expected output>
  Edge case: <empty / malformed / oversized input -> exact recovery message>
  Bounds: <maxInputBytes / maxDimensions / timeout ms>
Starting point: branch `<branch>`, commit `<sha>`.
Owned files (ONLY edit these):
  - tools/<category>/<id>/core.js
  - tools/<category>/<id>/core.test.js
  - tools/<category>/<id>/panel.js (or manifest config if using shared template)
  - tools/<category>/<id>/meta.json
Prohibitions: Do NOT edit index.html, app.js, tools.js, styles.css, or sibling tools.
Requirements:
  1. Pure core uses the dual-format UMD-lite/ESM export pattern (zero DOM/storage/network).
  2. Panel implements cleanup() revoking any blob URLs, zeroing canvases, and aborting async work.
  3. Render untrusted text via textContent/value only (never innerHTML).
Checks to run and report raw output:
  - node --test tools/<category>/<id>/core.test.js
  - node --test tests/contract.test.js
  - git status --short
End with the 6-field handoff block from CONTRIBUTING.md.
```

#### Template B: Fresh-Context Agent-as-Judge Prompt
Launch in a **brand-new context** after Stage 4 completes:

```text
Mode: review only (DO NOT edit any files).
Inspect the Brief, `git diff`, `tools/<category>/<id>/*`, and the raw outputs of `node --test` and Playwright checks.
Evaluate strictly against docs/engineering.md (#review-a-tool) and AGENTS.md:
1. Correctness: Does core.test.js verify the exact brief example, boundary, and failure error?
2. Privacy & Security: Zero network requests after load? Zero input/output in URLs, logs, or storage? `<b>sample</b>` safe?
3. Resource Lifecycle: Are input limits enforced early and cleanup() handlers complete?
4. Scope & Integrity: Only owned files touched? Pre-existing baseline tests (`node --test tests/tools.test.js`) untouched and passing?
5. Budget: Does the tool bundle fit its route JS budget (<= 40 KiB total route JS unless ADR-approved)?
Emit PASS or FAIL with exact file:line citations and observed command outputs.
```

#### Template C: Applying These Patterns Beyond MMT (Future Production Systems)
The same harness principles generalize directly to backend APIs, data pipelines, and SaaS apps:
1. **Replace "pure `core.js` + `node --test`" with "pure domain logic + fast unit oracle":** Isolate business rules from HTTP/DB/queue adapters so 80% of verification runs in milliseconds without containers.
2. **Keep a single-writer module boundary:** Structure services as vertical feature slices (`features/<name>/`) with locked shared contracts (`openapi.yaml` / JSON Schemas) so parallel AI agents never fight over central router/barrel files.
3. **Cache the immutable system + contract prefix:** Group tasks sharing the same schemas and coding standards into sequential/batched waves within the provider's cache TTL (e.g., 5 minutes) to cut input costs by up to 90% on cache-read tokens.
4. **Never skip the deterministic build + fresh-context judge:** Use scripts for registries, migrations, and sitemaps; reserve fresh-context judge sessions for security invariants, diff auditing, and integration verification.

---

## Part 2: Transparent, Itemized Token-Budget Estimate for 1,000 Tools

### 2.1 Explicit Modeling Assumptions

1. **Tool Portfolio Distribution (1,000 Tools Total):**
   - **Tier A — Simple Pure / Config-Driven Tools (500 tools, 50%):** Single-pass arithmetic, unit conversions, case/line/text transforms, simple encoders, calculators (similar to `words`, `case`, `lines`, `base64`, `url`, `percent`, `discount` in [`../tools.js`](../tools.js)). Usually bind to an existing shared panel template (`text`, `numbers`, `color`).
   - **Tier B — Medium Multi-Option / Parser / SVG / Data Tools (350 tools, 35%):** Stateful parsers, formatters, validators, regex/cron/JWT/CSV/YAML tools, safe SVG tools with `DOMParser` allowlists, custom multi-field panels (similar to `formatJson` and extended `color`).
   - **Tier C — Complex Web Worker / Canvas / Binary / Media Tools (150 tools, 15%):** Client-side raster/PDF/archive/audio/crypto tools requiring `TypedArray`s, Web Workers with `Transferable` buffers, `AbortController`, Canvas memory zeroing, decompression-ratio ("zip bomb") guards, or ADR-gated local WASM (similar to `images.js` and heavier binary tools).
2. **Baseline Context & Multi-Turn Mechanics:**
   - **Shared Cached Prefix Anchor:** ~**8,000 input tokens** per phase session (`AGENTS.md` + `docs/engineering.md` + contract schemas + ~1,200-token Repo Map + 2 golden reference exemplars).
   - **Multi-Turn Replay Included:** Every phase figure represents **total billed raw tokens summed across all API turns** in that phase (including re-sent prefix + growing file/test-stderr turns), not a single-turn idealized count.
   - **Retry / Rework Rates Embedded Across Scenarios:**
     - *Low (Optimistic):* ~1.05× passes (nearly zero test/judge retries; clean template fits).
     - *Expected (Realistic Production):* ~1.20× passes for Tier A, ~1.35× for Tier B, ~1.60× for Tier C (covers realistic edge-case unit-test failures, Playwright layout/XSS fixes, and occasional Judge bounce-backs).
     - *High (Conservative):* ~1.40× for Tier A, ~1.75× for Tier B, ~2.25× for Tier C (tricky browser quirks, strict binary bounds, multiple Judge cycles).
3. **Prompt Caching Assumptions (for the Cached Spec-Driven Factory Baseline):**
   - Based on Anthropic's documented Prompt Caching pricing multipliers (5-minute TTL cache write = `1.25×` base input price; cache read = `0.10×` base input price; uncached suffix = `1.00×` base input price — [Claude Platform Prompt Caching Docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)).
   - When tools are executed in batched category waves within 5-minute TTL windows, we model an input token mix of **75% Cache Read (`0.10×`) + 5% Cache Write (`1.25×`) + 20% Uncached Dynamic Input (`1.00×`)**:
     $$\text{Effective Input Multiplier} = (0.75 \times 0.10) + (0.05 \times 1.25) + (0.20 \times 1.00) = 0.075 + 0.0625 + 0.20 = \mathbf{0.3375\times}$$
   - We report **Raw Tokens** (exact tokens sent/received) alongside **Cache-Adjusted Effective Input Tokens** (`0.3375 × Raw Input`) so both volume and billing impact are completely transparent.
4. **One-Time Shared Platform & Harness Budget:**
   - Covers authoring/testing the architecture contracts, ranked catalog shard builder, `/tools/<id>/` static MPA & `sitemap.xml` generator, Repo Map script, CI schema/CSP/Playwright verification harness, and migrating the 12 existing baseline tools:
     - **Low:** `1,500,000` input + `150,000` output = `1,650,000` raw tokens
     - **Expected:** `3,000,000` input + `300,000` output = `3,300,000` raw tokens
     - **High:** `5,500,000` input + `550,000` output = `6,050,000` raw tokens

---

### 2.2 Itemized Per-Tool Token Breakdown by Complexity Tier

#### Tier A: Simple Pure / Config-Driven Tools (500 Tools)

| Phase | Low Input | Low Output | Expected Input | Expected Output | High Input | High Output |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1. Spec / Brief | 6,000 | 600 | 8,000 | 900 | 12,000 | 1,400 |
| 2. Core + Unit Tests (`node --test`) | 16,000 | 1,600 | 24,000 | 2,400 | 36,000 | 3,600 |
| 3. Panel Adapter (shared template) | 10,000 | 800 | 15,000 | 1,200 | 24,000 | 2,000 |
| 4. Independent Judge / QA | 10,000 | 700 | 14,000 | 1,000 | 22,000 | 1,800 |
| 5. Catalog / SEO Integration | 5,000 | 500 | 7,000 | 700 | 11,000 | 1,200 |
| **Per-Tool Total (1 Tier A Tool)** | **47,000** | **4,200** | **68,000** | **6,200** | **105,000** | **10,000** |
| **Tier A Subtotal (× 500 Tools)** | **23,500,000** | **2,100,000** | **34,000,000** | **3,100,000** | **52,500,000** | **5,000,000** |

*Tier A Combined Raw Tokens (Input + Output):* Low **25,600,000** · Expected **37,100,000** · High **57,500,000**.

#### Tier B: Medium Multi-Option / Parser / SVG Tools (350 Tools)

| Phase | Low Input | Low Output | Expected Input | Expected Output | High Input | High Output |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1. Spec / Brief | 9,000 | 1,000 | 13,000 | 1,500 | 20,000 | 2,400 |
| 2. Core + Unit Tests (`node --test`) | 32,000 | 3,200 | 50,000 | 5,000 | 80,000 | 8,000 |
| 3. Panel Adapter + Playwright Check | 22,000 | 2,000 | 35,000 | 3,200 | 58,000 | 5,400 |
| 4. Independent Judge / QA | 16,000 | 1,200 | 24,000 | 1,800 | 40,000 | 3,200 |
| 5. Catalog / SEO Integration | 7,000 | 700 | 10,000 | 1,000 | 16,000 | 1,600 |
| **Per-Tool Total (1 Tier B Tool)** | **86,000** | **8,100** | **132,000** | **12,500** | **214,000** | **20,600** |
| **Tier B Subtotal (× 350 Tools)** | **30,100,000** | **2,835,000** | **46,200,000** | **4,375,000** | **74,900,000** | **7,210,000** |

*Tier B Combined Raw Tokens (Input + Output):* Low **32,935,000** · Expected **50,575,000** · High **82,110,000**.

#### Tier C: Complex Worker / Canvas / Binary / Audio Tools (150 Tools)

| Phase | Low Input | Low Output | Expected Input | Expected Output | High Input | High Output |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1. Spec / Brief (bounds & ADR) | 15,000 | 1,600 | 22,000 | 2,400 | 35,000 | 3,800 |
| 2. Core + Unit Tests (`node --test`) | 65,000 | 6,000 | 105,000 | 9,500 | 175,000 | 16,000 |
| 3. Panel + Worker + Playwright Trace | 45,000 | 4,000 | 75,000 | 6,500 | 130,000 | 11,000 |
| 4. Independent Judge / QA | 28,000 | 2,000 | 45,000 | 3,200 | 78,000 | 5,600 |
| 5. Catalog / SEO Integration | 10,000 | 1,000 | 15,000 | 1,400 | 24,000 | 2,200 |
| **Per-Tool Total (1 Tier C Tool)** | **163,000** | **14,600** | **262,000** | **23,000** | **442,000** | **38,600** |
| **Tier C Subtotal (× 150 Tools)** | **24,450,000** | **2,190,000** | **39,300,000** | **3,450,000** | **66,300,000** | **5,790,000** |

*Tier C Combined Raw Tokens (Input + Output):* Low **26,640,000** · Expected **42,750,000** · High **72,090,000**.

---

### 2.3 Grand Total Across All 1,000 Tools + Platform Harness

| Component | Low Input | Low Output | Expected Input | Expected Output | High Input | High Output |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Tier A (500 tools) | 23,500,000 | 2,100,000 | 34,000,000 | 3,100,000 | 52,500,000 | 5,000,000 |
| Tier B (350 tools) | 30,100,000 | 2,835,000 | 46,200,000 | 4,375,000 | 74,900,000 | 7,210,000 |
| Tier C (150 tools) | 24,450,000 | 2,190,000 | 39,300,000 | 3,450,000 | 66,300,000 | 5,790,000 |
| **1,000-Tool Subtotal** | **78,050,000** | **7,125,000** | **119,500,000** | **10,925,000** | **193,700,000** | **18,000,000** |
| One-Time Platform & Harness | 1,500,000 | 150,000 | 3,000,000 | 300,000 | 5,500,000 | 550,000 |
| **Grand Total (Raw Tokens)** | **79,550,000** | **7,275,000** | **122,500,000** | **11,225,000** | **199,200,000** | **18,550,000** |
| **Grand Total (Input + Output)** | **86,825,000** | | **133,725,000** | | **217,750,000** | |
| **Cache-Adjusted Input (0.3375×)** | **26,848,125** | | **41,343,750** | | **67,230,000** | |

#### Incremental Wave Budgeting (for $0-Budget Maintainers)
You do not spend all 1,000 tools' tokens upfront. Shipping in ranked demand waves matches MMT's organic growth:
- **Wave 1 (Ranks 1–50, Tier-0 Head Tools, plus Platform):** ~8–10M raw tokens (~7.5% of total effort) launches the decoupled hub and top-search tools.
- **Wave 2 (Ranks 51–250):** ~25–30M raw tokens.
- **Waves 3–4 (Ranks 251–1,000):** ~95–100M raw tokens executed only as earlier waves prove traffic and maintenance velocity.

---

### 2.4 Sensitivity Comparison: Three Architectural Approaches (Expected Scenario)

Below compares three build strategies for all 1,000 tools under the **Expected** workload:
- **(a) Naive Uncached Single-Agent:** Building into monolithic files without sharding, repo maps, deterministic builders, or prompt caching. Context bloat & context rot inflate per-tool raw input by **2.5×** (`119,500,000 × 2.5 = 298,750,000`) and retry/rework output by **1.6×** (`10,925,000 × 1.6 = 17,480,000`), billed at `1.00×` uncached input—while still lacking an independent QA gate.
- **(b) Cached Spec-Driven Factory (Baseline above):** Disjoint per-tool ownership, `0.3375×` cache-adjusted input, deterministic shard/SEO build scripts, and a fresh-context Judge.
- **(c) Hybrid: Deterministic Template Codegen for Tier A + Agentic Factory for Tiers B & C:** Adds `+400,000` input / `+40,000` output to the platform harness (`3,400,000` in / `340,000` out) to build a declarative JSON-to-code generator for Tier A's 500 formula/config tools. LLMs only author/review the compact Tier A spec (`10,000` in / `900` out per tool = `5,000,000` in / `450,000` out across 500 tools), while Tiers B (`46,200,000` in / `4,375,000` out) and C (`39,300,000` in / `3,450,000` out) keep the full cached agentic factory.

To illustrate budget sensitivity across model tiers without tying the design to a single vendor's changing prices, the table shows two **illustrative parametric API rate cards**:
- **Rate Card 1 (Mid-Tier Frontier Coding Model):** `$3.00 / 1M` effective input, `$15.00 / 1M` output.
- **Rate Card 2 (Fast / High-Efficiency Coding Model):** `$1.00 / 1M` effective input, `$5.00 / 1M` output.

| Strategy (1,000 Tools, Expected) | Raw Input Tokens | Cache-Adjusted Effective Input | Output Tokens | Total Raw Tokens | Illustrative Cost (`$3 / $15`) | Illustrative Cost (`$1 / $5`) | Reliability & Quality Risk |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **(a) Naive Uncached Single-Agent** | 298,750,000 | 298,750,000 (1.00×) | 17,480,000 | 316,230,000 | $1,158.45 | $386.15 | **High:** Context rot & monolith collisions cause silent regressions |
| **(b) Cached Spec-Driven Factory** | 122,500,000 | 41,343,750 (0.3375×) | 11,225,000 | 133,725,000 | $292.41 | $97.47 | **Low:** Isolated workspaces, deterministic tests, independent Judge |
| **(c) Hybrid (Deterministic Tier A + Agentic B/C)** | 93,900,000 | 31,691,250 (0.3375×) | 8,615,000 | 102,515,000 | $224.30 | $74.77 | **Lowest:** Tier A has zero LLM syntax drift; full Judge on Tiers B & C |

*Factory Range Check (Strategy b at `$3/$15` vs `$1/$5`):* Low = `$189.67` / `$63.22` · Expected = `$292.41` / `$97.47` · High = `$479.94` / `$159.98`.

**Practical Recommendation:** Adopt **(c) Hybrid** once the first 20–30 tools validate MMT's shared panel templates. Deterministic codegen removes repetitive LLM errors on the 500 Tier A tools while freeing your review attention and token budget for the high-differentiation Tier B parsers and Tier C binary/Worker tools.

---

## Primary Literature & Verified References

1. **Erik Schluntz & Barry Zhang** (Anthropic Engineering, Dec 2024). *"Building effective agents."* [https://www.anthropic.com/engineering/building-effective-agents](https://www.anthropic.com/engineering/building-effective-agents)
2. **Anthropic Applied AI Team** (Anthropic Engineering, Sep 2025). *"Effective context engineering for AI agents."* [https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
3. **Justin Young et al.** (Anthropic Engineering, Nov 2025). *"Effective harnesses for long-running agents."* [https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
4. **Nelson F. Liu, Kevin Lin, John Hewitt, Ashwin Paranjape, Michele Bevilacqua, Fabio Petroni, Percy Liang** (*Transactions of the Association for Computational Linguistics*, Vol. 12, pp. 157–173, 2024). *"Lost in the Middle: How Language Models Use Long Contexts."* [https://aclanthology.org/2024.tacl-1.9/](https://aclanthology.org/2024.tacl-1.9/)
5. **Kelly Hong, Anton Troynikov, Jeff Huber** (Chroma Research, Jul 2025). *"Context Rot: How Increasing Input Tokens Impacts LLM Performance."* [https://research.trychroma.com/context-rot](https://research.trychroma.com/context-rot)
6. **Aider Documentation**. *"Repository Map (Tree-sitter + Personalized PageRank)."* [https://aider.chat/docs/repomap.html](https://aider.chat/docs/repomap.html)
7. **Anthropic Platform Documentation**. *"Prompt Caching (Cache Write 1.25×/2.0× and Cache Read 0.10× Multipliers)."* [https://platform.claude.com/docs/en/build-with-claude/prompt-caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
