import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const CATEGORIES = [
  'Text',
  'Developer',
  'Images',
  'Converters',
  'Calculators',
  'Security & Crypto',
  'Time & Date',
  'Data & Web',
  'PDF'
];

export const CATEGORY_SLUGS = {
  Text: 'text',
  Developer: 'developer',
  Images: 'images',
  Converters: 'converters',
  Calculators: 'calculators',
  'Security & Crypto': 'security',
  'Time & Date': 'time',
  'Data & Web': 'data',
  PDF: 'pdf'
};

export const RESERVED_TOOL_IDS = new Set(Object.values(CATEGORY_SLUGS));

export const ICONS = [
  'back', 'filter', 'chevron', 'copy', 'star', 'shield', 'github', 'moon', 'sun',
  'search', 'close', 'grid', 'list', 'external', 'type', 'image', 'code', 'braces',
  'swap', 'color', 'percent', 'case', 'resize', 'lines', 'link', 'tag',
  'lock', 'clock', 'diff', 'hash', 'table', 'eye'
];

export const VALID_TEMPLATES = new Set(['text', 'numbers', 'color', 'image', 'file', 'custom']);
export const TOOL_ID_RE = /^[a-z0-9-]+$/;
export const MODULE_RE = /^\.\/tools\/[a-z0-9/_-]+\.js$/;
export const WORKER_RE = /^\.\/tools\/[a-z0-9/_-]+\.worker\.js$/;
export const ROUTE_RE = /^\/tools\/([a-z0-9-]+)\/$/;

export const ALLOWED_TOOL_KEYS = new Set([
  'id',
  'name',
  'category',
  'icon',
  'description',
  'tags',
  'rank',
  'tier',
  'template',
  'module',
  'worker',
  'route',
  'maxInputBytes',
  'offline'
]);

export const REQUIRED_TOOL_KEYS = [
  'id',
  'name',
  'category',
  'icon',
  'description',
  'tags',
  'rank',
  'tier',
  'template',
  'route',
  'maxInputBytes',
  'offline'
];

export function expectedTierForRank(rank) {
  if (rank <= 50) return 0;
  if (rank <= 250) return 1;
  if (rank <= 600) return 2;
  return 3;
}

export function categoryToSlug(category) {
  return CATEGORY_SLUGS[category] || category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function isMainModule(importMetaUrl) {
  if (!process.argv[1]) return false;
  const selfPath = fileURLToPath(importMetaUrl);
  try {
    const argvPath = fs.realpathSync(path.resolve(process.argv[1]));
    const metaPath = fs.realpathSync(selfPath);
    if (process.platform === 'win32') {
      return argvPath.toLowerCase() === metaPath.toLowerCase();
    }
    return argvPath === metaPath;
  } catch {
    const argvPath = path.resolve(process.argv[1]);
    return process.platform === 'win32'
      ? argvPath.toLowerCase() === selfPath.toLowerCase()
      : argvPath === selfPath;
  }
}

export function validateToolMeta(meta, rootDir, contextLabel = meta?.id || 'unknown') {
  const errors = [];
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
    return [`${contextLabel}: meta.json must be a JSON object`];
  }

  for (const key of REQUIRED_TOOL_KEYS) {
    if (!(key in meta)) {
      errors.push(`${contextLabel}: missing required field "${key}"`);
    }
  }
  for (const key of Object.keys(meta)) {
    if (!ALLOWED_TOOL_KEYS.has(key)) {
      errors.push(`${contextLabel}: unexpected property "${key}"`);
    }
  }

  if (typeof meta.id !== 'string' || !TOOL_ID_RE.test(meta.id) || meta.id.length < 2 || meta.id.length > 48) {
    errors.push(`${contextLabel}: invalid id "${meta.id}"`);
  } else if (RESERVED_TOOL_IDS.has(meta.id)) {
    errors.push(`${contextLabel}: id "${meta.id}" collides with reserved category directory under dist/tools/`);
  }
  if (typeof meta.name !== 'string' || meta.name.length < 2 || meta.name.length > 80) {
    errors.push(`${contextLabel}: invalid name "${meta.name}"`);
  }
  if (!CATEGORIES.includes(meta.category)) {
    errors.push(`${contextLabel}: unknown category "${meta.category}"`);
  }
  if (typeof meta.icon !== 'string' || !ICONS.includes(meta.icon)) {
    errors.push(`${contextLabel}: unknown icon "${meta.icon}"`);
  }
  if (typeof meta.description !== 'string' || meta.description.length < 4 || meta.description.length > 160) {
    errors.push(`${contextLabel}: invalid description length`);
  }
  if (typeof meta.tags !== 'string' || meta.tags.length < 1 || meta.tags.length > 200) {
    errors.push(`${contextLabel}: invalid tags`);
  }
  if (!Number.isInteger(meta.rank) || meta.rank < 1 || meta.rank > 2000) {
    errors.push(`${contextLabel}: invalid rank ${meta.rank}`);
  } else if (meta.tier !== expectedTierForRank(meta.rank)) {
    errors.push(`${contextLabel}: tier ${meta.tier} does not match rank ${meta.rank}`);
  }
  if (!VALID_TEMPLATES.has(meta.template)) {
    errors.push(`${contextLabel}: invalid template "${meta.template}"`);
  }
  if (meta.module !== undefined) {
    if (typeof meta.module !== 'string' || !MODULE_RE.test(meta.module)) {
      errors.push(`${contextLabel}: invalid module path "${meta.module}"`);
    } else if (rootDir && !fs.existsSync(path.resolve(rootDir, meta.module))) {
      errors.push(`${contextLabel}: missing module file "${meta.module}"`);
    }
  }
  if (meta.worker !== undefined) {
    if (typeof meta.worker !== 'string' || !WORKER_RE.test(meta.worker)) {
      errors.push(`${contextLabel}: invalid worker path "${meta.worker}"`);
    } else if (rootDir && !fs.existsSync(path.resolve(rootDir, meta.worker))) {
      errors.push(`${contextLabel}: missing worker file "${meta.worker}"`);
    }
  }
  if (rootDir && (meta.template === 'custom' || meta.template === 'file') && typeof meta.category === 'string' && typeof meta.id === 'string') {
    const expectedPanel = path.join(rootDir, 'tools', categoryToSlug(meta.category), meta.id, 'panel.js');
    if (!sharedPanel(meta) && !fs.existsSync(expectedPanel)) {
      errors.push(`${contextLabel}: template "${meta.template}" requires panel.js (${path.relative(rootDir, expectedPanel).replace(/\\/g, '/')})`);
    }
  }
  const routeMatch = typeof meta.route === 'string' ? ROUTE_RE.exec(meta.route) : null;
  if (!routeMatch || routeMatch[1] !== meta.id) {
    errors.push(`${contextLabel}: route "${meta.route}" must equal "/tools/${meta.id}/"`);
  }
  if (!Number.isInteger(meta.maxInputBytes) || meta.maxInputBytes < 64 || meta.maxInputBytes > 104857600) {
    errors.push(`${contextLabel}: invalid maxInputBytes ${meta.maxInputBytes}`);
  }
  if (meta.offline !== true) {
    errors.push(`${contextLabel}: offline must be true`);
  }
  return errors;
}

function sharedPanel(meta) {
  return ['custom','file'].includes(meta.template) && /^\.\/tools\/suites\/([a-z]+)\.js$/.exec(meta.module)?.[1];
}

export function discoverTools(rootDir) {
  const toolsRoot = path.join(rootDir, 'tools');
  const discovered = [];
  if (!fs.existsSync(toolsRoot)) {
    return discovered;
  }

  const catDirs = fs.readdirSync(toolsRoot, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort();

  for (const catDir of catDirs) {
    const catPath = path.join(toolsRoot, catDir);
    const toolDirs = fs.readdirSync(catPath, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name)
      .sort();

    for (const idDir of toolDirs) {
      const toolDir = path.join(catPath, idDir);
      const metaPath = path.join(toolDir, 'meta.json');
      if (!fs.existsSync(metaPath)) continue;

      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      const suite = sharedPanel(meta);
      const hasCore = fs.existsSync(path.join(toolDir, 'core.js'));
      const hasPanel = !!suite || fs.existsSync(path.join(toolDir, 'panel.js'));
      const hasPanelCss = fs.existsSync(path.join(toolDir, 'panel.css'));
      const workerFile = `${meta.id || idDir}.worker.js`;
      const hasWorkerFile = fs.existsSync(path.join(toolDir, workerFile));
      const workerPath = meta.worker || (hasWorkerFile ? `./tools/${catDir}/${idDir}/${workerFile}` : null);

      let flags = '';
      if (hasCore) flags += 'c';
      if (hasPanel) flags += 'p';
      if (hasPanelCss) flags += 's';
      if (['pdf-view','pdf-straighten','pdf-crop','pdf-redact','pdf-sign','pdf-annotate','pdf-fill','pdf-fillable'].includes(meta.id)) flags += 'v';
      if (meta.id === 'pdf-organize' || meta.id === 'pdf-contact') flags += 'o';
      if (meta.id === 'pdf-scan') flags += 'vx'; // Preview styling, standalone photo controls
      if (meta.template === 'text' || meta.template === 'numbers' || meta.template === 'color') flags += 'w';
      if (meta.template === 'image') flags += 'i';
      if (['qr-code', 'countdown-timer', 'stopwatch', 'random-number', 'name-picker', 'notepad', 'signature-maker', 'barcode-gen', 'passport-photo', 'image-blur', 'svg-to-png', 'wifi-qr', 'favicon-maker', 'exif-strip', 'spin-wheel', 'typing-test', 'keyboard-test', 'dice-roller', 'metronome', 'screen-test', 'reaction-test', 'image-watermark', 'circle-crop', 'image-split', 'pomodoro-timer', 'meme-maker', 'image-stitch', 'screenshot-mockup', 'palette-extract', 'image-ascii', 'aes-encrypt', 'gamepad-test', 'speaker-test', 'fancy-text', 'fd-rd-calc'].includes(meta.id)) flags += 'u';
      if (suite) flags = (catDir === 'pdf' ? 'v:' : 'u:') + suite;

      discovered.push({
        meta,
        metaPath,
        catDir,
        idDir,
        hasCore,
        hasPanel,
        suite,
        hasPanelCss,
        workerPath,
        flags
      });
    }
  }

  discovered.sort((a, b) => (a.meta.rank ?? 9999) - (b.meta.rank ?? 9999) || a.meta.id.localeCompare(b.meta.id));
  return discovered;
}

export function buildCatalogArtifacts(rootDir) {
  const records = discoverTools(rootDir);
  if (records.length === 0) {
    throw new Error('No tools discovered under tools/*/*/meta.json');
  }

  const errors = [];
  const seenIds = new Set();
  const seenRanks = new Set();

  for (const rec of records) {
    const rel = path.relative(rootDir, rec.metaPath).replace(/\\/g, '/');
    errors.push(...validateToolMeta(rec.meta, rootDir, rel));
    if (seenIds.has(rec.meta.id)) {
      errors.push(`${rel}: duplicate tool id "${rec.meta.id}"`);
    }
    seenIds.add(rec.meta.id);
    if (seenRanks.has(rec.meta.rank)) {
      errors.push(`${rel}: duplicate rank ${rec.meta.rank}`);
    }
    seenRanks.add(rec.meta.rank);
    const expectedCatDir = categoryToSlug(rec.meta.category);
    if (rec.catDir !== expectedCatDir) {
      errors.push(`${rel}: directory "${rec.catDir}" does not match category slug "${expectedCatDir}"`);
    }
    if (rec.idDir !== rec.meta.id) {
      errors.push(`${rel}: directory "${rec.idDir}" does not match tool id "${rec.meta.id}"`);
    }
  }

  if (errors.length > 0) {
    throw new Error('Catalog validation failed:\n' + errors.map(e => ' - ' + e).join('\n'));
  }

  const tools = records.map(r => r.meta);
  const byTier = new Map();
  for (const rec of records) {
    const list = byTier.get(rec.meta.tier) || [];
    list.push(rec);
    byTier.set(rec.meta.tier, list);
  }

  const TIER_SUBSHARD_MAX_TOOLS = 180;
  const TIER_SUBSHARD_TARGET_BYTES = 52 * 1024;
  const TIER_SINGLE_MAX_TOOLS = 200;
  const SEARCH_PART_MAX_TOOLS = 350;
  const SEARCH_PART_TARGET_BYTES = 44 * 1024;
  const searchMaxBytes = 49152;

  function buildNonZeroShardContent(tier, shardKey, chunkRecords) {
    const tuples = chunkRecords.map(r => [
      r.meta.id,
      r.meta.name,
      CATEGORIES.indexOf(r.meta.category),
      ICONS.indexOf(r.meta.icon),
      r.meta.description,
      r.meta.tags
    ]);
    const assetsMap = {};
    for (const r of chunkRecords) {
      assetsMap[r.meta.id] = [r.catDir, r.meta.template, r.flags, r.workerPath];
    }
    const keyLiteral = JSON.stringify(shardKey);
    const content = `window.MMT_SHARDS = window.MMT_SHARDS || {};\nwindow.MMT_SHARDS[${keyLiteral}] = ${JSON.stringify({
      tier,
      shardId: shardKey,
      categories: CATEGORIES,
      icons: ICONS,
      tuples,
      assets: assetsMap
    })};\nwindow.MMT_ON_SHARD?.(window.MMT_SHARDS[${keyLiteral}]);\n`;
    return { content, tuples, assetsMap };
  }

  function splitTierChunks(tier, tierRecords) {
    if (tierRecords.length <= TIER_SINGLE_MAX_TOOLS) {
      const single = buildNonZeroShardContent(tier, String(tier), tierRecords);
      if (Buffer.byteLength(single.content, 'utf8') <= TIER_SUBSHARD_TARGET_BYTES) {
        return [{ shardId: String(tier), relPath: `shards/tier-${tier}.js`, records: tierRecords, ...single }];
      }
    }
    const chunks = [];
    let start = 0;
    let partIndex = 1;
    while (start < tierRecords.length) {
      let end = Math.min(start + TIER_SUBSHARD_MAX_TOOLS, tierRecords.length);
      let shardId = `${tier}-${partIndex}`;
      let slice = tierRecords.slice(start, end);
      let built = buildNonZeroShardContent(tier, shardId, slice);
      while (slice.length > 1 && Buffer.byteLength(built.content, 'utf8') > TIER_SUBSHARD_TARGET_BYTES) {
        end = start + Math.max(1, Math.floor(slice.length * 0.85));
        slice = tierRecords.slice(start, end);
        built = buildNonZeroShardContent(tier, shardId, slice);
      }
      chunks.push({ shardId, relPath: `shards/tier-${tier}-${partIndex}.js`, records: slice, ...built });
      start = end;
      partIndex++;
    }
    return chunks;
  }

  const tiers = [];
  const tierFiles = new Map();
  const sortedTiers = [...byTier.entries()].sort((a, b) => a[0] - b[0]);

  // Pre-partition non-zero tiers so Tier 0 knows exact ordered extraShardPaths
  const nonZeroPartitions = new Map();
  const extraShardPaths = [];
  const pdfShards = [];
  for (const [tier, tierRecords] of sortedTiers) {
    if (tier === 0) continue;
    const chunks = splitTierChunks(tier, tierRecords);
    nonZeroPartitions.set(tier, chunks);
    for (const ch of chunks) {
      extraShardPaths.push(ch.relPath);
      if (ch.records.some(r => r.catDir === 'pdf')) pdfShards.push(ch.relPath);
    }
  }

  for (const [tier, tierRecords] of sortedTiers) {
    const minRank = tierRecords[0].meta.rank;
    const maxRank = tierRecords[tierRecords.length - 1].meta.rank;
    const maxBytes = tier === 0 ? 16384 : 65536;

    if (tier === 0) {
      const shardPath = './shards/tier-0.js';
      tiers.push({
        tier: 0,
        rankRange: [minRank, maxRank],
        path: shardPath,
        maxBytes,
        format: 'tuple'
      });

      const tuples = tierRecords.map(r => [
        r.meta.id,
        r.meta.name,
        CATEGORIES.indexOf(r.meta.category),
        ICONS.indexOf(r.meta.icon),
        r.meta.description,
        r.meta.tags
      ]);

      const assetsMap = {};
      for (const r of tierRecords) {
        assetsMap[r.meta.id] = [r.catDir, r.meta.template, r.flags, r.workerPath];
      }

      const content = `window.MMT_CATALOG = ${JSON.stringify({
        version: 1,
        tier: 0,
        totalTools: tools.length,
        shards: extraShardPaths,
        pdfShards,
        categories: CATEGORIES,
        icons: ICONS,
        tuples
      })};\nwindow.MMT_TOOL_ASSETS = ${JSON.stringify(assetsMap)};\n`;

      tierFiles.set('shards/tier-0.js', { tier: 0, shardId: '0', content, tuples, assetsMap, maxBytes });
    } else {
      const chunks = nonZeroPartitions.get(tier);
      const tierDesc = {
        tier,
        rankRange: [minRank, maxRank],
        path: `./${chunks[0].relPath}`,
        maxBytes,
        format: 'tuple'
      };
      if (chunks.length > 1) {
        tierDesc.parts = chunks.map(ch => ({
          shardId: ch.shardId,
          rankRange: [ch.records[0].meta.rank, ch.records[ch.records.length - 1].meta.rank],
          path: `./${ch.relPath}`,
          maxBytes
        }));
      }
      tiers.push(tierDesc);
      for (const ch of chunks) {
        tierFiles.set(ch.relPath, {
          tier,
          shardId: ch.shardId,
          content: ch.content,
          tuples: ch.tuples,
          assetsMap: ch.assetsMap,
          maxBytes
        });
      }
    }
  }

  const searchTuples = records.map(r => [
    r.meta.id,
    r.meta.name,
    CATEGORIES.indexOf(r.meta.category),
    ICONS.indexOf(r.meta.icon),
    r.meta.tags,
    r.meta.rank
  ]);

  // Partition search index into <= 350-tool and <= 44 KiB chunks (strictly <= 49,152 B each)
  const searchChunks = [];
  let sStart = 0;
  while (sStart < searchTuples.length) {
    let sEnd = Math.min(sStart + SEARCH_PART_MAX_TOOLS, searchTuples.length);
    let slice = searchTuples.slice(sStart, sEnd);
    const estimateBytes = rows => Buffer.byteLength(
      JSON.stringify({ version: 1, totalTools: tools.length, categories: CATEGORIES, icons: ICONS, tuples: rows, next: ['shards/search-index-9.js'] }),
      'utf8'
    ) + 96;
    while (slice.length > 1 && estimateBytes(slice) > SEARCH_PART_TARGET_BYTES) {
      sEnd = sStart + Math.max(1, Math.floor(slice.length * 0.85));
      slice = searchTuples.slice(sStart, sEnd);
    }
    searchChunks.push(slice);
    sStart = sEnd;
  }

  const extraSearchPaths = searchChunks.slice(1).map((_, idx) => `shards/search-index-${idx + 2}.js`);
  const searchIndexFiles = new Map();
  const searchIndexJs = `window.MMT_SEARCH_INDEX = ${JSON.stringify({
    version: 1,
    totalTools: tools.length,
    categories: CATEGORIES,
    icons: ICONS,
    tuples: searchChunks[0] || [],
    next: extraSearchPaths
  })};\n`;
  searchIndexFiles.set('shards/search-index.js', { content: searchIndexJs, tuples: searchChunks[0] || [], maxBytes: searchMaxBytes });

  for (let idx = 1; idx < searchChunks.length; idx++) {
    const relPath = `shards/search-index-${idx + 1}.js`;
    const partContent = `window.MMT_SEARCH_PARTS = window.MMT_SEARCH_PARTS || {};\nwindow.MMT_SEARCH_PARTS[${JSON.stringify(relPath)}] = ${JSON.stringify({
      categories: CATEGORIES,
      icons: ICONS,
      tuples: searchChunks[idx]
    })};\n`;
    searchIndexFiles.set(relPath, { content: partContent, tuples: searchChunks[idx], maxBytes: searchMaxBytes });
  }

  const searchIndexDesc = {
    path: './shards/search-index.js',
    maxBytes: searchMaxBytes,
    format: 'search-tuple',
    ...(extraSearchPaths.length > 0 ? { parts: extraSearchPaths.map(p => `./${p}`) } : {})
  };

  const manifest = {
    version: '1.0.0',
    totalTools: tools.length,
    categories: CATEGORIES,
    icons: ICONS,
    tiers,
    searchIndex: searchIndexDesc,
    tools
  };

  return {
    records,
    manifest,
    tierFiles,
    searchTuples,
    searchIndexJs,
    searchIndexFiles,
    searchMaxBytes
  };
}
