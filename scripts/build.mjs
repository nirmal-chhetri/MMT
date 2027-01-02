import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CATEGORIES,
  buildCatalogArtifacts,
  categoryToSlug,
  isMainModule
} from './lib/manifest.mjs';
import {
  generateHeadersContent,
  hostedPolicy,
  loadCspPolicy,
  monetizedHostedPolicy
} from './lib/csp.mjs';
import { collectLastMod } from './lib/lastmod.mjs';
import {
  ADS_LOADER_JS,
  adConfiguration,
  adsTxtContent,
  monetizedCspExtensions,
  normalizeAdsensePubId,
  normalizeCmpScriptUrl
} from './lib/monetization.mjs';
import { relatedTools } from './lib/related-tools.mjs';
import { SITE_PAGES, renderSitePageHtml } from './lib/site-pages.mjs';
import { toolExample } from './lib/tool-examples.mjs';
import {
  escapeXml,
  renderCategoryHtml,
  renderHomeStart,
  renderHubHtml,
  renderToolHtml
} from './lib/html-templates.mjs';
import { normalizeIndexNowKey } from './notify-indexnow.mjs';
import { measureHtmlRoute } from './validate-catalog.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Never publish a canonical URL for a guessed deployment.
const DEFAULT_BASE_URL = process.env.MMT_PUBLIC_URL || 'https://mmt.invalid';
const DEFAULT_SPONSOR_URL = 'https://github.com/nirmal-chhetri/MMT#support';
const TEST_FILE_RE = /(?:\.test|\.spec)\.[cm]?js$/i;

export function normalizeHttpUrl(rawUrl, label, { stripTrailingSlash = false } = {}) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw new Error(`Invalid ${label}: URL must be a non-empty string`);
  }
  if (/[\r\n\t\s]/.test(rawUrl)) {
    throw new Error(`Invalid ${label} "${rawUrl}": whitespace or control characters are not allowed`);
  }
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid ${label} "${rawUrl}": must be an absolute http(s) URL`);
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(`Invalid ${label} "${rawUrl}": protocol must be https: or http:`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`Invalid ${label} "${rawUrl}": embedded credentials are not allowed`);
  }
  if (stripTrailingSlash && (/[?#\\]/.test(rawUrl) || parsed.hostname.includes('*'))) {
    throw new Error(`Invalid ${label}: use a site URL without a query, fragment, wildcard or backslash`);
  }
  return stripTrailingSlash ? parsed.href.replace(/\/+$/, '') : rawUrl;
}

export function parseBuildArgs(argv) {
  let baseUrl = DEFAULT_BASE_URL;
  let sponsorUrl = DEFAULT_SPONSOR_URL;
  let indexNowKey = process.env.MMT_INDEXNOW_KEY || null;
  let adsensePubId = process.env.MMT_ADSENSE_PUB_ID || null;
  let adsenseSlot = process.env.MMT_ADSENSE_SLOT || null;
  let cmpScriptUrl = process.env.MMT_CMP_SCRIPT_URL || null;

  for (let i = 0; i < argv.length; i++) {
    const raw = argv[i];
    if (raw === '--help' || raw === '-h') {
      console.log(
        'Usage: node scripts/build.mjs [--base-url <url>] [--sponsor-url <url>] [--indexnow-key <key>] [--adsense-pub <pub-id>] [--adsense-slot <unit-id>] [--cmp-script <url>]'
      );
      process.exit(0);
    }

    let flag = raw;
    let value;
    const eqIdx = raw.indexOf('=');
    if (eqIdx !== -1 && raw.startsWith('--')) {
      flag = raw.slice(0, eqIdx);
      value = raw.slice(eqIdx + 1);
    } else if (raw.startsWith('--')) {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) {
        throw new Error(`Missing value for ${raw}`);
      }
      value = argv[++i];
    } else {
      throw new Error(`Unexpected positional argument: "${raw}"`);
    }

    if (flag === '--base-url') {
      baseUrl = value;
    } else if (flag === '--sponsor-url') {
      sponsorUrl = value;
    } else if (flag === '--indexnow-key') {
      indexNowKey = value;
    } else if (flag === '--adsense-pub') {
      adsensePubId = value;
    } else if (flag === '--adsense-slot') {
      adsenseSlot = value;
    } else if (flag === '--cmp-script') {
      cmpScriptUrl = value;
    } else {
      throw new Error(`Unknown option: "${flag}"`);
    }
  }

  const normalizedKey = indexNowKey && String(indexNowKey).trim()
    ? normalizeIndexNowKey(String(indexNowKey))
    : null;

  return {
    baseUrl: normalizeHttpUrl(baseUrl, '--base-url', { stripTrailingSlash: true }),
    sponsorUrl: normalizeHttpUrl(sponsorUrl, '--sponsor-url'),
    indexNowKey: normalizedKey,
    adsenseSlot,
    adsensePubId: normalizeAdsensePubId(adsensePubId),
    cmpScriptUrl: normalizeCmpScriptUrl(cmpScriptUrl)
  };
}

function writeFileEnsuringDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function copyFileEnsuringDir(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDirFiltered(srcDir, destDir, predicate) {
  if (!fs.existsSync(srcDir)) return;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirFiltered(srcPath, destPath, predicate);
    } else if (predicate(entry.name, srcPath)) {
      copyFileEnsuringDir(srcPath, destPath);
    }
  }
}

function sitemapXml(entries, index = false) {
  const root = index ? 'sitemapindex' : 'urlset';
  const item = index ? 'sitemap' : 'url';
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...entries.map(entry => {
      const loc = typeof entry === 'string' ? entry : entry.loc;
      const lastmod = typeof entry === 'string' ? null : entry.lastmod;
      const modTag = lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : '';
      return `  <${item}><loc>${escapeXml(loc)}</loc>${modTag}</${item}>`;
    }),
    `</${root}>`,
    ''
  ].join('\n');
}

function writeSitemaps(distDir, baseUrl, records, lastMod) {
  const mkEntry = route => ({
    loc: `${baseUrl}${route}`,
    lastmod: lastMod.forRoute(route)
  });

  const directory = [
    mkEntry('/'),
    ...CATEGORIES.map(cat => mkEntry(`/categories/${categoryToSlug(cat)}/`)),
    ...SITE_PAGES.map(page => mkEntry(page.route))
  ];
  // Keep all files at the origin root so they can list /tools/ and /categories/.
  const groups = new Map([['directory', directory]]);
  for (const cat of CATEGORIES) groups.set(categoryToSlug(cat), []);
  const allEntries = [...directory];
  for (const { meta } of records) {
    const entry = mkEntry(meta.route);
    groups.get(categoryToSlug(meta.category)).push(entry);
    allEntries.push(entry);
  }
  const children = [];
  for (const [slug, pages] of groups) {
    if (!pages.length) continue;
    const name = 'sitemap-' + slug + '.xml';
    writeFileEnsuringDir(path.join(distDir, name), sitemapXml(pages));
    children.push({
      loc: `${baseUrl}/${name}`,
      lastmod: lastMod.maxDate(pages.map(p => p.lastmod))
    });
  }
  writeFileEnsuringDir(path.join(distDir, 'sitemap-index.xml'), sitemapXml(children, true));
  // The flat XML lists every page without an index-to-child fetch.
  writeFileEnsuringDir(path.join(distDir, 'sitemap.xml'), sitemapXml(allEntries));
  writeFileEnsuringDir(path.join(distDir, 'sitemap.txt'), allEntries.map(e => e.loc).join('\n') + '\n');
}

function buildLlmsTxt(baseUrl, records) {
  const categorySummaries = {
    text: 'Write notes, count words, change case, spin a choice wheel or compare text.',
    developer: 'Format JSON, test regular expressions and work with code, URLs and encodings.',
    images: 'Compress to target KB, resize, blur/censor, make passport photos, favicons, strip EXIF or convert SVG locally.',
    converters: 'Convert measurements, temperatures, file sizes and other units.',
    calculators: 'Calculate percentages, SIP returns, CGPA, loans and everyday math problems.',
    security: 'Generate passwords, calculate file hashes and inspect encoded data.',
    time: 'Start a countdown or stopwatch, compare dates and convert timestamps across time zones.',
    data: 'Create Wi-Fi QR codes, QR codes and barcodes, convert CSV files and work with web formats.',
    pdf: 'Compress PDFs to target KB, merge, split, rotate, sign and convert pages locally.'
  };
  const flagship = records
    .map(r => r.meta)
    .filter(m => m.rank <= 50)
    .sort((a, b) => a.rank - b.rank);
  const categoryLines = CATEGORIES.map(cat => {
    const slug = categoryToSlug(cat);
    const count = records.filter(r => r.meta.category === cat).length;
    return `- [${cat}](${baseUrl}/categories/${slug}/) (${count} tools): ${categorySummaries[slug] || ''}`;
  });
  const toolLines = flagship.map(m => `- [${m.name}](${baseUrl}${m.route}): ${m.description}`);
  return [
    '# MMT Tools — Free Offline Browser Tools',
    '',
    `> ${records.length} free browser tools across ${CATEGORIES.length} categories; 100% client-side with zero file uploads, no accounts, no watermarks, and full offline support.`,
    '',
    '## Privacy and technical guarantees',
    '',
    '- 100% client-side execution in the browser using plain HTML, CSS, JavaScript and local Web Workers.',
    '- Strict Content Security Policy with zero network requests during tool processing.',
    '- Free with no sign-up, no watermarks, and no artificial hourly task limits.',
    '- Works offline from a local checkout (`index.html`) or self-hosted via the included `Dockerfile` (`docker build` / `docker run`) with zero network calls.',
    '',
    '## Categories',
    '',
    ...categoryLines,
    '',
    '## Flagship tools',
    '',
    ...toolLines,
    '',
    '## Documentation and policies',
    '',
    `- [About MMT Tools](${baseUrl}/about/)`,
    `- [Privacy policy](${baseUrl}/privacy/)`,
    `- [Benchmarks](${baseUrl}/benchmarks/)`,
    `- [Full sitemap](${baseUrl}/sitemap.xml)`,
    ''
  ].join('\n');
}

export function runBuild(rootDir = ROOT_DIR, options = {}) {
  const baseUrl = normalizeHttpUrl(options.baseUrl ?? DEFAULT_BASE_URL, 'baseUrl', { stripTrailingSlash: true });
  const sponsorUrl = normalizeHttpUrl(options.sponsorUrl ?? DEFAULT_SPONSOR_URL, 'sponsorUrl');
  const omitDeadMpaSections = options.omitDeadMpaSections ?? true;
  const isPreview = new URL(baseUrl).hostname.endsWith('.invalid');
  const validIndexNowKey = options.indexNowKey && String(options.indexNowKey).trim()
    ? normalizeIndexNowKey(String(options.indexNowKey))
    : null;
  const { publisher, monetization } = adConfiguration(baseUrl, options);
  // Public site ownership only. Never use the review ID to enable display ads.
  const reviewPublisher = publisher || (baseUrl === 'https://mmt-tools.pages.dev'
    ? 'pub-4497731906922376'
    : null);

  const basePolicy = loadCspPolicy(rootDir);
  const firstPartyPolicy = hostedPolicy(basePolicy, baseUrl);
  const policy = monetization
    ? monetizedHostedPolicy(basePolicy, baseUrl, monetizedCspExtensions(monetization.pubId, monetization.cmpScriptUrl))
    : firstPartyPolicy;
  const metaCsp = policy.baselineMetaPolicy.serialized;
  const { records, manifest, tierFiles, searchIndexFiles } = buildCatalogArtifacts(rootDir);
  const lastMod = collectLastMod(rootDir);

  // 1. Committed catalog manifest and shards (for zero-build file:// checkout)
  writeFileEnsuringDir(
    path.join(rootDir, 'catalog', 'manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n'
  );
  // Remove stale tier shards (tier-*.js) and search partitions (search-index*.js)
  const shardsDir = path.join(rootDir, 'shards');
  if (fs.existsSync(shardsDir)) {
    for (const entry of fs.readdirSync(shardsDir)) {
      const relKey = `shards/${entry}`;
      if (/^tier-\d+(?:-\d+)?\.js$/.test(entry) && !tierFiles.has(relKey)) {
        fs.rmSync(path.join(shardsDir, entry), { force: true });
      } else if (/^search-index(?:-\d+)?\.js$/.test(entry) && !searchIndexFiles.has(relKey)) {
        fs.rmSync(path.join(shardsDir, entry), { force: true });
      }
    }
  }
  for (const [relPath, shard] of tierFiles.entries()) {
    writeFileEnsuringDir(path.join(rootDir, relPath), shard.content);
  }
  for (const [relPath, part] of searchIndexFiles.entries()) {
    writeFileEnsuringDir(path.join(rootDir, relPath), part.content);
  }

  // 2. Rebuild dist/
  const distDir = path.join(rootDir, 'dist');
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });

  for (const staticFile of ['home.css', 'home.js', 'icons.js', 'app.js', 'workspace.js', 'images.js', 'mark.svg', 'apple-touch-icon.png', 'og-card.png']) {
    const src = path.join(rootDir, staticFile);
    if (fs.existsSync(src)) {
      copyFileEnsuringDir(src, path.join(distDir, staticFile));
    }
  }
  // Tool routes don't mount the directory or the offline hash router.
  const app = fs.readFileSync(path.join(rootDir, 'app.js'), 'utf8');
  writeFileEnsuringDir(path.join(distDir, 'tool.js'), app.replace(/\/\/ directory:start[\s\S]*?\/\/ directory:end\r?\n/g, ''));
  // Only file:// switches between directory and editor in the same document.
  const css = fs.readFileSync(path.join(rootDir, 'styles.css'), 'utf8');
  const toolCss = css.replace(/\/\* Directory only \*\/[\s\S]*?\/\* End directory \*\//, '');
  writeFileEnsuringDir(path.join(distDir, 'styles.css'), toolCss);
  const directoryCss = css.replace(/\/\* Panels only \*\/[\s\S]*?\/\* End panels \*\//, '');
  writeFileEnsuringDir(path.join(distDir, 'directory.css'), directoryCss);
  copyDirFiltered(path.join(rootDir, 'pdf'), path.join(distDir, 'pdf'), () => true);
  copyDirFiltered(path.join(rootDir, 'fonts'), path.join(distDir, 'fonts'), () => true);
  copyDirFiltered(path.join(rootDir, 'shards'), path.join(distDir, 'shards'), name => name.endsWith('.js'));
  copyDirFiltered(
    path.join(rootDir, 'tools'),
    path.join(distDir, 'tools'),
    name => (name.endsWith('.js') || name.endsWith('.css')) && !TEST_FILE_RE.test(name)
  );
  // Compact indentation on the image routes. Leave files containing multiline
  // string syntax intact, since leading spaces can be significant there.
  for (const name of ['images.js','tools/images/compress/core.js','tools/images/photo-editor/panel.js','tools/images/workflow.js','tools/images/project.js']) {
    const filename = path.join(distDir,name);
    if (!fs.existsSync(filename)) continue;
    const source = fs.readFileSync(filename,'utf8');
    if (!/[`]|\\\r?\n/.test(source)) fs.writeFileSync(filename,source.replace(/^[ \t]+/gm,''));
  }

  // Opt-in monetization assets (never emitted on default or preview builds)
  if (reviewPublisher) writeFileEnsuringDir(path.join(distDir, 'ads.txt'), adsTxtContent(reviewPublisher));
  if (monetization) {
    writeFileEnsuringDir(path.join(distDir, 'ads.js'), ADS_LOADER_JS);
  }

  // 3. Emit Hub (Tier-0 SSR cap to protect 100 KiB cold-load budget), Category, and Tool MPA HTML pages
  const tools = records.map(r => r.meta);
  const knownToolIds = new Set(tools.map(t => t.id));
  const hubTier0Tools = tools.filter(t => t.tier === 0);
  const offlinePath = path.join(rootDir, 'index.html');
  const offline = fs.readFileSync(offlinePath, 'utf8');
  const updated = offline.replace(/<!-- home:start -->[\s\S]*?<!-- home:end -->/,
    () => '<!-- home:start -->\n' + renderHomeStart(tools, true) + '\n<!-- home:end -->');
  if (updated !== offline) writeFileEnsuringDir(offlinePath, updated);
  const pickRelated = relatedTools(tools);
  // Category pages already contain their first cards. Avoid shipping the
  // homepage's unrelated tools and use that space for a complete HTML index.
  const categoryIndex = {
    categories: CATEGORIES,
    shards: [...tierFiles.keys()].filter(file => file !== 'shards/tier-0.js')
  };
  writeFileEnsuringDir(path.join(distDir, 'shards', 'categories.js'),
    'window.MMT_CATALOG = ' + JSON.stringify(categoryIndex) + ';\n');
  // Reuse the 50 server-rendered cards instead of shipping their contents twice.
  const homeIndex = { ...categoryIndex, totalTools: tools.length,
    tags: Object.fromEntries(hubTier0Tools.map(t => [t.id, t.tags])) };
  writeFileEnsuringDir(path.join(distDir, 'shards', 'home.js'),
    'window.MMT_CATALOG = ' + JSON.stringify(homeIndex) + ';\n');

  const emittedHtmlRoutes = [];
  const hubHtmlPath = path.join(distDir, 'index.html');
  writeFileEnsuringDir(
    hubHtmlPath,
    renderHubHtml({
      catalog: tools,
      tools: hubTier0Tools,
      totalTools: tools.length,
      googleVerification: process.env.MMT_GOOGLE_SITE_VERIFICATION,
      reviewPublisher,
      categories: CATEGORIES,
      baseUrl,
      sponsorUrl,
      metaCsp,
      monetization,
      omitDeadMpaSections
    })
  );
  emittedHtmlRoutes.push(['/', hubHtmlPath]);

  for (const category of CATEGORIES) {
    const slug = categoryToSlug(category);
    const catTools = tools.filter(t => t.category === category);
    const catHtmlPath = path.join(distDir, 'categories', slug, 'index.html');
    writeFileEnsuringDir(
      catHtmlPath,
      renderCategoryHtml({
        category,
        slug,
        tools: catTools,
        allCategories: CATEGORIES,
        baseUrl,
        sponsorUrl,
        metaCsp,
        monetization,
        omitDeadMpaSections
      })
    );
    emittedHtmlRoutes.push([`/categories/${slug}/`, catHtmlPath]);
  }

  for (const record of records) {
    const siblings = pickRelated(record.meta);
    const toolHtmlPath = path.join(distDir, 'tools', record.meta.id, 'index.html');
    writeFileEnsuringDir(
      toolHtmlPath,
      renderToolHtml({
        record,
        siblings,
        example: toolExample(record),
        knownToolIds,
        baseUrl,
        sponsorUrl,
        metaCsp: firstPartyPolicy.baselineMetaPolicy.serialized,
        omitDeadMpaSections
      })
    );
    emittedHtmlRoutes.push([record.meta.route, toolHtmlPath]);
  }

  // Measure real build route peaks so /benchmarks/ publishes measured telemetry
  let maxJsBytes = 0;
  let maxJsRoute = null;
  let maxTotalBytes = 0;
  let maxTotalRoute = null;
  for (const [route, htmlPath] of emittedHtmlRoutes) {
    const { jsBytes, totalBytes } = measureHtmlRoute(htmlPath, distDir);
    if (jsBytes > maxJsBytes) {
      maxJsBytes = jsBytes;
      maxJsRoute = route;
    }
    if (totalBytes > maxTotalBytes) {
      maxTotalBytes = totalBytes;
      maxTotalRoute = route;
    }
  }

  const benchmarkStats = {
    totalTools: records.length,
    routeCount: 1 + CATEGORIES.length + SITE_PAGES.length + records.length,
    tierCount: tierFiles.size,
    stylesBytes: fs.existsSync(path.join(distDir, 'styles.css')) ? fs.statSync(path.join(distDir, 'styles.css')).size : null,
    iconsBytes: fs.existsSync(path.join(distDir, 'icons.js')) ? fs.statSync(path.join(distDir, 'icons.js')).size : null,
    maxJsBytes,
    maxJsRoute,
    maxTotalBytes,
    maxTotalRoute,
    pdfEditWorkerBytes: fs.existsSync(path.join(distDir, 'pdf', 'edit.worker.js'))
      ? fs.statSync(path.join(distDir, 'pdf', 'edit.worker.js')).size
      : null,
    pdfRenderWorkerBytes: fs.existsSync(path.join(distDir, 'pdf', 'render.worker.js'))
      ? fs.statSync(path.join(distDir, 'pdf', 'render.worker.js')).size
      : null,
    categories: CATEGORIES.map(name => ({
      name,
      slug: categoryToSlug(name),
      count: tools.filter(t => t.category === name).length
    }))
  };

  for (const page of SITE_PAGES) {
    writeFileEnsuringDir(
      path.join(distDir, page.slug, 'index.html'),
      renderSitePageHtml({
        slug: page.slug,
        baseUrl,
        sponsorUrl,
        metaCsp: firstPartyPolicy.baselineMetaPolicy.serialized,
        ogImageUrl: `${baseUrl}/og-card.png`,
        monetization,
        stats: benchmarkStats
      })
    );
  }

  // 4. Emit the error page, Cloudflare headers, sitemaps, optional IndexNow key and robots.txt
  writeFileEnsuringDir(path.join(distDir, '404.html'),
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | MMT Tools</title>' +
    '<main><h1>Page not found</h1><p>This link may be out of date.</p>' +
    `<a href="${escapeXml(new URL(baseUrl).pathname.replace(/\/+$/, ''))}/">Browse all MMT Tools</a></main></html>\n`);
  writeFileEnsuringDir(path.join(distDir, '_headers'), generateHeadersContent(policy));
  writeFileEnsuringDir(path.join(distDir, '_redirects'), '/favicon.ico /mark.svg 301\n');
  writeSitemaps(distDir, baseUrl, records, lastMod);
  if (!isPreview && validIndexNowKey) {
    writeFileEnsuringDir(path.join(distDir, `${validIndexNowKey}.txt`), `${validIndexNowKey}\n`);
  }
  writeFileEnsuringDir(
    path.join(distDir, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\nSitemap: ${baseUrl}/sitemap-index.xml\n`
  );
  writeFileEnsuringDir(
    path.join(distDir, 'llms.txt'),
    buildLlmsTxt(baseUrl, records)
  );

  return {
    toolCount: records.length,
    categoryCount: CATEGORIES.length,
    sitePageCount: SITE_PAGES.length,
    tierCount: tierFiles.size,
    monetized: Boolean(monetization),
    indexNowKey: !isPreview && validIndexNowKey ? validIndexNowKey : null
  };
}

if (isMainModule(import.meta.url)) {
  try {
    const opts = parseBuildArgs(process.argv.slice(2));
    if (new URL(opts.baseUrl).hostname.endsWith('.invalid')) {
      console.warn('Preview build (noindex). Set MMT_PUBLIC_URL or --base-url to the verified public site before deployment.');
    }
    const summary = runBuild(ROOT_DIR, opts);
    console.log(
      `Built MMT catalog & MPA dist/: ${summary.toolCount} tools, ${summary.categoryCount} categories, ${summary.sitePageCount} site pages, ${summary.tierCount} tier shard(s).`
    );
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}
