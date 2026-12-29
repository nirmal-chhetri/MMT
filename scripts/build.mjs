import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CATEGORIES,
  buildCatalogArtifacts,
  categoryToSlug,
  isMainModule
} from './lib/manifest.mjs';
import { generateHeadersContent, hostedPolicy, loadCspPolicy } from './lib/csp.mjs';
import { toolExample } from './lib/tool-examples.mjs';
import {
  escapeXml,
  renderCategoryHtml,
  renderHomeStart,
  renderHubHtml,
  renderToolHtml
} from './lib/html-templates.mjs';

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

  for (let i = 0; i < argv.length; i++) {
    const raw = argv[i];
    if (raw === '--help' || raw === '-h') {
      console.log('Usage: node scripts/build.mjs [--base-url <url>] [--sponsor-url <url>]');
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
    } else {
      throw new Error(`Unknown option: "${flag}"`);
    }
  }

  return {
    baseUrl: normalizeHttpUrl(baseUrl, '--base-url', { stripTrailingSlash: true }),
    sponsorUrl: normalizeHttpUrl(sponsorUrl, '--sponsor-url')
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

// Common next steps that a keyword match misses. Keep these in the same
// category as the source so the "Related … tools" navigation stays accurate.
const companion = {
  'pdf-text': 'pdf-summary',
  'pdf-rtf': 'pdf-from-rtf',
  'pdf-markup': 'pdf-from-eml',
  'pdf-invert': 'pdf-grayscale',
  'canonical-tag-gen': 'redirect-rule',
  'csv-merge-columns': 'archive',
  'color-palette': 'color-wheel',
  'click-counter': 'scoreboard',
  'photo-editor': 'paint',
  'pdf-word': 'pdf-office',
  'pdf-html': 'pdf-markup',
  'pdf-export': 'pdf-embedded',
  'pdf-images': 'pdf-scan',
  'pdf-rotate': 'pdf-workflow',
  'pdf-write': 'pdf-application',
  'pdf-grayscale': 'pdf-tiles',
  'pdf-odp': 'pdf-powerpoint',
  'pdf-odt': 'pdf-epub',
  'pdf-rasterize': 'pdf-redact',
  'pdf-clean': 'pdf-repair',
  'pdf-fillable': 'pdf-sign',
  'pdf-comments': 'pdf-annotate',
  'pdf-form': 'pdf-invoice',
  'url-parser': 'qr-code',
  'stopwatch-lap-math': 'stopwatch',
  'countdown-days': 'countdown-timer',
  percent: 'random-number',
  'sample-random-lines': 'name-picker',
  words: 'notepad',
  units: 'illuminance-converter',
  lorem: 'lorem-json',
  'nautical-miles-to-km': 'nautical-miles-to-miles',
  'feet-to-meters': 'fathoms-to-feet',
  'troy-oz-to-grams': 'grains-to-grams',
  'triangle-calculator': 'trapezoid-area',
  'vcard-gen': 'ical-event-gen',
  'binary-calc': 'twos-complement',
  'ascii-table': 'ansi-escape-strip',
  url: 'slug-url-check',
  'cors-header-gen': 'security-txt-gen',
  'week-number': 'gps-week-seconds',
  'mm-to-inches': 'mil-to-mm',
  'ms-to-kmh': 'kmh-to-ms',
  'law-of-cosines': 'sinh-cosh-tanh',
  'fuel-trip-cost': 'luggage-linear-dim',
  'json-to-csv': 'csv-quote-all',
  'package-json-sort': 'license-spdx-lookup',
  'pdf-merge': 'pdf-compress',
  'pdf-find': 'pdf-view',
  'pdf-organize': 'pdf-reverse',
  'pdf-crop': 'pdf-resize',
  'pdf-nup': 'pdf-booklet',
  'pdf-stamp': 'pdf-overlay',
  'pdf-bates': 'pdf-number',
  'pdf-number': 'pdf-bates',
  'pdf-overlay': 'pdf-watermark',
  'pdf-metadata': 'pdf-info',
  'pdf-info': 'pdf-metadata',
  'pdf-fill': 'pdf-flatten',
  'pdf-outline': 'pdf-links'
};

// Rare shared terms (e.g. "markdown") are more useful than generic ones ("convert").
function relatedTools(tools) {
  const frequency = new Map();
  const terms = new Map();
  for (const tool of tools) {
    const words = new Set((tool.name + ' ' + tool.tags).toLowerCase().match(/[a-z0-9]{2,}/g));
    terms.set(tool.id, words);
    for (const word of words) frequency.set(word, (frequency.get(word) || 0) + 1);
  }
  const byId = new Map(tools.map(tool => [tool.id, tool]));
  const matches = tool => tools.filter(t => t.id !== tool.id && t.category === tool.category)
    .map(t => {
      let score = 0;
      for (const word of terms.get(t.id)) {
        if (terms.get(tool.id).has(word)) score += 1 / frequency.get(word);
      }
      return { t, score };
    })
    .sort((a, b) => b.score - a.score || a.t.rank - b.t.rank)
    .slice(0, 5).map(({ t }) => t);
  return tool => {
    const links = matches(tool);
    const next = byId.get(companion[tool.id]);
    if (next && next.category === tool.category && next !== tool && !links.includes(next)) {
      links.unshift(next);
    }
    return links;
  };
}

function sitemapXml(locations, index = false) {
  const root = index ? 'sitemapindex' : 'urlset';
  const item = index ? 'sitemap' : 'url';
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...locations.map(loc => `  <${item}><loc>${escapeXml(loc)}</loc></${item}>`),
    `</${root}>`,
    ''
  ].join('\n');
}

function writeSitemaps(distDir, baseUrl, records) {
  const directory = [
    `${baseUrl}/`,
    ...CATEGORIES.map(cat => `${baseUrl}/categories/${categoryToSlug(cat)}/`)
  ];
  // Keep all files at the origin root so they can list /tools/ and /categories/.
  const groups = new Map([['directory', directory]]);
  for (const cat of CATEGORIES) groups.set(categoryToSlug(cat), []);
  const urls = [...directory];
  for (const { meta } of records) {
    const url = baseUrl + meta.route;
    groups.get(categoryToSlug(meta.category)).push(url);
    urls.push(url);
  }
  const children = [];
  for (const [slug, pages] of groups) {
    if (!pages.length) continue;
    const name = 'sitemap-' + slug + '.xml';
    writeFileEnsuringDir(path.join(distDir, name), sitemapXml(pages));
    children.push(baseUrl + '/' + name);
  }
  writeFileEnsuringDir(path.join(distDir, 'sitemap-index.xml'), sitemapXml(children, true));
  // Preserve the flat feeds for existing submissions and other consumers.
  writeFileEnsuringDir(path.join(distDir, 'sitemap.xml'), sitemapXml(urls));
  writeFileEnsuringDir(path.join(distDir, 'sitemap.txt'), urls.join('\n') + '\n');
}

export function runBuild(rootDir = ROOT_DIR, options = {}) {
  const baseUrl = normalizeHttpUrl(options.baseUrl ?? DEFAULT_BASE_URL, 'baseUrl', { stripTrailingSlash: true });
  const sponsorUrl = normalizeHttpUrl(options.sponsorUrl ?? DEFAULT_SPONSOR_URL, 'sponsorUrl');
  const omitDeadMpaSections = options.omitDeadMpaSections ?? true;

  const policy = hostedPolicy(loadCspPolicy(rootDir), baseUrl);
  const metaCsp = policy.baselineMetaPolicy.serialized;
  const { records, manifest, tierFiles, searchIndexFiles } = buildCatalogArtifacts(rootDir);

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

  for (const staticFile of ['styles.css', 'home.css', 'home.js', 'icons.js', 'app.js', 'workspace.js', 'images.js', 'mark.svg']) {
    const src = path.join(rootDir, staticFile);
    if (fs.existsSync(src)) {
      copyFileEnsuringDir(src, path.join(distDir, staticFile));
    }
  }
  copyDirFiltered(path.join(rootDir, 'pdf'), path.join(distDir, 'pdf'), () => true);
  copyDirFiltered(path.join(rootDir, 'fonts'), path.join(distDir, 'fonts'), () => true);
  copyDirFiltered(path.join(rootDir, 'shards'), path.join(distDir, 'shards'), name => name.endsWith('.js'));
  copyDirFiltered(
    path.join(rootDir, 'tools'),
    path.join(distDir, 'tools'),
    name => (name.endsWith('.js') || name.endsWith('.css')) && !TEST_FILE_RE.test(name)
  );

  // 3. Emit Hub (Tier-0 SSR cap to protect 100 KiB cold-load budget), Category, and Tool MPA HTML pages
  const tools = records.map(r => r.meta);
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
  writeFileEnsuringDir(
    path.join(distDir, 'index.html'),
    renderHubHtml({
      catalog: tools,
      tools: hubTier0Tools,
      totalTools: tools.length,
      googleVerification: process.env.MMT_GOOGLE_SITE_VERIFICATION,
      categories: CATEGORIES,
      baseUrl,
      sponsorUrl,
      metaCsp,
      omitDeadMpaSections
    })
  );

  for (const category of CATEGORIES) {
    const slug = categoryToSlug(category);
    const catTools = tools.filter(t => t.category === category);
    writeFileEnsuringDir(
      path.join(distDir, 'categories', slug, 'index.html'),
      renderCategoryHtml({
        category,
        slug,
        tools: catTools,
        allCategories: CATEGORIES,
        baseUrl,
        sponsorUrl,
        metaCsp,
        omitDeadMpaSections
      })
    );
  }

  for (const record of records) {
    const siblings = pickRelated(record.meta);
    writeFileEnsuringDir(
      path.join(distDir, 'tools', record.meta.id, 'index.html'),
      renderToolHtml({ record, siblings, example: toolExample(record), baseUrl, sponsorUrl, metaCsp, omitDeadMpaSections })
    );
  }

  // 4. Emit the error page, Cloudflare headers, sitemaps and robots.txt
  writeFileEnsuringDir(path.join(distDir, '404.html'),
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | MMT</title>' +
    '<main><h1>Page not found</h1><p>This link may be out of date.</p>' +
    `<a href="${escapeXml(new URL(baseUrl).pathname.replace(/\/+$/, ''))}/">Browse all MMT tools</a></main></html>\n`);
  writeFileEnsuringDir(path.join(distDir, '_headers'), generateHeadersContent(policy));
  writeFileEnsuringDir(path.join(distDir, '_redirects'), '/favicon.ico /mark.svg 301\n');
  writeSitemaps(distDir, baseUrl, records);
  writeFileEnsuringDir(
    path.join(distDir, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap-index.xml\n`
  );

  return {
    toolCount: records.length,
    categoryCount: CATEGORIES.length,
    tierCount: tierFiles.size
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
      `Built MMT catalog & MPA dist/: ${summary.toolCount} tools, ${summary.categoryCount} categories, ${summary.tierCount} tier shard(s).`
    );
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}
