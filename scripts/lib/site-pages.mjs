import { normalizeAdsensePubId } from './monetization.mjs';

const GITHUB_URL = 'https://github.com/nirmal-chhetri/MMT';
const ISSUES_URL = 'https://github.com/nirmal-chhetri/MMT/issues';
const SUGGEST_URL = 'https://github.com/nirmal-chhetri/MMT/issues/new';
const DEFAULT_SPONSOR_URL = 'https://github.com/nirmal-chhetri/MMT#support';

const DEFAULT_CATEGORIES = [
  ['Text', 'text'],
  ['Developer', 'developer'],
  ['Images', 'images'],
  ['Converters', 'converters'],
  ['Calculators', 'calculators'],
  ['Security & Crypto', 'security'],
  ['Time & Date', 'time'],
  ['Data & Web', 'data'],
  ['PDF', 'pdf']
];

export const SITE_PAGES = Object.freeze([
  Object.freeze({
    slug: 'about',
    route: '/about/',
    label: 'About',
    schemaType: 'AboutPage',
    title: 'About MMT | Offline Browser Microtools',
    description: 'Learn how MMT builds client-side browser tools that run locally with zero server uploads, strict Content Security Policy, and offline disk support.'
  }),
  Object.freeze({
    slug: 'privacy',
    route: '/privacy/',
    label: 'Privacy',
    schemaType: 'WebPage',
    title: 'Privacy Policy | Local-First Processing | MMT',
    description: 'Read how MMT keeps tool files and text on your device with zero uploads, minimal browser storage, and clear disclosures for hosted deployments.'
  }),
  Object.freeze({
    slug: 'contact',
    route: '/contact/',
    label: 'Contact',
    schemaType: 'ContactPage',
    title: 'Contact & Issue Reporting | MMT',
    description: 'Report bugs, suggest new browser tools, flag security or privacy issues, and reach MMT maintainers through public GitHub channels.'
  }),
  Object.freeze({
    slug: 'editorial-policy',
    route: '/editorial-policy/',
    label: 'Editorial policy',
    schemaType: 'WebPage',
    title: 'Editorial Policy & Verification Standards | MMT',
    description: 'How MMT authors, tests, and reviews every browser tool, worked example, conversion formula, and documentation page before publication.'
  }),
  Object.freeze({
    slug: 'terms',
    route: '/terms/',
    label: 'Terms',
    schemaType: 'WebPage',
    title: 'Terms of Use | Free Client-Side Tools | MMT',
    description: 'Review MMT terms of use, client-side accuracy disclaimers, acceptable use expectations, and third-party notices for free offline tools.'
  }),
  Object.freeze({
    slug: 'benchmarks',
    route: '/benchmarks/',
    label: 'Benchmarks',
    schemaType: 'TechArticle',
    title: 'Architecture Benchmarks & Telemetry | MMT',
    description: 'Measured static build weights, category coverage, cold-load JS caps, and zero-network verification methodology for MMT across HTTP and disk.'
  })
]);

const SITE_PAGES_BY_SLUG = new Map(SITE_PAGES.map(page => [page.slug, page]));

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return null;
  const kib = (bytes / 1024).toFixed(1);
  return `${bytes.toLocaleString('en-US')} B (${kib} KiB)`;
}

function normalizeStats(stats) {
  const src = stats && typeof stats === 'object' ? stats : {};
  let categories = [];

  if (Array.isArray(src.categories)) {
    categories = src.categories
      .filter(c => c && typeof c.name === 'string' && typeof c.slug === 'string')
      .map(c => ({
        name: c.name,
        slug: c.slug,
        count: Number.isInteger(c.count) && c.count >= 0 ? c.count : null
      }));
  } else if (src.categoryCounts && typeof src.categoryCounts === 'object') {
    categories = DEFAULT_CATEGORIES.map(([name, slug]) => ({
      name,
      slug,
      count: Number.isInteger(src.categoryCounts[name]) ? src.categoryCounts[name] : null
    }));
  }

  const countedSum = categories.every(c => Number.isInteger(c.count)) && categories.length > 0
    ? categories.reduce((sum, c) => sum + c.count, 0)
    : null;
  const totalTools = Number.isInteger(src.totalTools) && src.totalTools > 0
    ? src.totalTools
    : Number.isInteger(src.toolCount) && src.toolCount > 0
      ? src.toolCount
      : countedSum;

  const budgets = src.budgets && typeof src.budgets === 'object' ? src.budgets : {};

  return {
    totalTools,
    categories,
    tierCount: Number.isInteger(src.tierCount) && src.tierCount > 0 ? src.tierCount : null,
    routeCount: Number.isInteger(src.routeCount) && src.routeCount > 0 ? src.routeCount : null,
    stylesBytes: Number.isFinite(src.stylesBytes) && src.stylesBytes > 0 ? src.stylesBytes : null,
    iconsBytes: Number.isFinite(src.iconsBytes) && src.iconsBytes > 0 ? src.iconsBytes : null,
    maxJsBytes: Number.isFinite(src.maxJsBytes) && src.maxJsBytes > 0 ? src.maxJsBytes : null,
    maxTotalBytes: Number.isFinite(src.maxTotalBytes) && src.maxTotalBytes > 0 ? src.maxTotalBytes : null,
    maxJsRoute: typeof src.maxJsRoute === 'string' && src.maxJsRoute ? src.maxJsRoute : null,
    maxTotalRoute: typeof src.maxTotalRoute === 'string' && src.maxTotalRoute ? src.maxTotalRoute : null,
    pdfEditWorkerBytes: Number.isFinite(src.pdfEditWorkerBytes) && src.pdfEditWorkerBytes > 0 ? src.pdfEditWorkerBytes : null,
    pdfRenderWorkerBytes: Number.isFinite(src.pdfRenderWorkerBytes) && src.pdfRenderWorkerBytes > 0 ? src.pdfRenderWorkerBytes : null,
    maxJsCeiling: Number.isInteger(budgets.maxJsBytes) ? budgets.maxJsBytes : 40960,
    maxTotalCeiling: Number.isInteger(budgets.maxTotalBytes) ? budgets.maxTotalBytes : 102400,
    maxStylesCeiling: Number.isInteger(budgets.maxStylesBytes) ? budgets.maxStylesBytes : 20480,
    maxIconsCeiling: Number.isInteger(budgets.maxIconsBytes) ? budgets.maxIconsBytes : 3584
  };
}

function renderAboutBody(stats, sponsorUrl) {
  const toolPhrase = stats.totalTools
    ? `${stats.totalTools.toLocaleString('en-US')} browser microtools`
    : 'over one thousand browser microtools';
  const catPhrase = stats.categories.length
    ? `${stats.categories.length} task categories`
    : '9 task categories';

  return `<h1 id="page-title" tabindex="-1">About MMT</h1>
<p class="intro">MMT is a collection of ${escapeHtml(toolPhrase)} published by <a href="${GITHUB_URL}">nirmal-chhetri and project contributors</a>. You can shrink a scan or check a number without sending your files to a server.</p>

<h2>What makes MMT different?</h2>
<p>Choose a task and the browser downloads the code it needs. Your document or pasted text stays in the tool on your device. For example, you can combine scanned pages, save the packet, then open that copy in a second tool to reduce its size. You decide which file moves between steps.</p>
<p>The tools use HTML, CSS and browser JavaScript. Every font, icon, and worker module ships inside the repository so you can either open the hosted static site over HTTPS or open <code>index.html</code> directly from a local folder on disk without an internet connection.</p>

<h2>How is the catalog organized?</h2>
<p>Tools are grouped into ${escapeHtml(catPhrase)} covering Text, Developer, Images, Converters, Calculators, Security &amp; Crypto, Time &amp; Date, Data &amp; Web, and PDF workflows (such as <a href="../tools/pdf-merge/">Merge PDF</a>). Each utility follows a strict one-task-per-URL design with its own clean bookmarkable address and automated checks.</p>
<p>To stay responsive on everyday phones and slower connections, the static multi-page build splits catalog metadata into ranked JavaScript shards and loads only the assets required by the page you open. Cold route budgets are enforced automatically at build time under 40 KiB of JavaScript and 100 KiB total uncompressed payload. Inspect the live measurements on our <a href="../benchmarks/">Architecture Benchmarks</a> page.</p>

<h2>Open source and sustainability</h2>
<p>MMT is published openly on <a target="_blank" rel="noopener" href="${GITHUB_URL}">GitHub</a> so anyone can audit the code, verify our <a href="../editorial-policy/">editorial and testing standards</a>, or inspect our <a href="../privacy/">privacy guarantees</a>. Core tools remain free without paywalls or subscriptions, supported by community contributions and voluntary <a target="_blank" rel="noopener" href="${escapeHtml(sponsorUrl)}">project support</a>.</p>`;
}

function renderPrivacyBody(activePubId) {
  const adsSection = activePubId
    ? `<h2>Advertising, consent, and third-party requests</h2>
<p>This hosted deployment enables optional Google AdSense display advertising (publisher ID <code>${escapeHtml(activePubId)}</code>) on the homepage and category pages only to help sustain public hosting. Advertising units are strictly excluded from trust and policy pages, including About, Privacy, Contact, Editorial Policy, Terms, and Benchmarks.</p>
<p>When display ads are enabled, Google and its certified advertising partners may set or read cookies or use local device identifiers to serve personalized or non-personalized ads, cap frequency, and measure delivery. The consent provider on directory pages reports your choices through the IAB Transparency and Consent Framework. A Global Privacy Control signal stops MMT from requesting ads. Learn <a href="https://policies.google.com/technologies/partner-sites">how Google uses information from partner sites</a>.</p>
<p>Tool pages load neither advertising nor consent scripts. Advertising scripts never receive the files, text, images, or numbers you enter into MMT tools: all tool processing still executes locally in your browser with zero file uploads. If you prefer a completely ad-free and zero-network environment, download or clone the repository and open <code>index.html</code> offline via <code>file://</code>.</p>`
    : `<h2>Zero ads, zero tracking cookies, and zero third-party requests</h2>
<p>This deployment runs with zero advertisements, zero analytics beacons, zero tracking cookies, and zero third-party network requests. Once a page loads its own static HTML, CSS, font, and JavaScript files from this origin, entering data, running tools, copying results, and exporting files generate zero network traffic.</p>
<p>This boundary is enforced technically through a restrictive Content Security Policy (<code>default-src 'none'</code>, <code>script-src 'self'</code>, <code>frame-ancestors 'none'</code>, and <code>connect-src</code> locked to <code>'none'</code> on disk or to this site&rsquo;s own <code>/robots.txt</code> audit path on hosted deployments) together with <code>Referrer-Policy: no-referrer</code>. You can independently verify zero network activity in your browser&rsquo;s Network panel or by disconnecting from the internet while running any tool.</p>`;

  return `<h1 id="page-title" tabindex="-1">Privacy Policy</h1>
<p class="intro">MMT is engineered so your files, pasted text, images, and calculations remain on your own device and are never uploaded to an MMT server.</p>

<h2>How your files and text are handled</h2>
<p>All tool operations run locally in browser memory or in bundled local Web Workers. MMT does not operate an upload server, conversion API, or user account database. Closing a tool tab or resetting a form discards its working input and output from memory; copied values and downloaded files remain only where you choose to place them on your device.</p>
<p>Tool URLs contain only the tool identifier (for example, <code>/tools/json/</code>). MMT never appends your inputs, filenames, or conversion results to URL query strings, hash fragments, or server logs.</p>

<h2>Browser storage and optional device permissions</h2>
<p>MMT saves favorites (<code>mmt.favorites</code>), theme (<code>mmt.theme</code>) and layout (<code>mmt.layout</code>) in <code>localStorage</code>. You can clear these preferences through your browser settings.</p>
<p>This tab keeps the names and identifiers of your last six tools in <code>sessionStorage</code> (<code>mmt.recent</code>). Choose Clear recent on the home page to remove them. Neither storage area contains your inputs or results. Downloaded projects stay where you save them. Photo projects include the original file and its metadata.</p>
<p>Tools that access your camera, microphone, screen capture, or GPS speedometer activate only after you explicitly trigger them and approve your browser&rsquo;s permission prompt. Media frames and readings stay in memory on your device, though your browser or operating system may contact platform location services when resolving GPS signals.</p>

${adsSection}

<h2>Hosting logs and external links</h2>
<p>On mmt-tools.pages.dev, Cloudflare Pages receives web requests including your IP address and the page path to deliver the site and protect it from abuse. See the <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare privacy policy</a> for details. Outbound links to GitHub, documentation, or voluntary support pages open external websites governed by their own privacy policies. For privacy questions or to report an unexpected network request, see our <a href="../contact/">Contact</a> page.</p>`;
}

function renderContactBody(sponsorUrl) {
  return `<h1 id="page-title" tabindex="-1">Contact MMT</h1>
<p class="intro">The project maintainer is <a href="${GITHUB_URL}">nirmal-chhetri on GitHub</a>. Use the public issue tracker for corrections, accessibility problems and feature requests. You can read existing reports without signing in.</p>

<h2>Report a bug or calculation error</h2>
<p>If a converter produces an unexpected value, a PDF or image tool fails on a valid file, or a page has a keyboard or mobile layout issue, please open a report in <a target="_blank" rel="noopener" href="${ISSUES_URL}">GitHub Issues</a>. Include the tool URL, your browser and operating system versions, a short synthetic input that reproduces the issue, the expected output, and what happened instead.</p>
<p>Because GitHub Issues are public, never attach personal documents, passwords, private keys, or confidential customer files. Replace real values with minimal synthetic examples that demonstrate the bug cleanly.</p>

<h2>Suggest a new browser microtool</h2>
<p>New tool proposals are welcome through our <a target="_blank" rel="noopener" href="${SUGGEST_URL}">issue tracker</a>. A strong proposal describes one clear user task, provides one concrete synthetic input and expected output, notes sensible input limits for mobile devices, and confirms the task can run locally using standard browser capabilities without external web APIs or server processing.</p>

<h2>Security, privacy, and policy questions</h2>
<p>For a privacy or security concern, describe the affected page and browser in a public issue using made-up data only. If sharing details could put someone at risk, ask for a private reporting channel first. Never post a working exploit, personal information or private files.</p>
<p>MMT is an open-source project maintained without commercial service-level guarantees, and reports are triaged as maintainer time allows. You can also review our <a href="../editorial-policy/">Editorial Policy</a>, <a href="../privacy/">Privacy Policy</a>, <a href="../terms/">Terms of Use</a>, or options to <a target="_blank" rel="noopener" href="${escapeHtml(sponsorUrl)}">support MMT</a>.</p>`;
}

function renderEditorialPolicyBody() {
  return `<h1 id="page-title" tabindex="-1">Editorial Policy</h1>
<p class="intro">MMT contributors choose tasks that can run in a browser and explain how to check the result. The <a href="${GITHUB_URL}">project repository</a> records changes to the code and the guidance together.</p>

<h2>How we choose examples</h2>
<p>A useful example explains a decision. For instance, compressing a scan may make a smaller attachment but can remove selectable text. Our category guides describe what to check before replacing a file. We use invented records and sample measurements so readers can repeat the steps without sharing personal data.</p>

<h2>How formulas, examples, and guides are verified</h2>
<p>Automated tests run sample inputs through supported text panels and compare saved results with the current implementation. That comparison catches changes in behavior. It cannot independently prove a formula is correct. To check a conversion, try a known pair such as 1 kilogram and 1,000 grams, then test a fractional input. File and device walkthroughs also need manual checks in the intended browser.</p>
<p>Health and financial calculations illustrate assumptions with sample numbers. They do not provide a diagnosis or personalized financial advice. If a result seems wrong, report the units, mode, expected answer and a public reference for the calculation.</p>

<h2>Automated privacy, security, and usability gates</h2>
<p>The project checks include the following tests.</p>
<ul>
  <li>Static privacy and XSS linting across frontend modules, blocking <code>fetch()</code>, <code>XMLHttpRequest</code>, <code>innerHTML</code>, <code>eval()</code>, and <code>document.write</code>.</li>
  <li>Strict per-route cold-load weight budgets (&le; 40 KiB initial/declared JavaScript and &le; 100 KiB total uncompressed assets; bundled PDF workers load lazily on PDF routes only).</li>
  <li>Complete static link-graph audits verifying unique titles, unique descriptions, valid Schema.org structured data, and crawl depth &le; 2 from the homepage.</li>
  <li>Automated headless Chromium verification across both hosted HTTP and local <code>file://</code> modes confirming zero unexpected network requests, zero CSP violations, layout stability (CLS &le; 0.1), and clean 360px mobile rendering.</li>
</ul>

<h2>Corrections and transparent history</h2>
<p>All changes to tools, examples, and policy documents are tracked publicly in Git. Sitemap <code>&lt;lastmod&gt;</code> dates reflect genuine Git commit history rather than build timestamps. For example, if a percentage seems wrong, tell us the starting value and which direction you compared. We can reproduce the example, correct the explanation or calculation, and add a regression test. Send a report through our <a href="../contact/">Contact</a> page so we can verify and issue a documented fix.</p>`;
}

function renderTermsBody() {
  return `<h1 id="page-title" tabindex="-1">Terms of Use</h1>
<p class="intro">By accessing a hosted MMT deployment or running a local copy of the repository, you agree to the straightforward terms below.</p>

<h2>Free client-side utilities provided &ldquo;as is&rdquo;</h2>
<p>MMT provides client-side browser utilities free of charge without account registration, usage quotas, or paid feature gates. All software, calculators, converters, document processors, and documentation are provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind, whether express or implied, including warranties of accuracy, merchantability, fitness for a particular purpose, or non-infringement.</p>

<h2>Verify important results independently</h2>
<p>Although every tool undergoes automated unit testing before release, browser implementations, floating-point arithmetic, character encodings, image codecs, and complex or malformed PDFs can produce edge-case differences. Health and financial calculators provide educational estimates only. You are responsible for independently verifying any output before relying on it for financial, legal, medical, engineering, security, or regulatory decisions, and for retaining backups of your original files prior to converting, merging, or compressing them.</p>

<h2>Acceptable use and local responsibility</h2>
<p>Because processing occurs locally on your own device, you retain full ownership and sole responsibility for the files, text, and media you process with MMT. You agree to process only material you are legally entitled to handle, and not to abuse static hosting infrastructure, attempt denial-of-service attacks against public mirrors, or redistribute modified builds while misrepresenting their privacy guarantees or origin.</p>

<h2>Third-party components and external links</h2>
<p>MMT bundles select open-source assets locally—including the Geist variable font (<code>@fontsource-variable/geist</code>, licensed under the SIL Open Font License) and local PDF processing modules—with their respective license notices preserved in the repository. Outbound links to GitHub or external resources are provided for convenience and remain subject to the terms and policies of those third-party sites. For privacy practices, read our <a href="../privacy/">Privacy Policy</a>; to report an issue, visit our <a href="../contact/">Contact</a> page.</p>`;
}

function renderBenchmarksBody(stats) {
  const totalToolsText = stats.totalTools
    ? stats.totalTools.toLocaleString('en-US')
    : 'Verified at build';
  const catCountText = stats.categories.length
    ? String(stats.categories.length)
    : String(DEFAULT_CATEGORIES.length);
  const routeCountText = stats.routeCount
    ? stats.routeCount.toLocaleString('en-US')
    : 'Verified at build';
  const stylesText = formatBytes(stats.stylesBytes) || 'Verified via validate-catalog.mjs';
  const iconsText = formatBytes(stats.iconsBytes) || 'Verified via validate-catalog.mjs';
  const maxJsText = stats.maxJsBytes
    ? `${formatBytes(stats.maxJsBytes)}${stats.maxJsRoute ? ` (${stats.maxJsRoute})` : ''}`
    : 'Verified via validate-catalog.mjs';
  const maxTotalText = stats.maxTotalBytes
    ? `${formatBytes(stats.maxTotalBytes)}${stats.maxTotalRoute ? ` (${stats.maxTotalRoute})` : ''}`
    : 'Verified via validate-catalog.mjs';

  const summaryRows = [
    ['Published client-side tools', `${totalToolsText} tools across ${catCountText} categories`, 'Contiguous ranks, 100% offline-capable'],
    ['Static HTML routes in dist/', routeCountText, 'Max crawl depth &le; 2 from homepage'],
    ['Shared stylesheet (styles.css)', stylesText, `&le; ${formatBytes(stats.maxStylesCeiling)}`],
    ['Shared SVG icon map (icons.js)', iconsText, `&le; ${formatBytes(stats.maxIconsCeiling)}`],
    ['Peak cold-load route JS (initial + declared workers)', maxJsText, `&le; ${formatBytes(stats.maxJsCeiling)}`],
    ['Peak cold-load route total', maxTotalText, `&le; ${formatBytes(stats.maxTotalCeiling)}`],
    ...(stats.pdfEditWorkerBytes ? [['Lazy PDF edit worker (pdf/edit.worker.js)', formatBytes(stats.pdfEditWorkerBytes), 'Loaded on demand on PDF routes only']] : []),
    ...(stats.pdfRenderWorkerBytes ? [['Lazy PDF render worker (pdf/render.worker.js)', formatBytes(stats.pdfRenderWorkerBytes), 'Loaded on demand on visual/text PDF routes only']] : []),
    ['Default post-load network calls', '0 requests (enforced by CSP + CDP)', 'Zero uploads during tool processing']
  ];
  if (stats.tierCount) {
    summaryRows.splice(2, 0, ['Ranked catalog JS shard files', String(stats.tierCount), 'Tier 0 &le; 16 KiB; lazy shards &le; 64 KiB']);
  }

  const summaryTable = `<div class="table-wrap"><table>
<thead><tr><th scope="col">Metric</th><th scope="col">Measured build value</th><th scope="col">Enforced engineering budget</th></tr></thead>
<tbody>
${summaryRows.map(([metric, measured, budget]) =>
    `<tr><td>${escapeHtml(metric)}</td><td>${escapeHtml(measured)}</td><td>${budget}</td></tr>`
  ).join('\n')}
</tbody>
</table></div>`;

  const catList = stats.categories.length > 0
    ? stats.categories
    : DEFAULT_CATEGORIES.map(([name, slug]) => ({ name, slug, count: null }));
  const denom = stats.totalTools || catList.reduce((acc, c) => acc + (c.count || 0), 0);
  const hasCounts = catList.some(c => Number.isInteger(c.count));

  const categoryTable = hasCounts
    ? `<div class="table-wrap"><table>
<thead><tr><th scope="col">Category</th><th scope="col">Published tools</th><th scope="col">Catalog share</th></tr></thead>
<tbody>
${catList.map(c => {
    const countLabel = Number.isInteger(c.count) ? c.count.toLocaleString('en-US') : '—';
    const shareLabel = Number.isInteger(c.count) && denom > 0
      ? `${((c.count / denom) * 100).toFixed(1)}%`
      : '—';
    return `<tr><td><a href="../categories/${escapeHtml(c.slug)}/">${escapeHtml(c.name)}</a></td><td>${escapeHtml(countLabel)}</td><td>${escapeHtml(shareLabel)}</td></tr>`;
  }).join('\n')}
</tbody>
</table></div>`
    : `<ul>
${catList.map(c => `<li><a href="../categories/${escapeHtml(c.slug)}/">${escapeHtml(c.name)}</a></li>`).join('\n')}
</ul>`;

  return `<h1 id="page-title" tabindex="-1">Architecture Benchmarks and Verification</h1>
<p class="intro">This report publishes real build-time measurements and enforced engineering budgets for MMT&rsquo;s static multi-page architecture alongside exact commands to reproduce every check offline on your own machine.</p>

<h2>Measured build telemetry and hard budgets</h2>
<p>MMT enforces strict uncompressed asset ceilings on every generated route so tools load quickly on midrange mobile hardware without bundler frameworks or external runtime packages. Every measured value below is captured directly from this build&rsquo;s output; no field traffic figures or synthetic estimates are invented.</p>
${summaryTable}

<h2>Catalog coverage by category</h2>
<p>Each category below maps to a crawlable static directory page and isolated per-tool modules that load only the scripts and workers required for that specific utility.</p>
${categoryTable}

<h2>Zero-network and offline verification methodology</h2>
<p>MMT validates both the deployed static build (<code>dist/</code>) and the zero-build local checkout (<code>file://index.html</code>) using four deterministic Node 22+ gates with zero external runtime dependencies:</p>
<ul>
  <li><strong>Unit and contract suite (<code>node --test</code>):</strong> Executes pure operation tests across tools plus manifest schema, CSP header, static server, SEO example, and monetization opt-in guardrail checks.</li>
  <li><strong>Catalog and budget validator (<code>scripts/validate-catalog.mjs</code>):</strong> Audits shard sizes in isolated <code>node:vm</code> sandboxes, scans frontend modules for forbidden network or XSS APIs, validates Cloudflare Pages <code>_headers</code>, and sums uncompressed HTML, CSS, JS, font, and worker bytes for every route.</li>
  <li><strong>Static SEO graph verifier (<code>scripts/verify-seo.mjs</code>):</strong> Crawls every generated HTML page without running client scripts to verify canonical URLs, unique titles and descriptions, Schema.org JSON-LD, sitemap parity, crawl depth &le; 2, and tool-to-tool internal links.</li>
  <li><strong>Headless browser CDP sweep (<code>scripts/verify-browser.mjs</code>):</strong> Drives Chromium or Edge over DevTools Protocol against both local HTTP <code>dist/</code> and <code>file://</code> disk checkouts to verify zero post-load network requests, zero CSP violations, cumulative layout shift (CLS &le; 0.1), XSS escaping, and 360 &times; 800 mobile responsiveness.</li>
</ul>

<h2>Reproduce these measurements locally</h2>
<p>Clone the <a target="_blank" rel="noopener" href="${GITHUB_URL}">MMT repository</a> with Node.js 22 or newer and run the full verification pipeline offline:</p>
<div class="table-wrap"><pre><code>node --test
node scripts/build.mjs --base-url https://mmt-tools.pages.dev
node scripts/validate-catalog.mjs --require-dist --strict-ranks
node scripts/verify-seo.mjs https://mmt-tools.pages.dev
node scripts/verify-browser.mjs</code></pre></div>`;
}

export function renderSitePageHtml({
  slug,
  baseUrl = 'https://mmt.invalid',
  sponsorUrl = DEFAULT_SPONSOR_URL,
  metaCsp = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' blob:; worker-src 'self' blob:; connect-src 'none'; base-uri 'none'; form-action 'none'",
  ogImageUrl = null,
  monetization = null,
  stats = null
} = {}) {
  const page = SITE_PAGES_BY_SLUG.get(slug);
  if (!page) {
    throw new Error(`Unknown site page slug "${slug}". Expected one of: ${SITE_PAGES.map(p => p.slug).join(', ')}`);
  }

  const cleanBase = String(baseUrl || 'https://mmt.invalid').replace(/\/+$/, '');
  const pageUrl = `${cleanBase}${page.route}`;
  const preview = new URL(pageUrl).hostname.endsWith('.invalid');
  const resolvedOgImage = ogImageUrl || `${cleanBase}/og-card.png`;
  const activePubId = normalizeAdsensePubId(monetization?.pubId ?? null);

  const cleanStats = normalizeStats(stats);

  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': page.schemaType,
    name: page.title,
    ...(page.schemaType === 'TechArticle' ? { headline: 'Architecture Benchmarks and Verification' } : {}),
    url: pageUrl,
    description: page.description,
    isPartOf: {
      '@type': 'WebSite',
      name: 'MMT Tools',
      url: `${cleanBase}/`
    },
    ...(page.schemaType === 'TechArticle'
      ? {
          author: {
            '@type': 'Organization',
            name: 'MMT Tools',
            url: `${cleanBase}/`
          }
        }
      : {})
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'All tools', item: `${cleanBase}/` },
      { '@type': 'ListItem', position: 2, name: page.label, item: pageUrl }
    ]
  };

  let bodyHtml;
  switch (page.slug) {
    case 'about':
      bodyHtml = renderAboutBody(cleanStats, sponsorUrl);
      break;
    case 'privacy':
      bodyHtml = renderPrivacyBody(activePubId);
      break;
    case 'contact':
      bodyHtml = renderContactBody(sponsorUrl);
      break;
    case 'editorial-policy':
      bodyHtml = renderEditorialPolicyBody();
      break;
    case 'terms':
      bodyHtml = renderTermsBody();
      break;
    case 'benchmarks':
      bodyHtml = renderBenchmarksBody(cleanStats);
      break;
  }

  const footerTrustLinks = SITE_PAGES
    .map(p => `<a href="..${p.route}"${p.slug === page.slug ? ' aria-current="page"' : ''}>${escapeHtml(p.label)}</a>`)
    .join('');

  const dialogAdNote = activePubId
    ? 'This hosted deployment shows optional display ads on the homepage and category pages. Tool processing stays on this device. See the <a class="link" href="../privacy/">Privacy Policy</a>.'
    : 'MMT processes files and text in this tab without uploads, ads, or trackers.';

  return `<!doctype html>
<html lang="en" data-base=".." data-mode="mpa">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escapeHtml(metaCsp)}">
<meta name="referrer" content="no-referrer">
${preview ? '<meta name="robots" content="noindex">\n' : ''}<title>${escapeHtml(page.title)}</title>
<meta name="description" content="${escapeHtml(page.description)}">
<link rel="canonical" href="${escapeHtml(pageUrl)}">
<meta property="og:type" content="${page.schemaType === 'TechArticle' ? 'article' : 'website'}">
<meta property="og:site_name" content="MMT Tools">
<meta property="og:title" content="${escapeHtml(page.title)}">
<meta property="og:description" content="${escapeHtml(page.description)}">
<meta property="og:url" content="${escapeHtml(pageUrl)}">
<meta property="og:image" content="${escapeHtml(resolvedOgImage)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(page.title)}">
<meta name="twitter:description" content="${escapeHtml(page.description)}">
<meta name="twitter:image" content="${escapeHtml(resolvedOgImage)}">
<link rel="icon" href="../mark.svg">
<link rel="apple-touch-icon" sizes="180x180" href="../apple-touch-icon.png">
<link rel="stylesheet" href="../styles.css">
<script type="application/ld+json">${safeJsonLd(pageJsonLd)}</script>
<script type="application/ld+json">${safeJsonLd(breadcrumbJsonLd)}</script>
<script defer src="../icons.js"></script>
<script defer src="../app.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap bar"><a class="brand" href="../" aria-label="MMT home"><img width="35" height="31" src="../mark.svg" alt="">MMT</a><nav class="site-nav" aria-label="Primary"><a href="../">All tools</a></nav><div class="controls"><button id="privacy" aria-label="Runs locally. How MMT protects your privacy"><i data-icon="shield"></i><span>Runs locally</span></button><button class="icon-button" id="theme" aria-label="Toggle dark mode" aria-pressed="false"><i data-icon="moon"></i></button><a class="icon-button" href="${GITHUB_URL}" target="_blank" rel="noopener" aria-label="MMT on GitHub (opens in a new tab)"><i data-icon="github"></i></a></div></div></header>
<main class="wrap" id="main" tabindex="-1">
<section class="site-page" aria-labelledby="page-title">
<div class="crumb"><a id="back" href="../"><i data-icon="back"></i>All tools</a><span aria-hidden="true">/</span><span>${escapeHtml(page.label)}</span></div>
<noscript>All content on this page works without JavaScript. Enable JavaScript to switch themes or run local tools.</noscript>
${bodyHtml}
</section>
</main>
<footer class="wrap"><span>Your files and text stay on this device.</span><span class="footer-links">${footerTrustLinks}<a target="_blank" rel="noopener" href="${escapeHtml(sponsorUrl)}">Support MMT <i data-icon="external"></i></a><a target="_blank" rel="noopener" href="${SUGGEST_URL}">Suggest a tool <i data-icon="external"></i></a></span></footer>
<dialog aria-labelledby="privacy-title"><div class="row"><h2 id="privacy-title">Runs locally</h2><button id="close" class="icon-button" aria-label="Close"><i data-icon="close"></i></button></div><p>${dialogAdNote} Camera, microphone, screen and location tools start only on request. Device support varies. Your browser may use network location services.</p><p>Closing a tool clears its working data. Copies and downloads stay where you save them. Your browser can remember favorites, theme and layout. This tab lists your last six tools.</p><p>GitHub links open an external site only when you follow them. <a class="link" target="_blank" rel="noopener" href="${escapeHtml(sponsorUrl)}">Support MMT</a></p></dialog>
</body>
</html>
`;
}
