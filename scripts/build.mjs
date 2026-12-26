import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CATEGORIES,
  buildCatalogArtifacts,
  categoryToSlug,
  isMainModule
} from './lib/manifest.mjs';
import { generateHeadersContent, loadCspPolicy } from './lib/csp.mjs';
import {
  escapeXml,
  renderCategoryHtml,
  renderHubHtml,
  renderToolHtml
} from './lib/html-templates.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_BASE_URL = 'https://mmt.pages.dev';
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
  return stripTrailingSlash ? rawUrl.replace(/\/+$/, '') : rawUrl;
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

function pickSiblings(record, allRecords) {
  const sameCategory = allRecords
    .filter(r => r.meta.category === record.meta.category && r.meta.id !== record.meta.id)
    .map(r => r.meta);
  if (sameCategory.length >= 3) {
    return sameCategory.slice(0, 5);
  }
  const seen = new Set([record.meta.id, ...sameCategory.map(t => t.id)]);
  const extra = allRecords
    .filter(r => !seen.has(r.meta.id))
    .slice(0, 3 - sameCategory.length)
    .map(r => r.meta);
  return [...sameCategory, ...extra];
}

function buildSitemapXml({ baseUrl, categories, records }) {
  const urls = [
    `${baseUrl}/`,
    ...categories.map(cat => `${baseUrl}/categories/${categoryToSlug(cat)}/`),
    ...records.map(rec => `${baseUrl}/tools/${rec.meta.id}/`)
  ];
  const entries = urls
    .map(loc => `  <url><loc>${escapeXml(loc)}</loc></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

export function runBuild(rootDir = ROOT_DIR, options = {}) {
  const baseUrl = normalizeHttpUrl(options.baseUrl ?? DEFAULT_BASE_URL, 'baseUrl', { stripTrailingSlash: true });
  const sponsorUrl = normalizeHttpUrl(options.sponsorUrl ?? DEFAULT_SPONSOR_URL, 'sponsorUrl');
  const omitDeadMpaSections = options.omitDeadMpaSections ?? true;

  const policy = loadCspPolicy(rootDir);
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

  for (const staticFile of ['styles.css', 'icons.js', 'app.js', 'workspace.js', 'images.js', 'mark.svg']) {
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
  writeFileEnsuringDir(
    path.join(distDir, 'index.html'),
    renderHubHtml({
      tools: hubTier0Tools,
      totalTools: tools.length,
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
    const siblings = pickSiblings(record, records);
    writeFileEnsuringDir(
      path.join(distDir, 'tools', record.meta.id, 'index.html'),
      renderToolHtml({ record, siblings, baseUrl, sponsorUrl, metaCsp, omitDeadMpaSections })
    );
  }

  // 4. Emit Cloudflare Pages _headers, sitemap.xml, and robots.txt
  writeFileEnsuringDir(path.join(distDir, '_headers'), generateHeadersContent(policy));
  writeFileEnsuringDir(
    path.join(distDir, 'sitemap.xml'),
    buildSitemapXml({ baseUrl, categories: CATEGORIES, records })
  );
  writeFileEnsuringDir(
    path.join(distDir, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`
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
    const summary = runBuild(ROOT_DIR, opts);
    console.log(
      `Built MMT catalog & MPA dist/: ${summary.toolCount} tools, ${summary.categoryCount} categories, ${summary.tierCount} tier shard(s).`
    );
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}
