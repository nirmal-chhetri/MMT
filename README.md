# MMT

Privacy-first, client-side microtools hub — fast on everyday devices, open source, zero-network by design.

MMT includes **1,182 browser tools across 9 categories**, including [79 PDF tools](docs/pdf.md). See the [tool coverage and limits](docs/tool-coverage.md). Use a local checkout for fully offline access or serve the static build.

Contributors are welcome to suggest tools and discuss design ideas in GitHub Issues.

## Start here

[Open MMT](https://mmt-tools.pages.dev/) in a modern browser. For fully offline
access, open [index.html](index.html) from a local copy of the repository, or [self-host with Docker](docs/deployment.md#self-host-with-docker).
All assets ship with the repository. There is no install or build step.
Search with **Ctrl K**, **⌘ K**, or **/**, use a category, or star a favorite.
**Popular tools** offers eight editorial picks. **Categories** groups tools by task.
**All tools** lets you browse in batches or revisit favorites. Search covers the full catalog.
Each tool has a bookmarkable page, such as `index.html#/json` locally or `/tools/json/` in the static MPA build. Links contain
only the tool ID. Returning to the directory clears the open tool’s data.

Try **Unit Converter**. Choose **Weight**, enter **1.25** kilograms, and check
that the result is **1250** grams. Clear the field to check the empty state.
You can repeat the task offline. Your browser remembers favorites, theme and
layout. This tab lists the last six tools by name and ID. Choose **Clear recent**
on the home page to remove them. Closing a tool discards its inputs and results.

- Crop a photo, paste from clipboard (`Ctrl+V` / `⌘+V`), or drop files anywhere in the viewport, then compress (with optional target KB presets), resize or convert it without re-uploading.
  Select up to 20 files in the image compressor, resizer or converter for
  individual downloads or a single `.zip` download. Watch progress or cancel during batch and PDF jobs.
- Create transparent PNG/SVG signatures (`Signature maker`), Code 128/EAN-13/Code 39 barcodes (`Barcode generator`), private Wi-Fi QR cards (`Wi-Fi QR code generator`), full `.ico` favicon ZIP packs (`Favicon generator`), sanitized SVG→PNG exports (`SVG to PNG converter`), passport/exam photos with 4×6 print sheets (`Passport photo maker`), screenshot censorship (`Blur and censor image`), lossless JPEG/PNG metadata removal (`EXIF metadata viewer and stripper`), SIP/step-up estimates (`SIP and investment calculator`), weighted CGPA/SGPA conversions (`CGPA and SGPA calculator`), and an interactive choice wheel (`Spin the wheel`).
- Test typing WPM (`Typing speed test`), keyboard rollover & chatter (`Keyboard tester`), dead pixels & display Hz (`Dead pixel and refresh rate test`), reaction latency & mouse double-click faults (`Reaction time and mouse test`), roll unbiased dice or flip coins (`Dice roller and coin flipper`), keep tempo with Web Audio (`Online metronome`), stay focused (`Pomodoro focus timer`), add full-resolution photo watermarks (`Add watermark to image`), crop round transparent avatars (`Circle crop image`), and slice photos into grid ZIP packs (`Image grid splitter`).
- Create watermark-free memes (`Meme generator`), stitch up to 12 photos (`Combine and stitch images`), frame screenshots on gradients (`Screenshot mockup generator`), extract dominant palettes (`Image color palette extractor`), convert images to ASCII art (`Image to ASCII art converter`), encrypt text locally with PBKDF2 + AES-256-GCM (`AES-GCM text encryptor`), test controllers (`Gamepad and controller tester`), stereo speakers (`Speaker and headphone test`), generate 12 Unicode font styles (`Fancy text and Unicode font generator`), and calculate FD/RD maturity (`FD and RD maturity calculator`).
- Compress PDFs to a target KB preset (`100 KB`, `200 KB`, `500 KB`, `1 MB`) or manual DPI/quality directly in the browser.
- Use **Undo** and **Redo** in Paint, Photo editor, Photo collage and supported
  PDF editors. In a collage, choose a photo and adjust its zoom and position.
- Calculators show formulas where available and keep up to 20 results while
  open. **Add to history** saves the current result on live calculators.
  Numeric fields request a suitable mobile keypad.
- Edit tasks and groceries or undo deletions. **Save project** and **Open
  project** use local JSON files. Photo editor projects (`.mmtphoto`) include
  the original photo and its metadata alongside your edits.

Camera, microphone, screen and GPS tools start on request. Your browser controls
permissions and can use system location services. MMT reads speed and time,
without saving coordinates. Sensors, local speech and some media formats depend
on browser support. Keep a local checkout for offline navigation.

## Try a workflow

Copy a result or save a file before switching tools. Each link opens a fresh workspace.

| Task | Steps |
| --- | --- |
| Check an API response | [Generate sample JSON](https://mmt-tools.pages.dev/tools/lorem-json/), [format it](https://mmt-tools.pages.dev/tools/json/), then change one value and [compare both versions](https://mmt-tools.pages.dev/tools/json-diff/). |
| Check a design | [Pick two colors from a screenshot](https://mmt-tools.pages.dev/tools/color-from-image/) and paste their hex values into the [contrast checker](https://mmt-tools.pages.dev/tools/contrast/). |
| Prepare an invoice | [Total your shifts](https://mmt-tools.pages.dev/tools/work-hours-calc/), [estimate an hourly rate](https://mmt-tools.pages.dev/tools/freelance-rate/), then enter the hours and agreed rate in the [PDF invoice generator](https://mmt-tools.pages.dev/tools/pdf-invoice/). |
| Share scanned receipts | [Combine photos into a PDF](https://mmt-tools.pages.dev/tools/pdf-scan/). If the file is too large, [compress a copy](https://mmt-tools.pages.dev/tools/pdf-compress/) and [check legibility](https://mmt-tools.pages.dev/tools/pdf-view/). Compression turns text, forms and links into images. |

## Project resources

| I want to… | Start with |
| --- | --- |
| Suggest a tool | Describe [one user task](CONTRIBUTING.md#write-a-brief) in [GitHub Issues](https://github.com/nirmal-chhetri/MMT/issues). |
| Join the project | Follow the [contributor workflow](CONTRIBUTING.md). |
| Design or review a tool | Use the [engineering guide](docs/engineering.md) for architecture, privacy, speed and usability checks. |
| Give work to an AI assistant | Use the [shared instructions](AGENTS.md) and [starter prompt](CONTRIBUTING.md#work-with-an-ai-assistant). |
| Continue someone else's work | Start with the [handoff](CONTRIBUTING.md#hand-off-the-work) and verify the branch. |

## Work on the frontend

For a public deployment, set `MMT_PUBLIC_URL` to the verified HTTPS origin, build and publish `dist/`. Unconfigured builds use **noindex**. Default builds and local `file://` checkouts remain strictly zero-ads and zero-network (optional hosted IndexNow key emission and opt-in AdSense flags are off by default; see [docs/seo.md](docs/seo.md) and [ADR 001](docs/adr/001-optional-hosted-ads.md)). Static builds also emit six crawlable trust and benchmark pages (`/about/`, `/privacy/`, `/contact/`, `/editorial-policy/`, `/terms/`, `/benchmarks/`) with Git-derived `<lastmod>` sitemap dates.

The frontend uses plain HTML, CSS and browser JavaScript. Shared shell scripts load in the order listed in [index.html](index.html). Per-tool modules live under `tools/<category>/<id>/`. PDF tools load a [bundled local worker](docs/pdf.md#maintaining-the-workers) only when opened. Both a local checkout (`file://`) and the static build (`dist/`) run without installing packages.

| File / Directory | What belongs here |
| --- | --- |
| [index.html](index.html) and [styles.css](styles.css) | `file://` shell structure, reusable tool panels, themes and responsive layout (`<= 20 KiB` CSS cap) |
| [app.js](app.js) and [icons.js](icons.js) | Dual-mode router, catalog rendering, lazy search, favorites and shared SVG icons (`<= 3.5 KiB` cap) |
| [workspace.js](workspace.js), [images.js](images.js) and [image header checks](tools/image-size.js) | Reusable panel adapters (`text`, `numbers`, `color`, `image`), pre-decode validation, canvas export and cleanup |
| `tools/<category>/<id>/` | Self-contained tool units: `meta.json`, pure `core.js`, `core.test.js`, plus optional `panel.js`, `panel.css` and `<id>.worker.js` |
| `catalog/manifest.json` and `shards/` | Committed manifest, catalog tiers and search index generated by `scripts/build.mjs` |
| `home.js`, `home.css`, `scripts/lib/html-templates.mjs` | Directory behavior, presentation and [shared homepage markup](docs/seo.md#maintaining-the-directory) |
| `tools/utilities.js`, `tools/utilities.css` | Shared controls for timers, draws and [specialized panels](tools/suites/). The [QR encoder](docs/qr.md) loads only on demand. |
| `scripts/factories/` | Deterministic Hybrid Software Factory scripts emitting verified batches of standalone `tools/<category>/<id>/` folders |
| [tools.js](tools.js) and [tests/tools.test.js](tests/tools.test.js) | Legacy baseline operation module and unit suite kept for regression reference (not loaded by `index.html` or `dist/`) |

The [Geist font](fonts/geist-latin-wght-normal.woff2) ships locally with its
[license](fonts/LICENSE). The Latin variable font comes from
`@fontsource-variable/geist` version 5.3.1.

Run `node --test` from the root with Node.js 22 or newer to run all tool unit tests and contract checks. For HTTP preview with the exact Cloudflare Pages CSP and cache headers from `dist/_headers`, build and run `node scripts/serve.mjs`. Also open the page and exercise the actual interface. Try a failed conversion after a valid one and check that the old result disappears. For image changes, export a small synthetic image, check its dimensions, then change an option and verify the stale download disappears. Use the [browser review steps](docs/engineering.md#review-a-tool) to check privacy, performance and accessibility.

## Add a tool

1. **Choose one task.** Agree on a real need, a sample input, the expected result
   and the smallest useful version. Record the decision in the issue.
2. **Build one complete example.** Once the task is agreed, connect input,
   processing, result and recovery from errors. Include repeatable checks and
   exact local run instructions in the same change.
3. **Prove it works for someone else.** Have a new contributor follow the
   instructions from a fresh checkout. Have a first-time user try the task on a
   phone. Fix confusing steps before using this tool as a pattern for others.

## Build, test & AI harness commands

Run these commands from the repository root with Node.js 22 or newer (zero external runtime dependencies):

| Command | Purpose |
| --- | --- |
| `node --test` | Run unit tests (`tests/tools.test.js`, `tools/*/*/core.test.js`) and schema/CSP/server/scaffold/link contracts (`tests/contract.test.js`). |
| `node scripts/build.mjs` | Sync committed `catalog/manifest.json` and `shards/*.js` for `file://`, and build the static MPA site into `dist/` (including 6 trust/benchmark pages, `_headers`, Git-derived `<lastmod>` sitemaps, `og-card.png`, and `robots.txt`; optional `--indexnow-key`, `--adsense-pub`, `--cmp-script` default off). |
| `node scripts/serve.mjs` | Start a local CSP-accurate HTTP preview server for `dist/` on `http://127.0.0.1:8788/` applying exact `dist/_headers` rules. |
| `node scripts/validate-catalog.mjs --require-dist --strict-ranks` | Validate manifest freshness, contiguous ranks, static privacy/XSS lints, Cloudflare Pages `_headers`, `sitemap.xml`/`robots.txt`, JSON-LD, and per-route cold-load budgets (`<= 40 KiB` JS incl. workers, `<= 100 KiB` total). |
| `node scripts/verify-seo.mjs <public-url>` | Audit all static routes, crawl depth `<= 2`, `<lastmod>`, `Organization` JSON-LD, `og:image`, unique titles `<= 60` chars, descriptions `<= 155` chars, and `>= 3` tool-to-tool inlinks. |
| `node scripts/notify-indexnow.mjs --key <key> --dry-run` | Validate and preview (or submit without `--dry-run`) IndexNow URL batches from `dist/sitemap.txt` on verified HTTPS origins. |
| `node scripts/lighthouse-seo.mjs <lighthouse-dir>` | Run desktop and mobile Lighthouse SEO, Performance (LCP/CLS/TBT), and Accessibility checks against a local `dist/` build. |
| `node scripts/verify-browser.mjs` | Run automated multi-tab Edge/Chrome/Chromium CDP runtime, zero-network, CSP, `CLS`, XSS, `mmt.favorites`, and `360x800` mobile overflow checks across all tools on `dist/` and `file://`. |
| `node scripts/verify-workflows.mjs` | Check editor history, projects, batch processing, tool chaining, lists, calculators, keypads and recent tools over HTTP and on disk. Requires a build and the [PDF browser test packages](docs/pdf.md#maintaining-the-workers). |
| `node scripts/verify-photo-editor.mjs` | Exercise the Photo editor, Image compressor, Image resizer and Image format converter with mouse, keyboard and emulated touch on disk and local HTTP. Checks cropping, history, filters, matched zoom, download sizes and offline use. Requires a build and the [PDF browser test packages](docs/pdf.md#maintaining-the-workers). |
| `node scripts/scaffold-tool.mjs --id <id> --name "<Name>" --category "<Category>" --rank <N> --template <text\|numbers\|color\|image\|file\|custom>` | Deterministically scaffold template-specific `meta.json`, `core.js`, `core.test.js`, and optional `panel.js` / worker files under `tools/<cat-slug>/<id>/`. |
| `node scripts/harness.mjs repomap` | Print a `<= 1,500`-token repository map for AI sessions (auto-summarizes Tiers 1–3 at scale). |
| `node scripts/harness.mjs context-pack --tool <id> --role worker\|judge` | Build a prefix-cached context bundle separating shared contracts/exemplar (`0.3375x` wave multiplier) from per-tool work or review. |
| `node scripts/harness.mjs report` | Summarize Tier-0/catalog progress, validation route peaks, and modeled vs. live token budgets. |

For a step-by-step guide to the AI software-factory workflow, token budgeting, and Wave 1 architecture, see the [AI Harness Walkthrough](docs/harness-walkthrough.md).

<a id="support"></a>
## Support MMT

MMT runs with zero servers, zero tracking scripts, and zero ads—hosted on a $0 static edge budget with all code open source under this repository. If MMT saves you time:

- **Star or share the repository:** [github.com/nirmal-chhetri/MMT](https://github.com/nirmal-chhetri/MMT)
- **Contribute or suggest a tool:** Open an issue in [GitHub Issues](https://github.com/nirmal-chhetri/MMT/issues) with one concrete task and synthetic example.
- **Keep it offline:** Clone the repository or download a release to run every tool directly from disk with zero network access.
