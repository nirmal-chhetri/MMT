# Search visibility and launch checks

MMT publishes a static directory, one page per category and one per tool. The root checkout is for offline use. Deploy **dist/** for search engines. Do not use a hash URL such as `index.html#/json` as a public canonical.

## Maintaining the directory

The home page has three sections. Popular tools is an editorial selection. Categories lists every collection with its current count. All tools supports search, favorites and browsing in batches. Catalog rank controls loading order. MMT does not collect visitor-level usage data.

The layout draws on [RapidTables](https://www.rapidtables.com/) for task shortcuts and category browsing, [iLovePDF](https://www.ilovepdf.com/) for concise action descriptions and [PDF24](https://tools.pdf24.org/en/) for direct links to individual tools. [RapidSearch](https://rapidsearch.io/tools/), [Online Stopwatch](https://www.online-stopwatch.com/) and [RANDOM.ORG](https://www.random.org/) helped identify recurring tasks missing from MMT. These are qualitative observations, not a search-volume study.

1. Review the top queries and landing pages in Search Console when traffic data becomes available. Look for common tasks with weak results or a missing feature. Prioritize durable, distinct tasks that can run locally.
2. Edit `popular` in `scripts/lib/html-templates.mjs` to change the eight choices. Keep descriptions specific. Update a tool's existing page when multiple phrases describe the same task. Follow Google's guidance on [useful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) and [descriptive titles](https://developers.google.com/search/docs/appearance/title-link).
3. Give every tool a distinct example. For a tutorial, add a tested tip to `scripts/lib/tool-examples.mjs`. For a text panel with a built-in example, review the synthetic input and default mode, run `node scripts/generate-examples.mjs` and review the changes to `scripts/lib/worked-examples.json`. The maintainer command runs trusted local modules. The public build only reads the snapshot and escapes all sample text. Device-dependent, randomized, lengthy or sensitive outputs can be omitted. Run `node --test tests/seo.test.js` to check that examples still match their tools. Keep the existing route stable.
4. Run the build below. The same renderer generates the hosted page and the section between the home markers in `index.html`. Commit that file with the manifest and shards. Hosted cards reuse their server-rendered metadata. The checkout keeps the full first batch for offline use.
5. Verify search for a late entry such as **Online notepad** before loading extra batches. Check a category and a favorite on both the hosted page and the offline checkout. Run `node scripts/verify-browser.mjs` for the full browser sweep.

Each hosted category links to its entire catalog using [crawlable HTML links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable), even when the interactive list loads more cards on demand. Search engines can discover these pages without running search or clicking a button.

## Build for a verified domain

Set **MMT_PUBLIC_URL** to the final HTTPS origin in the production hosting environment. Use a domain you control. The example below uses a reserved domain that must be replaced before deployment.

```sh
node scripts/build.mjs --base-url https://tools.example
node scripts/validate-catalog.mjs --require-dist --strict-ranks
node scripts/verify-seo.mjs https://tools.example
```

The command-line URL takes precedence over the environment. Without either setting, the build uses a reserved `.invalid` address and adds **noindex**. Keep the public setting out of preview environments. Never deploy the localhost Lighthouse build to production.

The verifier checks the expected site address, robots directives, sitemap order, HTTP responses, canonical URLs, unique titles and descriptions, headings, social metadata, JSON-LD, breadcrumbs and actual HTML links. It follows the homepage link graph without executing the app. Every tool must be reachable in two links or fewer. CI runs the same checks against a reserved test origin.

Every tool should also have a link from another relevant tool. If the verifier reports a missing link, check the tool name and tags. For a useful next step that keyword matching misses, add a source and destination in the `companion` map in `scripts/build.mjs`. Both belong in the same category.

On the live host, check that alternate hosts and HTTP redirect to the preferred HTTPS domain, that an unknown path responds with HTTP 404 and that no hosting setting overrides indexing. Cloudflare Pages uses the [top-level 404 page](https://developers.cloudflare.com/pages/configuration/serving-pages/) to avoid serving the homepage for every missing URL. Serve the site at the domain root so crawlers can find `/robots.txt`.

Verify the domain in Google Search Console and Bing Webmaster Tools. Submit `/sitemap-index.xml`, inspect a sample of category and tool URLs, and check which canonical each engine selected. Monitor impressions, clicks, queries, indexing exclusions and field performance. Improve tools with weak results by checking actual search intent, adding worked examples and addressing missing functionality. Keep private files and user inputs out of reporting.

## Google Search Console

Use the URL-prefix property for [MMT](https://mmt-tools.pages.dev/). In Cloudflare Pages production settings, keep `MMT_GOOGLE_SITE_VERIFICATION` set to the public `content` value from Google's HTML tag. Leave it unset for previews. The build adds the tag to the homepage only. Keep it in place after verification so Google can recheck ownership.

Submit [sitemap-index.xml](https://mmt-tools.pages.dev/sitemap-index.xml) once under **Sitemaps**. Each build generates a directory sitemap for the homepage and categories plus one sitemap per populated tool category. The [sitemap index](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps) lets you check each group separately. Open the index in Search Console to compare last read dates, errors and discovered page counts. Check **Page indexing** for exclusions.

Google requires [a reachable page, HTTP 200 and indexable content](https://developers.google.com/search/docs/essentials/technical). Use URL Inspection on the homepage, important categories and representative tool URLs. Record the indexed status, crawl result and Google-selected canonical separately from the live test. A live pass shows current availability. A sitemap discovery count measures URLs Google found in that file. Neither measures indexed pages or rank.

Use the sitemap index for bulk discovery. Reserve [manual indexing requests](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) for a few important changes. If Google reports a daily quota limit, wait until the next day. Repeating requests for a URL does not speed up crawling. In Performance, compare impressions, clicks and average position by page and query over equal periods. Use these observations to improve the tool and its instructions. Never invent traffic, ratings, backlinks or modification dates.

If Search Console reports **Couldn't fetch**, check the affected file with **URL inspection → Test live URL**. Check the robots.txt report and manual actions. The older [sitemap.xml](https://mmt-tools.pages.dev/sitemap.xml) and [sitemap.txt](https://mmt-tools.pages.dev/sitemap.txt) remain available for existing submissions. The SEO check verifies the index and all groups against the catalog and both flat files. Keep the index in robots.txt and avoid repeatedly submitting an unchanged file.

In **Settings → Crawl stats**, compare the report dates with the submission date. Check the host status and expand each response group to see the example URLs. A live inspection tests access at that moment. The examples are a sample and may predate the submission. Use **Sitemaps** to confirm processing and **Page indexing** to check indexed pages. [Google's troubleshooting guide](https://support.google.com/webmasters/answer/7451001?hl=en) explains fetch errors and retries.

## Reproduce the Lighthouse SEO audit

Use an installed Chromium browser. Set `CHROME_PATH` to the browser executable if needed. The optional Lighthouse installation goes outside the project.

```sh
npm install --prefix ../mmt-lighthouse --ignore-scripts --no-fund --no-audit lighthouse@13.9.1
node scripts/build.mjs --base-url http://127.0.0.1:18788
node scripts/lighthouse-seo.mjs ../mmt-lighthouse
```

This checks the complete HTML graph, then runs the unmodified Lighthouse SEO category in desktop and mobile modes on seven routes. Pass extra paths after the install directory to replace that sample. A perfect lab score cannot guarantee indexing, traffic or first position for a query. Rebuild with the production origin before publishing.

## Privacy and indexing decisions

- Static links reach every category and the remaining tools after the first 40 cards. The [Google link guide](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) explains why links need real destinations. The [sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) lists the same URLs as the canonical tags.
- Titles use the actual tool name. Describe one specific task and its output in each tool's metadata. See [Google's title guidance](https://developers.google.com/search/docs/appearance/title-link). Add a concise tip in `scripts/lib/tool-examples.mjs` when a tool has no suitable sample. Generated panels can provide literal sample text and a JSON list of modes. The build escapes examples and never runs the tools.
- Breadcrumb data follows the visible hierarchy. Tool pages describe the free web app without fabricated reviews or ratings. See [breadcrumb guidance](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb) and [software app rich result requirements](https://developers.google.com/search/docs/appearance/structured-data/software-app).
- Disk and unconfigured preview builds use `connect-src 'none'`. A configured site permits only the configured origin's `/robots.txt` path for connections because [Lighthouse checks it in the document's CSP context](https://github.com/GoogleChrome/lighthouse/issues/17292). A path rule cannot restrict query strings. Never send data to this endpoint. MMT itself issues no such requests, and browser tests check for zero network activity during tool processing. [Search crawlers fetch robots.txt directly](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec).
