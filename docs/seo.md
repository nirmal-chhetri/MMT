# Search visibility and launch checks

MMT publishes a static directory, one page per category and one per tool. The root checkout is for offline use. Deploy **dist/** for search engines. Do not use a hash URL such as `index.html#/json` as a public canonical.

For market benchmarks, keyword architecture, UX standards, GEO (`/llms.txt`), distribution, and the pre-launch rebrand/domain-cutover checklist, see the [growth, SEO and branding playbook](growth-seo-branding-playbook.md). For ready-to-post zero-cost launch copy, Cloudflare/GSC/IndexNow setup, and the spend gate, see the [\$0 launch & distribution kit](launch-kit.md).

## Maintaining the directory

The home page has three sections. Popular tools is an editorial selection. Categories lists every collection with its current count. All tools supports search, favorites and browsing in batches. Catalog rank controls loading order. MMT does not collect visitor-level usage data.

The layout draws on [RapidTables](https://www.rapidtables.com/) for task shortcuts and category browsing, [iLovePDF](https://www.ilovepdf.com/) for concise action descriptions and [PDF24](https://tools.pdf24.org/en/) for direct links to individual tools. [RapidSearch](https://rapidsearch.io/tools/), [Online Stopwatch](https://www.online-stopwatch.com/) and [RANDOM.ORG](https://www.random.org/) helped identify recurring tasks missing from MMT. These are qualitative observations, not a search-volume study.

1. Review the top queries and landing pages in Search Console when traffic data becomes available. Look for common tasks with weak results or a missing feature. Prioritize durable, distinct tasks that can run locally.
2. Edit `popular` in `scripts/lib/html-templates.mjs` to change the eight choices. Keep descriptions specific. Update a tool's existing page when multiple phrases describe the same task. Follow Google's guidance on [useful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) and [descriptive titles](https://developers.google.com/search/docs/appearance/title-link).
3. Give every tool a distinct example. For a tutorial, add a tested tip to `scripts/lib/tool-examples.mjs`. For a text panel with a built-in example, review the synthetic input and default mode, run `node scripts/generate-examples.mjs` and review the changes to `scripts/lib/worked-examples.json`. The maintainer command runs trusted local modules. The public build only reads the snapshot and escapes all sample text. Device-dependent, randomized, lengthy or sensitive outputs can be omitted. Run `node --test tests/seo.test.js` to check that examples still match their tools. Keep the existing route stable.
4. Run the build below. The same renderer generates the hosted page and the section between the home markers in `index.html`. Commit that file with the manifest and shards. Hosted cards reuse their server-rendered metadata. The checkout keeps the full first batch for offline use.
5. Verify search for a late entry such as **Online notepad** before loading extra batches. Check a category and a favorite on both the hosted page and the offline checkout. Run `node scripts/verify-browser.mjs` for the full browser sweep.

Each hosted category links to its entire catalog using [crawlable HTML links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable), even when the interactive list loads more cards on demand. Search engines can discover these pages without running search or clicking a button.

### Review published guidance

Each category has two walkthroughs in `scripts/lib/directory-guides.mjs`.
Use the **Jump to practical guides** link on a hosted category to test the
instructions. Each exercise should give a visitor a way to check the result
and recover from an error. Keep labels and tool IDs in sync with the catalog.
Tool-specific checks and cautions live in `scripts/lib/tool-notes.mjs`.
When the input format changes, refresh the worked examples as described above.
Run `node --test tests/editorial.test.js tests/seo.test.js` and try file,
device and visual examples manually with synthetic inputs.

Before requesting [AdSense review](https://support.google.com/adsense/answer/81904),
check the published navigation, correction channel, privacy disclosures and
examples across the site. Keep credentials out of examples. Review health and
finance estimates for assumptions, and distinguish visible document edits from
authentication or complete removal of private information. Automated checks
cover sample behavior and links. Google decides eligibility after reviewing
the site and account. Follow the [verification steps](deployment.md#adsense-launch).

## Build for a verified domain

Set **MMT_PUBLIC_URL** to the final HTTPS origin in the production hosting environment. Use a domain you control. The example below uses a reserved domain that must be replaced before deployment.

```sh
node scripts/build.mjs --base-url https://tools.example
node scripts/validate-catalog.mjs --require-dist --strict-ranks
node scripts/verify-seo.mjs https://tools.example
```

The command-line URL takes precedence over the environment. Without either setting, the build uses a reserved `.invalid` address and adds **noindex**. Keep the public setting out of preview environments. Never deploy the localhost Lighthouse build to production.

The verifier checks the expected site address, robots directives, sitemap order and `<lastmod>` dates, HTTP responses, canonical URLs, unique titles (`<= 60` chars) and descriptions (`<= 155` chars), headings, social metadata (`og:image` / `twitter:image`), `Organization` and page JSON-LD, breadcrumbs, trust pages (`/about/`, `/privacy/`, `/contact/`, `/editorial-policy/`, `/terms/`, `/benchmarks/`), and actual HTML links. It follows the homepage link graph without executing the app. Every page must be reachable in two links or fewer. CI runs the same checks against a reserved test origin.

Every tool must also receive at least three tool-to-tool internal links from relevant tools. If the verifier reports under-linked tools, check tool names and tags or add a curated entry in `nextSteps` or `selections` in `scripts/lib/related-tools.mjs`. Use `nextSteps` to add links before keyword matches or `selections` to replace the entire list. Keep the suggestions relevant to the task and limit the list to seven. The SEO check verifies that each category links to and receives links from other categories. The README workflows are tested against these suggestions.

Task-focused SEO titles (`<= 54` chars) and plain-data tool guides live in `scripts/lib/tool-guides.mjs`.

## Accurate `<lastmod>` and IndexNow

During `node scripts/build.mjs`, `scripts/lib/lastmod.mjs` resolves last-commit ISO dates (`YYYY-MM-DD`) in a single `git log` pass—mapping `tools/<cat>/<id>/*` to `/tools/<id>/`, category max dates to `/categories/<slug>/`, and committed docs/templates to `/` and the six static site pages. Modification dates are never fabricated; when Git history is unavailable (such as isolated temporary builds), `<lastmod>` is cleanly omitted.

For Bing and Yandex discovery alongside Search Console sitemaps, optional IndexNow support is off by default:

```sh
node scripts/build.mjs --base-url https://tools.example --indexnow-key YOUR_KEY_HERE
node scripts/notify-indexnow.mjs --key YOUR_KEY_HERE --sitemap dist/sitemap.txt --dry-run
```

Setting `--indexnow-key` (or `MMT_INDEXNOW_KEY`, 8–128 ASCII letters/digits/hyphens) on a non-`.invalid` origin emits `dist/<key>.txt`. Run `scripts/notify-indexnow.mjs` after deploying `dist/` (omit `--dry-run` to POST in batches of up to 10,000 URLs). Preview `.invalid` and localhost hosts are rejected automatically.

On the live host, check that alternate hosts and HTTP redirect to the preferred HTTPS domain, that an unknown path responds with HTTP 404 and that no hosting setting overrides indexing. Cloudflare Pages uses the [top-level 404 page](https://developers.cloudflare.com/pages/configuration/serving-pages/) to avoid serving the homepage for every missing URL. Serve the site at the domain root so crawlers can find `/robots.txt`.

Verify the domain in Google Search Console and Bing Webmaster Tools. Submit `/sitemap.xml`, inspect a sample of category and tool URLs, and check which canonical each engine selected. Monitor impressions, clicks, queries, indexing exclusions and field performance. Improve tools with weak results by checking actual search intent, adding worked examples and addressing missing functionality. Keep private files and user inputs out of reporting.

## Google Search Console

Use the URL-prefix property for [MMT](https://mmt-tools.pages.dev/). In Cloudflare Pages production settings, keep `MMT_GOOGLE_SITE_VERIFICATION` set to the public `content` value from Google's HTML tag. Leave it unset for previews. The build adds the tag to the homepage only. Keep it in place after verification so Google can recheck ownership.

Submit [sitemap.xml](https://mmt-tools.pages.dev/sitemap.xml) once under **Sitemaps** for a complete list in one fetch. The robots file advertises both that list and the [category index](https://mmt-tools.pages.dev/sitemap-index.xml). Each build generates a directory sitemap for the homepage, categories, and the six static trust/benchmark pages (`/about/`, `/privacy/`, `/contact/`, `/editorial-policy/`, `/terms/`, `/benchmarks/`) plus one sitemap per populated tool category. The [sitemap index](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps) lets you check each group separately. Open the index in Search Console to compare last read dates, errors and discovered page counts. Check **Page indexing** for exclusions.

Google requires [a reachable page, HTTP 200 and indexable content](https://developers.google.com/search/docs/essentials/technical). Use URL Inspection on the homepage, important categories and representative tool URLs. Record the indexed status, crawl result and Google-selected canonical separately from the live test. A live pass shows current availability. A sitemap discovery count measures URLs Google found in that file. Neither measures indexed pages or rank.

Use the complete sitemap for bulk discovery. Reserve [manual indexing requests](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) for a few important changes. If Google reports a daily quota limit, wait until the next day. Repeating requests for a URL does not speed up crawling. In Performance, compare impressions, clicks and average position by page and query over equal periods. Use these observations to improve the tool and its instructions. Never invent traffic, ratings, backlinks or modification dates.

If Search Console reports **Couldn't fetch**, check the affected file with **URL inspection → Test live URL**. Check the robots.txt report and manual actions. Check the live response for redirects, XML errors or an HTML challenge. After a robots change, use the robots.txt report to request a refresh. A successful live test does not confirm that the sitemap processor read the file. [Google retries failed fetches for a few days](https://support.google.com/webmasters/answer/7451001). The SEO check verifies the index and all groups against the catalog and both flat files. Avoid repeatedly submitting an unchanged file. The SEO check also confirms that category and tool pages link to all other categories and that each category links directly to every tool it lists, even without JavaScript.

In **Settings → Crawl stats**, compare the report dates with the submission date. Check the host status and expand each response group to see the example URLs. A live inspection tests access at that moment. The examples are a sample and may predate the submission. Use **Sitemaps** to confirm processing and **Page indexing** to check indexed pages. [Google's troubleshooting guide](https://support.google.com/webmasters/answer/7451001?hl=en) explains fetch errors and retries.

## First search experiment for image tools

Start with people preparing photos for a listing. These are example searches
to test, not measured traffic. Keep one address per tool. A visitor should
land directly on the file picker and see the relevant settings after choosing
photos.

| Example search | Page to share | How to check success with synthetic files |
| --- | --- | --- |
| batch resize images to the same width | [Image resizer](https://mmt-tools.pages.dev/tools/resize/) | Set width to 800 px. A 1600 × 900 landscape and a 1200 × 1800 portrait should download at 800 × 450 and 800 × 1200. |
| convert multiple WebP to JPG | [Image converter](https://mmt-tools.pages.dev/tools/image-convert/) | Choose two WebP images and JPEG output. Both JPGs should open. Transparent areas should be white. |
| reduce image size without uploading | [Image compressor](https://mmt-tools.pages.dev/tools/compress/) | Try a detailed photo at 80% quality. Compare the exact byte count with the original and check lettering at 100% zoom. Adjust quality if needed. |

1. **Before release**, open [Search Console](https://search.google.com/search-console/) for the production URL prefix. In the [Performance report](https://support.google.com/webmasters/answer/7576553), filter by one exact page at a time. Record the last 28 complete days of Web search clicks, impressions, CTR and average position. Note which queries and devices contribute. Mark unavailable data as unknown.
2. **On release**, follow [the deployment guide](deployment.md#ongoing-releases). Check the live title, file picker and download for each page. Inspect each URL in Search Console, including the Google-selected canonical. Record the release and recrawl dates. Use the existing sitemap.
3. **Reach people directly**, where sharing is welcome. For example, in a tutorial about preparing listing photos, show the landscape and portrait sizes above and link the words “resize photos to the same width” to the resizer. Disclose your connection to MMT. Direct visits from that link are separate from Google search clicks.
4. **Test completion** with five people using phones. Give each person the two sample images and ask them to save both at 800 px wide without stretching them. Start from the tool link. Record only the number who finish unaided and the first confusing step. Keep files, names and recordings out of the notes. This small test helps find usability issues. It cannot measure the completion rate of all visitors.
5. **After 28 complete days following recrawl**, compare the same pages, queries and devices with the baseline. If a page is missing from Google, investigate indexing first. If an indexed page rarely appears, check the queries and whether the tool meets those needs. If it appears often but gets few clicks at a similar position, compare the displayed title and snippet with the task. Google can choose [different snippets by query](https://developers.google.com/search/docs/appearance/snippet). If testers cannot finish, fix that step before expanding to more pages. With little data, extend the observation period.

Run `node scripts/verify-workflows.mjs` after a build to reproduce the
directory search, phone layout and offline download checks. These checks
exercise MMT's own search. They cannot establish a Google ranking.

## Reproduce the Lighthouse SEO audit

Use an installed Chromium browser. Set `CHROME_PATH` to the browser executable if needed. The optional Lighthouse installation goes outside the project.

```sh
npm install --prefix ../mmt-lighthouse --ignore-scripts --no-fund --no-audit lighthouse@13.9.1
node scripts/build.mjs --base-url http://127.0.0.1:18788
node scripts/lighthouse-seo.mjs ../mmt-lighthouse
```

This checks the complete HTML graph, then runs the unmodified Lighthouse **SEO**, **Performance** (logging LCP, CLS and TBT), and **Accessibility** categories in desktop and mobile modes on seven routes (failing exit code if SEO score is below 100). Pass extra paths after the install directory to replace that sample. A perfect lab score cannot guarantee indexing, traffic or first position for a query. Rebuild with the production origin before publishing.

## Privacy, trust pages and optional hosted monetization

- Static links reach every category, all six static trust/benchmark pages (`/about/`, `/privacy/`, `/contact/`, `/editorial-policy/`, `/terms/`, `/benchmarks/`), and the remaining tools after the first 40 cards. The [Google link guide](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) explains why links need real destinations. The [sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) lists the same URLs as the canonical tags.
- Titles use the actual tool name or a concise task title (`<= 60` chars rendered). Descriptions stay unique and `<= 155` chars. See [Google's title guidance](https://developers.google.com/search/docs/appearance/title-link). Add a concise tip in `scripts/lib/tool-examples.mjs` when a tool has no suitable sample, and plain-data guidance in `scripts/lib/tool-guides.mjs`. Generated panels can provide literal sample text and a JSON list of modes. The build escapes examples and guides and never runs tool code.
- Homepage structured data includes `WebSite` and `Organization` (`sameAs` GitHub repository), every page sets `og:image` and `twitter:image` to `og-card.png`, breadcrumb data follows the visible hierarchy, and tool pages describe the free web app without fabricated reviews or ratings. See [breadcrumb guidance](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb) and [software app rich result requirements](https://developers.google.com/search/docs/appearance/structured-data/software-app).
- Disk (`file://`) and unconfigured preview builds use `connect-src 'none'`. Default configured builds stay 100% zero-ads and zero-trackers, permitting only the configured origin's `/robots.txt` path in `connect-src` because [Lighthouse checks it in the document's CSP context](https://github.com/GoogleChrome/lighthouse/issues/17292). Tool code never uses that exception, and browser tests check for zero network activity during tool processing. [Search crawlers fetch robots.txt directly](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec).
- Follow the [AdSense launch steps](deployment.md#adsense-launch) to verify ownership before enabling directory ads. Tool and policy pages stay ad-free.
