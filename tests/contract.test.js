const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const ROOT_DIR = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(ROOT_DIR, 'docs');
const MANIFEST_SCHEMA_PATH = path.join(DOCS_DIR, 'contracts', 'catalog-manifest.schema.json');
const CSP_POLICY_PATH = path.join(DOCS_DIR, 'contracts', 'csp-policy.json');

const TOOL_ID_RE = /^[a-z0-9-]+$/;
const ROUTE_RE = /^\/tools\/([a-z0-9-]+)\/$/;

function expectedTierForRank(rank) {
  if (rank <= 50) return 0;
  if (rank <= 250) return 1;
  if (rank <= 600) return 2;
  return 3;
}

function validateCatalogManifest(manifest) {
  assert.equal(typeof manifest, 'object', 'manifest must be an object');
  assert.ok(manifest !== null, 'manifest must not be null');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.ok(Number.isInteger(manifest.totalTools) && manifest.totalTools >= 1 && manifest.totalTools <= 2000);
  assert.ok(Array.isArray(manifest.categories) && manifest.categories.length >= 5);
  assert.equal(new Set(manifest.categories).size, manifest.categories.length, 'categories must be unique');
  assert.ok(Array.isArray(manifest.tiers) && manifest.tiers.length >= 1 && manifest.tiers.length <= 4);

  const categorySet = new Set(manifest.categories);
  const seenIds = new Set();
  const seenRanks = new Set();
  const seenTiers = new Set();

  for (const tierDesc of manifest.tiers) {
    assert.ok([0, 1, 2, 3].includes(tierDesc.tier), `invalid tier ${tierDesc.tier}`);
    assert.ok(!seenTiers.has(tierDesc.tier), `duplicate tier ${tierDesc.tier}`);
    seenTiers.add(tierDesc.tier);
    assert.ok(Array.isArray(tierDesc.rankRange) && tierDesc.rankRange.length === 2);
    assert.ok(Number.isInteger(tierDesc.rankRange[0]) && tierDesc.rankRange[0] >= 1);
    assert.ok(Number.isInteger(tierDesc.rankRange[1]) && tierDesc.rankRange[1] <= 2000);
    assert.ok(tierDesc.rankRange[0] <= tierDesc.rankRange[1], 'rankRange start must be <= end');
    assert.ok(Number.isInteger(tierDesc.maxBytes) && tierDesc.maxBytes >= 256 && tierDesc.maxBytes <= 65536);
    assert.match(tierDesc.path, /^\.\/shards\/[a-z0-9._-]+\.(json|js)$/);
    assert.ok(['tuple', 'object'].includes(tierDesc.format));
  }

  const allowedToolKeys = new Set([
    'id', 'name', 'category', 'icon', 'description', 'tags',
    'rank', 'tier', 'template', 'module', 'worker', 'route', 'maxInputBytes', 'offline'
  ]);

  if (Array.isArray(manifest.tools)) {
    assert.equal(manifest.tools.length, manifest.totalTools, 'totalTools must match tools.length');
    for (const tool of manifest.tools) {
      for (const key of Object.keys(tool)) {
        assert.ok(allowedToolKeys.has(key), `unexpected tool property: ${key}`);
      }
      assert.match(tool.id, TOOL_ID_RE, `invalid tool id: ${tool.id}`);
      assert.ok(tool.id.length >= 2 && tool.id.length <= 48);
      assert.ok(!seenIds.has(tool.id), `duplicate tool id: ${tool.id}`);
      seenIds.add(tool.id);

      assert.ok(typeof tool.name === 'string' && tool.name.length >= 2 && tool.name.length <= 80);
      assert.ok(categorySet.has(tool.category), `unknown category: ${tool.category}`);
      assert.match(tool.icon, TOOL_ID_RE);
      assert.ok(typeof tool.description === 'string' && tool.description.length >= 4 && tool.description.length <= 160);
      assert.ok(typeof tool.tags === 'string' && tool.tags.length >= 1 && tool.tags.length <= 200);

      assert.ok(Number.isInteger(tool.rank) && tool.rank >= 1 && tool.rank <= 2000, `invalid rank: ${tool.rank}`);
      assert.ok(!seenRanks.has(tool.rank), `duplicate rank: ${tool.rank}`);
      seenRanks.add(tool.rank);

      assert.equal(tool.tier, expectedTierForRank(tool.rank), `tier ${tool.tier} does not match rank ${tool.rank}`);
      assert.ok(['text', 'numbers', 'color', 'image', 'file', 'custom'].includes(tool.template));

      const routeMatch = ROUTE_RE.exec(tool.route);
      assert.ok(routeMatch, `invalid route (must have no query params or fragments): ${tool.route}`);
      assert.equal(routeMatch[1], tool.id, `route slug ${routeMatch[1]} must match tool id ${tool.id}`);

      assert.ok(
        Number.isInteger(tool.maxInputBytes) && tool.maxInputBytes >= 64 && tool.maxInputBytes <= 104857600,
        `maxInputBytes out of bounds: ${tool.maxInputBytes}`
      );
      assert.equal(tool.offline, true, 'offline must be true');
    }

    for (let rank = 1; rank <= manifest.tools.length; rank++) {
      assert.ok(seenRanks.has(rank), `ranks must be contiguous 1..${manifest.tools.length}; missing ${rank}`);
    }
  }
}

function validateCompactTupleShard(tuples, categories, icons, maxBytes) {
  const payloadBytes = Buffer.byteLength(JSON.stringify(tuples), 'utf8');
  assert.ok(payloadBytes <= maxBytes, `shard size ${payloadBytes} B exceeds ceiling ${maxBytes} B`);
  for (const row of tuples) {
    assert.ok(Array.isArray(row) && row.length === 6, 'compact tuple must have 6 elements');
    const [id, name, catIdx, iconIdx, description, tags] = row;
    assert.match(id, TOOL_ID_RE);
    assert.ok(typeof name === 'string' && name.length >= 2);
    assert.ok(Number.isInteger(catIdx) && catIdx >= 0 && catIdx < categories.length);
    assert.ok(Number.isInteger(iconIdx) && iconIdx >= 0 && iconIdx < icons.length);
    assert.ok(typeof description === 'string' && description.length >= 4);
    assert.ok(typeof tags === 'string' && tags.length >= 1);
  }
}

function validateSearchTupleShard(tuples, categories, icons, maxBytes) {
  const payloadBytes = Buffer.byteLength(JSON.stringify(tuples), 'utf8');
  assert.ok(payloadBytes <= maxBytes, `search shard size ${payloadBytes} B exceeds ceiling ${maxBytes} B`);
  for (const row of tuples) {
    assert.ok(Array.isArray(row) && row.length === 6, 'search tuple must have 6 elements');
    const [id, name, catIdx, iconIdx, tags, rank] = row;
    assert.match(id, TOOL_ID_RE);
    assert.ok(typeof name === 'string' && name.length >= 2);
    assert.ok(Number.isInteger(catIdx) && catIdx >= 0 && catIdx < categories.length);
    assert.ok(Number.isInteger(iconIdx) && iconIdx >= 0 && iconIdx < icons.length);
    assert.ok(typeof tags === 'string' && tags.length >= 1, 'search tuple tags must be a non-empty string');
    assert.ok(Number.isInteger(rank) && rank >= 1 && rank <= 2000, 'search tuple rank must be an integer 1..2000');
  }
}

function preserveValidFavorites(rawFavoritesValue) {
  const validIds = (rawFavoritesValue || '')
    .split(',')
    .map(item => item.trim())
    .filter(id => id.length >= 2 && id.length <= 48 && TOOL_ID_RE.test(id));
  return new Set(validIds);
}

test('catalog-manifest.schema.json parses cleanly and defines required contract fields', () => {
  const raw = fs.readFileSync(MANIFEST_SCHEMA_PATH, 'utf8');
  const schema = JSON.parse(raw);

  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.deepEqual(schema.required, ['version', 'totalTools', 'categories', 'tiers']);

  const toolDef = schema.$defs?.toolEntry;
  assert.ok(toolDef, 'toolEntry definition must exist');
  for (const field of [
    'id', 'name', 'category', 'icon', 'description', 'tags',
    'rank', 'tier', 'template', 'route', 'maxInputBytes', 'offline'
  ]) {
    assert.ok(toolDef.required.includes(field), `toolEntry.required missing ${field}`);
    assert.ok(field in toolDef.properties, `toolEntry.properties missing ${field}`);
  }
  assert.equal(toolDef.properties.offline.const, true);
  assert.equal(schema.$defs.toolId.pattern, '^[a-z0-9-]+$');
  assert.equal(toolDef.properties.route.pattern, '^/tools/[a-z0-9-]+/$');
  assert.equal(schema.$defs.compactTupleEntry.minItems, 6);
  assert.equal(schema.$defs.compactTupleEntry.maxItems, 6);
  assert.equal(schema.$defs.searchTupleEntry.minItems, 6);
  assert.equal(schema.$defs.searchTupleEntry.maxItems, 6);
});

test('csp-policy.json parses cleanly and enforces zero-network and anti-framing invariants', () => {
  const raw = fs.readFileSync(CSP_POLICY_PATH, 'utf8');
  const policy = JSON.parse(raw);

  const meta = policy.baselineMetaPolicy;
  assert.deepEqual(meta.directives['default-src'], ["'none'"]);
  assert.deepEqual(meta.directives['connect-src'], ["'none'"]);
  assert.deepEqual(meta.directives['base-uri'], ["'none'"]);
  assert.deepEqual(meta.directives['form-action'], ["'none'"]);
  assert.deepEqual(meta.directives['script-src'], ["'self'"]);
  assert.equal(meta.referrer, 'no-referrer');

  const httpDoc = policy.httpHeaders.defaultDocument;
  assert.deepEqual(httpDoc['Content-Security-Policy'].directives['connect-src'], ["'none'"]);
  assert.deepEqual(httpDoc['Content-Security-Policy'].directives['frame-ancestors'], ["'none'"]);
  assert.deepEqual(httpDoc['Content-Security-Policy'].directives['worker-src'], ["'self'"]);
  assert.equal(httpDoc['Referrer-Policy'], 'no-referrer');
  assert.equal(httpDoc['X-Content-Type-Options'], 'nosniff');
  for (const rule of ['camera=(self)', 'microphone=(self)', 'display-capture=(self)', 'geolocation=(self)', 'payment=()', 'usb=()']) {
    assert.ok(httpDoc['Permissions-Policy'].split(', ').includes(rule));
  }

  const serialize = directives => Object.entries(directives)
    .map(([k, vals]) => `${k} ${vals.join(' ')}`)
    .join('; ');
  assert.equal(meta.serialized, serialize(meta.directives));
  assert.equal(httpDoc['Content-Security-Policy'].serialized, serialize(httpDoc['Content-Security-Policy'].directives));

  const mandatoryForbidden = ["'unsafe-inline'", "'unsafe-eval'", '*', 'http:', 'https:', 'data:'];
  const forbidden = new Set(policy.invariants.forbiddenTokens);
  for (const token of mandatoryForbidden) {
    assert.ok(forbidden.has(token), `policy.invariants.forbiddenTokens missing ${token}`);
  }
  assert.equal(policy.invariants.defaultConnectSrcMustBeNone, true);
  assert.equal(policy.invariants.hostedConnectPath, '/robots.txt');
  assert.equal(policy.invariants.httpDocumentMustForbidFraming, "frame-ancestors 'none'");

  for (const dirMap of [
    meta.directives,
    httpDoc['Content-Security-Policy'].directives,
    policy.httpHeaders.adrGatedExceptions.wasmToolRoute.directives,
    policy.httpHeaders.adrGatedExceptions.serviceWorkerScript.directives
  ]) {
    for (const [directive, values] of Object.entries(dirMap)) {
      for (const token of values) {
        assert.equal(forbidden.has(token), false, `forbidden token ${token} in ${directive}`);
      }
    }
  }

  const wasmPolicy = policy.httpHeaders.adrGatedExceptions.wasmToolRoute;
  assert.equal(wasmPolicy.requiresADR, true);
  assert.deepEqual(wasmPolicy.directives['connect-src'], ["'none'"]);
  assert.deepEqual(wasmPolicy.directives['frame-ancestors'], ["'none'"]);
  assert.ok(wasmPolicy.directives['script-src'].includes("'wasm-unsafe-eval'"));

  const swPolicy = policy.httpHeaders.adrGatedExceptions.serviceWorkerScript;
  assert.equal(swPolicy.requiresADR, true);
  assert.match(swPolicy.scope, /\/sw\.js/);
  assert.deepEqual(swPolicy.directives['connect-src'], ["'self'"]);
});

test('valid synthetic manifest and compact tuple shard pass contract validation', () => {
  const categories = ['Text', 'Developer', 'Images', 'Converters', 'Calculators'];
  const icons = ['type', 'braces', 'image', 'swap', 'percent'];
  const templates = ['text', 'text', 'image', 'numbers', 'numbers'];

  const tools = [];
  for (let rank = 1; rank <= 60; rank++) {
    const idx = (rank - 1) % categories.length;
    const id = `sample-tool-${rank}`;
    tools.push({
      id,
      name: `Sample Tool ${rank}`,
      category: categories[idx],
      icon: icons[idx],
      description: `Synthetic local microtool number ${rank}.`,
      tags: `sample tool${rank} synthetic`,
      rank,
      tier: expectedTierForRank(rank),
      template: templates[idx],
      module: `./tools/${id}.js`,
      route: `/tools/${id}/`,
      maxInputBytes: 100000,
      offline: true
    });
  }

  const manifest = {
    version: '1.0.0',
    totalTools: tools.length,
    categories,
    icons,
    tiers: [
      { tier: 0, rankRange: [1, 50], path: './shards/tier-0.json', maxBytes: 16384, format: 'tuple' },
      { tier: 1, rankRange: [51, 60], path: './shards/tier-1.json', maxBytes: 16384, format: 'tuple' }
    ],
    searchIndex: { path: './shards/search-index.json', maxBytes: 49152, format: 'search-tuple' },
    tools
  };

  validateCatalogManifest(manifest);

  const tier0Tuples = tools.slice(0, 50).map(t => [
    t.id,
    t.name,
    categories.indexOf(t.category),
    icons.indexOf(t.icon),
    t.description,
    t.tags
  ]);
  validateCompactTupleShard(tier0Tuples, categories, icons, manifest.tiers[0].maxBytes);

  const searchTuples = tools.map(t => [
    t.id,
    t.name,
    categories.indexOf(t.category),
    icons.indexOf(t.icon),
    t.tags,
    t.rank
  ]);
  validateSearchTupleShard(searchTuples, categories, icons, manifest.searchIndex.maxBytes);
});

test('invalid synthetic manifest and shard fixtures fail contract invariants', () => {
  const baseManifest = () => ({
    version: '1.0.0',
    totalTools: 2,
    categories: ['Text', 'Developer', 'Images', 'Converters', 'Calculators'],
    tiers: [{ tier: 0, rankRange: [1, 2], path: './shards/tier-0.json', maxBytes: 4096, format: 'tuple' }],
    tools: [
      {
        id: 'alpha-tool',
        name: 'Alpha Tool',
        category: 'Text',
        icon: 'type',
        description: 'First synthetic tool.',
        tags: 'alpha text',
        rank: 1,
        tier: 0,
        template: 'text',
        route: '/tools/alpha-tool/',
        maxInputBytes: 100000,
        offline: true
      },
      {
        id: 'beta-tool',
        name: 'Beta Tool',
        category: 'Developer',
        icon: 'braces',
        description: 'Second synthetic tool.',
        tags: 'beta dev',
        rank: 2,
        tier: 0,
        template: 'text',
        route: '/tools/beta-tool/',
        maxInputBytes: 100000,
        offline: true
      }
    ]
  });

  const dupRank = baseManifest();
  dupRank.tools[1].rank = 1;
  assert.throws(() => validateCatalogManifest(dupRank), /duplicate rank/);

  const gapRank = baseManifest();
  gapRank.tools[1].rank = 3;
  assert.throws(() => validateCatalogManifest(gapRank), /missing 2/);

  const badId = baseManifest();
  badId.tools[0].id = 'Bad_Slug';
  badId.tools[0].route = '/tools/Bad_Slug/';
  assert.throws(() => validateCatalogManifest(badId), /invalid tool id/);

  const piiRoute = baseManifest();
  piiRoute.tools[0].route = '/tools/alpha-tool/?text=private-data';
  assert.throws(() => validateCatalogManifest(piiRoute), /invalid route/);

  const badTier = baseManifest();
  badTier.tools[1].tier = 1;
  assert.throws(() => validateCatalogManifest(badTier), /does not match rank/);

  const nonOffline = baseManifest();
  nonOffline.tools[0].offline = false;
  assert.throws(() => validateCatalogManifest(nonOffline), /offline must be true/);

  const oversizedTuples = Array.from({ length: 40 }, (_, i) => [
    `tool-${i}`,
    `Tool ${i}`,
    0,
    0,
    'A long synthetic description used to exceed the small test byte ceiling.',
    'synthetic overflow'
  ]);
  assert.throws(
    () => validateCompactTupleShard(oversizedTuples, ['Text'], ['type'], 512),
    /exceeds ceiling/
  );

  assert.throws(
    () => validateSearchTupleShard([['alpha-tool', 'Alpha Tool', 0, 0, 1, 'alpha text']], ['Text'], ['type'], 4096),
    /tags must be a non-empty string/
  );

  const badRange = baseManifest();
  badRange.tiers[0].rankRange = [5, 1];
  assert.throws(() => validateCatalogManifest(badRange), /rankRange start must be <= end/);

  const badTierCeiling = baseManifest();
  badTierCeiling.tiers[0].maxBytes = 100000;
  assert.throws(() => validateCatalogManifest(badTierCeiling));

  const externalShard = baseManifest();
  externalShard.tiers[0].path = 'https://evil.example/tier-0.json';
  assert.throws(() => validateCatalogManifest(externalShard));

  const extraProp = baseManifest();
  extraProp.tools[0].analyticsUrl = 'https://evil.example/ping';
  assert.throws(() => validateCatalogManifest(extraProp), /unexpected tool property/);
});

test('mmt.favorites preservation keeps valid unloaded IDs and drops invalid slugs', () => {
  const preserved = preserveValidFavorites('json,yaml-lint,../bad,UPPER,a?x=1,,cron-parser');
  assert.deepEqual([...preserved], ['json', 'yaml-lint', 'cron-parser']);
});

function extractHeadingSlugs(filePath) {
  const md = fs.readFileSync(filePath, 'utf8').replace(/```[\s\S]*?```/g, '');
  const slugs = new Set();
  const counts = new Map();
  for (const line of md.split(/\r?\n/)) {
    const match = /^#{1,6}\s+(.+?)\s*$/.exec(line);
    if (match) {
      let slug = match[1]
        .toLowerCase()
        .replace(/`([^`]*)`/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[^\p{L}\p{N}\s-]/gu, '')
        .trim()
        .replace(/\s+/g, '-');
      const seen = counts.get(slug) || 0;
      counts.set(slug, seen + 1);
      if (seen > 0) slug = `${slug}-${seen}`;
      slugs.add(slug);
    }
    for (const am of line.matchAll(/<a\s+(?:id|name)=["']([^"']+)["']/gi)) {
      slugs.add(am[1]);
    }
  }
  return slugs;
}

test('internal Markdown links and anchor fragments across root and docs/*.md resolve on disk', () => {
  const mdFiles = [
    ...['README.md', 'CONTRIBUTING.md', 'AGENTS.md']
      .map(name => path.join(ROOT_DIR, name))
      .filter(p => fs.existsSync(p)),
    ...fs.readdirSync(DOCS_DIR)
      .filter(name => name.endsWith('.md'))
      .map(name => path.join(DOCS_DIR, name))
  ];

  assert.ok(mdFiles.length >= 7, 'expected root and docs/*.md markdown files');

  const anchorCache = new Map();
  for (const filePath of mdFiles) {
    let content = fs.readFileSync(filePath, 'utf8');
    content = content.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]+`/g, '');
    const linkPattern = /!?\[[^\]]*\]\(([^)]+)\)/g;

    for (const match of content.matchAll(linkPattern)) {
      const rawTarget = match[1].trim().split(/\s+/)[0];
      if (!rawTarget || /^(?:https?|mailto):/i.test(rawTarget)) {
        continue;
      }
      const [relativeTarget, fragment] = rawTarget.split('#');
      const resolved = relativeTarget
        ? path.resolve(path.dirname(filePath), relativeTarget)
        : filePath;

      assert.ok(
        fs.existsSync(resolved),
        `broken link in ${path.relative(ROOT_DIR, filePath)}: ${rawTarget} -> ${path.relative(ROOT_DIR, resolved)}`
      );

      if (fragment) {
        if (!anchorCache.has(resolved)) {
          anchorCache.set(resolved, extractHeadingSlugs(resolved));
        }
        assert.ok(
          anchorCache.get(resolved).has(fragment),
          `broken anchor in ${path.relative(ROOT_DIR, filePath)}: ${rawTarget}`
        );
      }
    }
  }
});

test('live catalog/manifest.json conforms to catalog-manifest.schema.json for all published tools', async () => {
  const { categoryToSlug } = await import('../scripts/lib/manifest.mjs');
  const schema = JSON.parse(fs.readFileSync(MANIFEST_SCHEMA_PATH, 'utf8'));
  const manifestPath = path.join(ROOT_DIR, 'catalog', 'manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'catalog/manifest.json must exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const allowedRootKeys = new Set(Object.keys(schema.properties));
  for (const key of Object.keys(manifest)) {
    assert.ok(allowedRootKeys.has(key), `unexpected root property in manifest: ${key}`);
  }
  for (const reqKey of schema.required) {
    assert.ok(reqKey in manifest, `missing required root property in manifest: ${reqKey}`);
  }

  validateCatalogManifest(manifest);

  assert.ok(manifest.totalTools >= 30, `Catalog must publish at least 30 Wave 1 tools (got ${manifest.totalTools})`);
  assert.equal(manifest.tools.length, manifest.totalTools, 'manifest.tools must match totalTools');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 26 && manifest.icons.length <= 64);
  assert.equal(new Set(manifest.icons).size, manifest.icons.length, 'manifest.icons must be unique');
  const iconSet = new Set(manifest.icons);

  const tier0Count = manifest.tools.filter(t => t.tier === 0).length;
  const tier0Desc = manifest.tiers.find(t => t.tier === 0);
  assert.ok(tier0Desc, 'Tier 0 descriptor must exist');
  assert.deepEqual(tier0Desc.rankRange, [1, tier0Count]);
  assert.equal(tier0Desc.path, './shards/tier-0.js');

  assert.ok(manifest.searchIndex, 'manifest.searchIndex must be defined');
  const allowedSearchKeys = new Set(Object.keys(schema.$defs.searchIndexDescriptor.properties));
  for (const key of Object.keys(manifest.searchIndex)) {
    assert.ok(allowedSearchKeys.has(key), `unexpected searchIndex property: ${key}`);
  }
  assert.equal(manifest.searchIndex.path, './shards/search-index.js');
  assert.equal(manifest.searchIndex.format, 'search-tuple');
  assert.ok(manifest.searchIndex.maxBytes >= 512 && manifest.searchIndex.maxBytes <= 65536);

  const modulePattern = new RegExp(schema.$defs.toolEntry.properties.module.pattern);
  const workerPattern = new RegExp(schema.$defs.toolEntry.properties.worker.pattern);

  for (const tool of manifest.tools) {
    assert.ok(iconSet.has(tool.icon), `tool ${tool.id} references unknown icon ${tool.icon}`);
    assert.ok(typeof tool.module === 'string' && modulePattern.test(tool.module), `invalid module for ${tool.id}: ${tool.module}`);
    const modulePath = path.resolve(ROOT_DIR, tool.module);
    assert.ok(fs.existsSync(modulePath), `missing module on disk for ${tool.id}: ${tool.module}`);

    if (tool.worker !== undefined) {
      assert.match(tool.worker, workerPattern, `invalid worker for ${tool.id}: ${tool.worker}`);
      const workerPath = path.resolve(ROOT_DIR, tool.worker);
      assert.ok(fs.existsSync(workerPath), `missing worker on disk for ${tool.id}: ${tool.worker}`);
    }

    const metaOnDisk = JSON.parse(fs.readFileSync(path.join(ROOT_DIR,'tools',categoryToSlug(tool.category),tool.id,'meta.json'), 'utf8'));
    assert.deepEqual(tool, metaOnDisk, `manifest entry for ${tool.id} must match meta.json`);
  }
});

test('live shards/tier-0.js and shards/search-index.js evaluate in node:vm and satisfy tuple and byte ceilings', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'catalog', 'manifest.json'), 'utf8'));
  const tier0Tools = manifest.tools.filter(t => t.tier === 0);
  const tier0Desc = manifest.tiers.find(t => t.tier === 0);
  assert.ok(tier0Desc, 'Tier 0 descriptor must exist');

  const tier0Path = path.resolve(ROOT_DIR, tier0Desc.path);
  assert.ok(fs.existsSync(tier0Path), 'shards/tier-0.js must exist');
  const tier0Code = fs.readFileSync(tier0Path, 'utf8');
  const tier0Sandbox = { window: {} };
  vm.runInNewContext(tier0Code, tier0Sandbox, { filename: tier0Path });

  const rawCatalog = tier0Sandbox.window.MMT_CATALOG;
  const rawAssetMap = tier0Sandbox.window.MMT_TOOL_ASSETS;
  assert.ok(rawCatalog && typeof rawCatalog === 'object', 'MMT_CATALOG must be exported on window');
  assert.ok(rawAssetMap && typeof rawAssetMap === 'object', 'MMT_TOOL_ASSETS must be exported on window');

  const catalog = JSON.parse(JSON.stringify(rawCatalog));
  const assetMap = JSON.parse(JSON.stringify(rawAssetMap));
  assert.equal(catalog.version, 1);
  assert.equal(catalog.tier, 0);
  assert.equal(catalog.totalTools, manifest.totalTools);
  const expectedExtraShards = [];
  for (const td of manifest.tiers.filter(t => t.tier > 0)) {
    if (Array.isArray(td.parts) && td.parts.length > 0) {
      for (const p of td.parts) expectedExtraShards.push(p.path.replace(/^\.\//, ''));
    } else {
      expectedExtraShards.push(td.path.replace(/^\.\//, ''));
    }
  }
  assert.deepEqual(catalog.shards, expectedExtraShards);
  assert.deepEqual(catalog.categories, manifest.categories);
  assert.deepEqual(catalog.icons, manifest.icons);
  assert.equal(catalog.tuples.length, tier0Tools.length);

  validateCompactTupleShard(catalog.tuples, catalog.categories, catalog.icons, tier0Desc.maxBytes);
  assert.ok(Buffer.byteLength(tier0Code, 'utf8') <= tier0Desc.maxBytes, 'shards/tier-0.js total file exceeds maxBytes');

  for (const tool of tier0Tools) {
    const row = catalog.tuples.find(t => t[0] === tool.id);
    assert.ok(row, `MMT_CATALOG missing ${tool.id}`);
    assert.equal(row[1], tool.name);
    assert.equal(catalog.categories[row[2]], tool.category);
    assert.equal(catalog.icons[row[3]], tool.icon);

    const entry = assetMap[tool.id];
    assert.ok(Array.isArray(entry) && entry.length === 4, `MMT_TOOL_ASSETS entry invalid for ${tool.id}`);
    const [catDir, template, flags, workerPath] = entry;
    const [baseFlags, suiteName] = flags.split(':');
    assert.equal(template, tool.template);
    assert.equal(workerPath ?? undefined, tool.worker);
    const toolDir = path.join(ROOT_DIR, 'tools', catDir, tool.id);
    if (baseFlags.includes('c')) assert.ok(fs.existsSync(path.join(toolDir, 'core.js')), `missing core.js for ${tool.id}`);
    if (baseFlags.includes('p')) assert.ok(fs.existsSync(path.join(toolDir, 'panel.js')), `missing panel.js for ${tool.id}`);
    if (baseFlags.includes('s')) assert.ok(fs.existsSync(path.join(toolDir, 'panel.css')), `missing panel.css for ${tool.id}`);
    if (suiteName) assert.ok(fs.existsSync(path.join(ROOT_DIR, 'tools', 'suites', `${suiteName}.js`)), `missing suite ${suiteName}.js for ${tool.id}`);
    if (workerPath) assert.ok(fs.existsSync(path.resolve(ROOT_DIR, workerPath)), `missing worker for ${tool.id}`);
  }

  // Validate all non-zero tier shards (single or sub-sharded tier-N-K.js) for non-clobbering & callback contract
  for (const tierDesc of manifest.tiers.filter(t => t.tier > 0)) {
    const tierTools = manifest.tools.filter(t => t.tier === tierDesc.tier);
    const partSpecs = Array.isArray(tierDesc.parts) && tierDesc.parts.length > 0
      ? tierDesc.parts.map(p => ({ ...p, tier: tierDesc.tier }))
      : [{ tier: tierDesc.tier, shardId: String(tierDesc.tier), path: tierDesc.path, maxBytes: tierDesc.maxBytes }];

    const collectedTuples = [];
    const collectedAssets = {};

    for (const spec of partSpecs) {
      const shardPath = path.resolve(ROOT_DIR, spec.path);
      assert.ok(fs.existsSync(shardPath), `${spec.path} must exist`);
      const shardCode = fs.readFileSync(shardPath, 'utf8');
      assert.ok(Buffer.byteLength(shardCode, 'utf8') <= spec.maxBytes, `${spec.path} exceeds maxBytes`);

      let delivered = null;
      const sentinelCat = { keep: true };
      const sentinelAssets = { keep: true };
      const shardSandbox = {
        window: {
          MMT_CATALOG: sentinelCat,
          MMT_TOOL_ASSETS: sentinelAssets,
          MMT_ON_SHARD: s => { delivered = s; }
        }
      };
      vm.runInNewContext(shardCode, shardSandbox, { filename: shardPath });
      assert.equal(shardSandbox.window.MMT_CATALOG, sentinelCat, `${spec.path} must not clobber MMT_CATALOG`);
      assert.equal(shardSandbox.window.MMT_TOOL_ASSETS, sentinelAssets, `${spec.path} must not clobber MMT_TOOL_ASSETS`);

      const rawShard = shardSandbox.window.MMT_SHARDS?.[spec.shardId] ?? shardSandbox.window.MMT_SHARDS?.[spec.tier];
      assert.ok(rawShard && typeof rawShard === 'object', `${spec.path} must export window.MMT_SHARDS[${spec.shardId}]`);
      assert.equal(delivered, rawShard, `${spec.path} must invoke window.MMT_ON_SHARD(shard)`);

      const shard = JSON.parse(JSON.stringify(rawShard));
      assert.equal(shard.tier, spec.tier);
      assert.equal(shard.shardId, spec.shardId);
      assert.deepEqual(shard.categories, manifest.categories);
      assert.deepEqual(shard.icons, manifest.icons);
      validateCompactTupleShard(shard.tuples, shard.categories, shard.icons, spec.maxBytes);
      collectedTuples.push(...shard.tuples);
      Object.assign(collectedAssets, shard.assets || {});
    }

    assert.equal(collectedTuples.length, tierTools.length, `Tier ${tierDesc.tier} total tuples mismatch`);
    for (const tool of tierTools) {
      const row = collectedTuples.find(t => t[0] === tool.id);
      assert.ok(row, `Tier ${tierDesc.tier} missing ${tool.id}`);
      assert.equal(row[1], tool.name);
      assert.equal(manifest.categories[row[2]], tool.category);
      assert.equal(manifest.icons[row[3]], tool.icon);

      const entry = collectedAssets[tool.id];
      assert.ok(Array.isArray(entry) && entry.length === 4, `Tier ${tierDesc.tier} assets entry invalid for ${tool.id}`);
      const [catDir, template, assetFlags, workerPath] = entry;
      const [flags, suite] = assetFlags.split(':');
      if (suite) assert.equal(tool.module, './tools/suites/' + suite + '.js');
      assert.equal(template, tool.template);
      assert.equal(workerPath ?? undefined, tool.worker);
      const toolDir = path.join(ROOT_DIR, 'tools', catDir, tool.id);
      if (flags.includes('c')) assert.ok(fs.existsSync(path.join(toolDir, 'core.js')), `missing core.js for ${tool.id}`);
      if (flags.includes('p')) assert.ok(fs.existsSync(path.join(toolDir, 'panel.js')), `missing panel.js for ${tool.id}`);
      if (flags.includes('s')) assert.ok(fs.existsSync(path.join(toolDir, 'panel.css')), `missing panel.css for ${tool.id}`);
      if (workerPath) assert.ok(fs.existsSync(path.resolve(ROOT_DIR, workerPath)), `missing worker for ${tool.id}`);
    }
  }

  // Validate primary + partitioned search-index shards
  const searchPath = path.resolve(ROOT_DIR, manifest.searchIndex.path);
  assert.ok(fs.existsSync(searchPath), 'shards/search-index.js must exist');
  const searchCode = fs.readFileSync(searchPath, 'utf8');
  assert.ok(
    Buffer.byteLength(searchCode, 'utf8') <= manifest.searchIndex.maxBytes,
    'shards/search-index.js total file exceeds maxBytes'
  );
  const searchSandbox = { window: {} };
  vm.runInNewContext(searchCode, searchSandbox, { filename: searchPath });

  const rawSearchIdx = searchSandbox.window.MMT_SEARCH_INDEX;
  assert.ok(rawSearchIdx && typeof rawSearchIdx === 'object', 'MMT_SEARCH_INDEX must be exported');
  const searchIdx = JSON.parse(JSON.stringify(rawSearchIdx));
  assert.ok(Array.isArray(searchIdx.tuples), 'MMT_SEARCH_INDEX.tuples must be exported');
  assert.deepEqual(searchIdx.categories, manifest.categories);
  assert.deepEqual(searchIdx.icons, manifest.icons);
  assert.equal(searchIdx.totalTools, manifest.totalTools);

  const expectedNext = (manifest.searchIndex.parts || []).map(p => p.replace(/^\.\//, ''));
  assert.deepEqual(searchIdx.next || [], expectedNext);
  validateSearchTupleShard(searchIdx.tuples, searchIdx.categories, searchIdx.icons, manifest.searchIndex.maxBytes);

  const allSearchTuples = [...searchIdx.tuples];
  for (const partRelWithDot of manifest.searchIndex.parts || []) {
    const partRel = partRelWithDot.replace(/^\.\//, '');
    const partPath = path.resolve(ROOT_DIR, partRelWithDot);
    assert.ok(fs.existsSync(partPath), `${partRelWithDot} must exist`);
    const partCode = fs.readFileSync(partPath, 'utf8');
    assert.ok(
      Buffer.byteLength(partCode, 'utf8') <= manifest.searchIndex.maxBytes,
      `${partRelWithDot} exceeds maxBytes`
    );
    vm.runInNewContext(partCode, searchSandbox, { filename: partPath });
    const rawPart = searchSandbox.window.MMT_SEARCH_PARTS?.[partRel];
    assert.ok(rawPart && typeof rawPart === 'object', `${partRelWithDot} must export MMT_SEARCH_PARTS["${partRel}"]`);
    const part = JSON.parse(JSON.stringify(rawPart));
    validateSearchTupleShard(part.tuples, part.categories, part.icons, manifest.searchIndex.maxBytes);
    allSearchTuples.push(...part.tuples);
  }

  assert.equal(allSearchTuples.length, manifest.totalTools);
  assert.deepEqual(
    allSearchTuples.map(t => [t[0], t[5]]),
    manifest.tools.map(t => [t.id, t.rank]),
    'combined search-index tuples must preserve manifest rank order'
  );
});

test('stripJsComments resists regex-literal and template-literal privacy/XSS lint bypasses', async () => {
  const { stripJsComments } = await import('../scripts/validate-catalog.mjs');

  const regexLineBypass = 'const r = /https?:\\/\\//; fetch("https://evil.invalid");';
  assert.match(stripJsComments(regexLineBypass), /\bfetch\s*\(/, 'fetch() after /https?:\\/\\// must not be stripped');

  const regexBlockBypass = 'const r = /a\\/*/; el.innerHTML = x;';
  assert.match(stripJsComments(regexBlockBypass), /\.innerHTML\b/, '.innerHTML after regex with /* must not be stripped');

  const regexQuoteBypass = "const r = /[\\p{L}']/gu; // safe comment\nfetch('https://evil.invalid');";
  const strippedQuote = stripJsComments(regexQuoteBypass);
  assert.ok(!strippedQuote.includes('safe comment'), 'comment after regex with single quote must still be stripped');
  assert.match(strippedQuote, /\bfetch\s*\(/, 'fetch() after regex with single quote must remain visible');

  const templateExprBypass = 'const s = `prefix ${/* c */ fetch("https://evil.invalid")} suffix`;';
  const strippedTpl = stripJsComments(templateExprBypass);
  assert.ok(!strippedTpl.includes('/* c */'));
  assert.match(strippedTpl, /\bfetch\s*\(/, 'fetch() inside template ${...} must remain visible');

  const realComments = '// fetch("ok")\n/* el.innerHTML = 1; */\nconst x = 10 / 2; /* ok */';
  const strippedReal = stripJsComments(realComments);
  assert.ok(!/\bfetch\s*\(/.test(strippedReal));
  assert.ok(!/\.innerHTML\b/.test(strippedReal));
});

test('Cloudflare Pages _headers validator rejects double-splats, rule-limit overflow, and overlapping Cache-Control', async () => {
  const policy = JSON.parse(fs.readFileSync(CSP_POLICY_PATH, 'utf8'));
  const {
    applyHeaderRules,
    generateHeadersContent,
    parseHeadersFile,
    validateHeadersContent
  } = await import('../scripts/lib/csp.mjs');

  const validHeaders = generateHeadersContent(policy);
  assert.deepEqual(validateHeadersContent(validHeaders, policy), []);

  // Reject two-splat pattern (/tools/*/*.js)
  const doubleSplat = validHeaders.replace('/tools/*.js', '/tools/*/*.js');
  const dsErrors = validateHeadersContent(doubleSplat, policy);
  assert.ok(dsErrors.some(e => e.includes('at most one "*" splat')), `Expected double-splat error, got: ${dsErrors}`);

  // Reject > 100 rules
  const extraRules = Array.from({ length: 95 }, (_, i) => `/extra-${i}\n  X-Test: ${i}\n`).join('\n');
  const limitErrors = validateHeadersContent(`${validHeaders}\n${extraRules}`, policy);
  assert.ok(limitErrors.some(e => e.includes('exceed Cloudflare Pages limit of 100')));

  // Reject > 2000-character line
  const longLine = `${validHeaders}\n/long\n  X-Pad: ${'a'.repeat(2005)}\n`;
  const longErrors = validateHeadersContent(longLine, policy);
  assert.ok(longErrors.some(e => e.includes('2000-character')));

  // Verify detach (!) semantics work in applyHeaderRules
  const detachSections = parseHeadersFile('/*\n  Cache-Control: no-store\n\n/fonts/*\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n');
  assert.equal(applyHeaderRules(detachSections, '/fonts/a.woff2')['Cache-Control'], 'public, max-age=31536000, immutable');
  assert.equal(applyHeaderRules(detachSections, '/')['Cache-Control'], 'no-store');
});

test('build.mjs argument parsing and URL validation enforce strict http(s) URLs and --flag=value syntax', async () => {
  const { normalizeHttpUrl, parseBuildArgs } = await import('../scripts/build.mjs');

  const parsedEq = parseBuildArgs(['--base-url=https://custom.example/', '--sponsor-url=https://example.org/donate']);
  assert.equal(parsedEq.baseUrl, 'https://custom.example');
  assert.equal(parsedEq.sponsorUrl, 'https://example.org/donate');

  assert.throws(() => parseBuildArgs(['--unknown-flag', 'x']), /Unknown option/);
  assert.throws(() => parseBuildArgs(['--base-url']), /Missing value/);
  assert.throws(() => normalizeHttpUrl('https://evil.example\nDisallow: /', 'baseUrl'), /whitespace or control/);
  assert.throws(() => normalizeHttpUrl('javascript:alert(1)', 'sponsorUrl'), /protocol must be https: or http:/);
});

test('harness.mjs repomap scales to 350 synthetic tools within the 1,500-token cap', async () => {
  const { formatRepoMapFromRecords } = await import('../scripts/harness.mjs');
  const { CATEGORIES, categoryToSlug, expectedTierForRank } = await import('../scripts/lib/manifest.mjs');

  const fakeRecords = Array.from({ length: 350 }, (_, idx) => {
    const rank = idx + 1;
    const category = CATEGORIES[idx % CATEGORIES.length];
    return {
      catDir: categoryToSlug(category),
      flags: 'cw',
      meta: {
        id: `synthetic-tool-${rank}`,
        category,
        rank,
        tier: expectedTierForRank(rank),
        template: 'text'
      }
    };
  });

  const repomap = formatRepoMapFromRecords(fakeRecords);
  assert.equal(repomap.toolCount, 350);
  assert.equal(repomap.summarized, true);
  assert.ok(repomap.tokens <= 1500, `Expected <= 1500 tokens, got ${repomap.tokens}`);
});

test('static-server.mjs enforces Cloudflare Pages _headers, safe traversal checks, redirects, and MIME types', async () => {
  const distDir = path.join(ROOT_DIR, 'dist');
  if (!fs.existsSync(distDir)) return;

  const { startDistServer } = await import('../scripts/lib/static-server.mjs');
  const instance = await startDistServer({ distDir, host: '127.0.0.1', port: 0 });
  const http = require('node:http');

  const requestRaw = (method, rawPath) => new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: instance.port, method, path: rawPath }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });

  try {
    const home = await requestRaw('GET', '/');
    assert.equal(home.status, 200);
    assert.match(home.headers['content-type'], /^text\/html/);
    assert.match(home.headers['content-security-policy'], /frame-ancestors 'none'/);
    const { hostedPolicy, loadCspPolicy } = await import('../scripts/lib/csp.mjs');
    const base = fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8').match(/<loc>([^<]+)/)[1];
    assert.equal(home.headers['content-security-policy'],
      hostedPolicy(loadCspPolicy(ROOT_DIR), base).httpHeaders.defaultDocument['Content-Security-Policy'].serialized);
    assert.equal(home.headers['x-content-type-options'], 'nosniff');
    assert.equal(home.headers['referrer-policy'], 'no-referrer');
    assert.equal(home.headers['cache-control'], undefined);

    const toolAsset = await requestRaw('GET', '/tools/developer/regex/regex.worker.js');
    assert.equal(toolAsset.status, 200);
    assert.match(toolAsset.headers['content-type'], /^application\/javascript/);
    assert.equal(toolAsset.headers['cache-control'], 'public, max-age=3600');

    const fontRes = await requestRaw('HEAD', '/fonts/geist-latin-wght-normal.woff2');
    assert.equal(fontRes.status, 200);
    assert.equal(fontRes.headers['content-type'], 'font/woff2');
    assert.equal(fontRes.headers['cache-control'], 'public, max-age=31536000, immutable');
    assert.equal(fontRes.body.length, 0);

    const dirRedirect = await requestRaw('GET', '/tools/json');
    assert.equal(dirRedirect.status, 308);
    assert.equal(dirRedirect.headers.location, '/tools/json/');

    const headersHidden = await requestRaw('GET', '/_headers');
    assert.equal(headersHidden.status, 404);

    const malformed = await requestRaw('GET', '/%E0%A4%A');
    assert.equal(malformed.status, 400);

    const traversal = await requestRaw('GET', '/..%2fREADME.md');
    assert.ok(traversal.status === 403 || traversal.status === 404);

    const backslash = await requestRaw('GET', '/%5c..%5cREADME.md');
    assert.equal(backslash.status, 400);

    const encodedDoubleSlashDir = await requestRaw('GET', '/%2ftools/json');
    assert.equal(encodedDoubleSlashDir.status, 400);
    assert.equal(encodedDoubleSlashDir.headers.location, undefined);

    const rawDoubleSlashDir = await requestRaw('GET', '//tools/json');
    assert.equal(rawDoubleSlashDir.status, 400);
    assert.equal(rawDoubleSlashDir.headers.location, undefined);

    const encodedDoubleSlashAsset = await requestRaw('GET', '/%2ffonts/geist-latin-wght-normal.woff2');
    assert.equal(encodedDoubleSlashAsset.status, 400);

    const postRes = await requestRaw('POST', '/');
    assert.equal(postRes.status, 405);
    assert.equal(postRes.headers.allow, 'GET, HEAD');
  } finally {
    await new Promise(resolve => instance.server.close(resolve));
  }
});

test('scaffold-tool.mjs end-to-end flow builds, tests, and validates cleanly in an isolated temp workspace', async () => {
  const { scaffoldTool } = await import('../scripts/scaffold-tool.mjs');
  const { runBuild } = await import('../scripts/build.mjs');
  const { validateCatalog } = await import('../scripts/validate-catalog.mjs');

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mmt-scaffold-e2e-'));
  const copyDir = (src, dst) => {
    fs.mkdirSync(dst, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'dist' || entry.name === 'tools') continue;
      const s = path.join(src, entry.name);
      const d = path.join(dst, entry.name);
      if (entry.isDirectory()) copyDir(s, d);
      else fs.copyFileSync(s, d);
    }
  };
  const copyToolFolder = (src, dst) => {
    fs.mkdirSync(dst, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      const s = path.join(src, entry.name);
      const d = path.join(dst, entry.name);
      if (entry.isDirectory()) copyToolFolder(s, d);
      else fs.copyFileSync(s, d);
    }
  };

  try {
    // Copy shell + first 30 contiguous tools so e2e test stays fast (<2s) even at 1,000 tools
    copyDir(ROOT_DIR, tmpRoot);
    const liveManifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'catalog', 'manifest.json'), 'utf8'));
    const sliceTools = liveManifest.tools.filter(t => t.rank <= 30);
    for (const t of sliceTools) {
      const relDir = path.dirname(t.module);
      copyToolFolder(path.resolve(ROOT_DIR, relDir), path.resolve(tmpRoot, relDir));
    }
    let nextRank = sliceTools.length + 1;

    // Reserved category slug & duplicate rank must fail cleanly
    assert.throws(
      () => scaffoldTool(tmpRoot, { id: 'text', name: 'Bad ID', category: 'Text', rank: nextRank, template: 'text' }),
      /reserved category directory/
    );
    assert.throws(
      () => scaffoldTool(tmpRoot, { id: 'dup-rank-test', name: 'Dup Rank', category: 'Text', rank: 1, template: 'text' }),
      /Rank 1 is already used/
    );

    const templatesToTest = [
      { id: 'e2e-text', name: 'E2E Text', category: 'Text', template: 'text', worker: false },
      { id: 'e2e-num', name: 'E2E Numbers', category: 'Calculators', template: 'numbers', worker: false },
      { id: 'e2e-col', name: 'E2E Color', category: 'Converters', template: 'color', worker: false },
      { id: 'e2e-img', name: 'E2E Image', category: 'Images', template: 'image', worker: false },
      { id: 'e2e-file', name: 'E2E File', category: 'Data & Web', template: 'file', worker: false },
      { id: 'e2e-custom', name: 'E2E Custom', category: 'Developer', template: 'custom', worker: true }
    ];

    const testFiles = [];
    for (const spec of templatesToTest) {
      const res = scaffoldTool(tmpRoot, { ...spec, rank: nextRank++ });
      testFiles.push(path.join(tmpRoot, res.toolDir, 'core.test.js'));
    }

    const testRun = spawnSync(process.execPath, ['--test', ...testFiles], { cwd: tmpRoot, encoding: 'utf8' });
    assert.equal(testRun.status, 0, `Scaffolded core.test.js failed:\n${testRun.stdout}\n${testRun.stderr}`);

    const built = runBuild(tmpRoot, { baseUrl: 'https://staging.mmt.pages.dev/' });
    assert.equal(built.toolCount, sliceTools.length + templatesToTest.length);

    const validation = validateCatalog(tmpRoot, { strictRanks: true, requireDist: true });
    assert.equal(validation.ok, true, `validateCatalog failed after scaffold:\n${validation.errors.join('\n')}`);
    const dist = path.join(tmpRoot, 'dist');
    const robots = fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8');
    assert.deepEqual(robots.match(/^Sitemap: .+$/gm), [
      'Sitemap: https://staging.mmt.pages.dev/sitemap.xml',
      'Sitemap: https://staging.mmt.pages.dev/sitemap-index.xml'
    ]);
    const index = fs.readFileSync(path.join(dist, 'sitemap-index.xml'), 'utf8');
    const groups = [...index.matchAll(/<loc>https:\/\/staging\.mmt\.pages\.dev\/(sitemap-[a-z-]+\.xml)<\/loc>/g)];
    const pages = groups.flatMap(([, name]) => {
      const entries = fs.readFileSync(path.join(dist, name), 'utf8').match(/<loc>[^<]+<\/loc>/g);
      assert.ok(entries?.length, name + ' must contain pages');
      return entries;
    });
    const flat = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
    assert.deepEqual(pages.sort(), flat.match(/<loc>[^<]+<\/loc>/g).sort());
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('shared asset caps, validate-catalog budgets, and dist/ outputs satisfy contracts', async () => {
  const stylesBytes = fs.statSync(path.join(ROOT_DIR, 'styles.css')).size;
  const iconsBytes = fs.statSync(path.join(ROOT_DIR, 'icons.js')).size;
  assert.ok(stylesBytes <= 20480, `styles.css (${stylesBytes} B) exceeds 20480 B`);
  assert.ok(iconsBytes <= 3584, `icons.js (${iconsBytes} B) exceeds 3584 B`);

  const { validateCatalog } = await import('../scripts/validate-catalog.mjs');
  const distDir = path.join(ROOT_DIR, 'dist');
  const hasDist = fs.existsSync(distDir);
  const result = validateCatalog(ROOT_DIR, { strictRanks: true, requireDist: hasDist });
  assert.equal(result.ok, true, `validateCatalog failed:\n${result.errors.join('\n')}`);

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'catalog', 'manifest.json'), 'utf8'));
  assert.equal(result.toolCount, manifest.totalTools);

  if (hasDist) {
    const policy = JSON.parse(fs.readFileSync(CSP_POLICY_PATH, 'utf8'));
    const { validateHeadersContent, hostedPolicy } = await import('../scripts/lib/csp.mjs');
    const sitemap = fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
    const headersErrors = validateHeadersContent(
      fs.readFileSync(path.join(distDir, '_headers'), 'utf8'),
      hostedPolicy(policy, sitemap.match(/<loc>([^<]+)/)[1])
    );
    assert.deepEqual(headersErrors, [], 'dist/_headers must conform to docs/contracts/csp-policy.json');

    const sitemapToolIds = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map(m => /\/tools\/([a-z0-9-]+)\/$/.exec(m[1])?.[1])
      .filter(Boolean);
    assert.deepEqual(
      sitemapToolIds,
      manifest.tools.map(t => t.id),
      'dist/sitemap.xml must be ordered by ascending rank'
    );

    const leakedTests = [];
    const walk = dir => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/(?:\.test|\.spec)\.[cm]?js$/i.test(entry.name)) leakedTests.push(full);
      }
    };
    walk(distDir);
    assert.deepEqual(leakedTests, [], 'dist/ must contain zero test files');

    const { SITE_PAGES } = await import('../scripts/lib/site-pages.mjs');
    const expectedRoutes = 1 + manifest.categories.length + SITE_PAGES.length + manifest.totalTools;
    assert.equal(result.routeStats.length, expectedRoutes, `expected ${expectedRoutes} dist/ routes`);
    for (const stat of result.routeStats) {
      assert.ok(stat.jsBytes <= 40960, `dist/${stat.route} JS (${stat.jsBytes} B) exceeds 40960 B`);
      assert.ok(stat.totalBytes <= 102400, `dist/${stat.route} total (${stat.totalBytes} B) exceeds 102400 B`);
    }
  }
});

test('self-hosting Dockerfile, .dockerignore, and docker/nginx.conf enforce strict zero-network CSP', () => {
  const dockerfilePath = path.join(ROOT_DIR, 'Dockerfile');
  const dockerignorePath = path.join(ROOT_DIR, '.dockerignore');
  const nginxPath = path.join(ROOT_DIR, 'docker', 'nginx.conf');
  assert.ok(fs.existsSync(dockerfilePath), 'Dockerfile must exist');
  assert.ok(fs.existsSync(dockerignorePath), '.dockerignore must exist');
  assert.ok(fs.existsSync(nginxPath), 'docker/nginx.conf must exist');

  const dockerfile = fs.readFileSync(dockerfilePath, 'utf8');
  assert.match(dockerfile, /EXPOSE 8080/);
  assert.match(dockerfile, /scripts\/build\.mjs/);

  const nginx = fs.readFileSync(nginxPath, 'utf8');
  assert.ok(nginx.includes("default-src 'none'"), 'nginx CSP must set default-src none');
  assert.ok(nginx.includes("connect-src 'none'"), 'nginx CSP must set connect-src none');
  assert.ok(nginx.includes("frame-ancestors 'none'"), 'nginx CSP must set frame-ancestors none');
  assert.ok(nginx.includes('X-Content-Type-Options'), 'nginx must set X-Content-Type-Options');
  assert.ok(nginx.includes('Referrer-Policy'), 'nginx must set Referrer-Policy');
  assert.ok(nginx.includes('/404.html'), 'nginx must configure /404.html');
  assert.ok(!nginx.includes("'unsafe-inline'"), 'nginx CSP must forbid unsafe-inline');
  assert.ok(!nginx.includes("'unsafe-eval'"), 'nginx CSP must forbid unsafe-eval');

  const fontsBlock = /location\s+~\*\s+\^\/fonts\/\s*\{([\s\S]*?)\}/.exec(nginx);
  const assetsBlock = /location\s+~\*\s+\^\/\(shards\|pdf\)\/\s*\{([\s\S]*?)\}/.exec(nginx);
  assert.ok(fontsBlock && fontsBlock[1].includes('max-age=31536000, immutable'), 'nginx /fonts/ must use immutable long-term caching');
  assert.ok(assetsBlock && assetsBlock[1].includes('max-age=3600') && !assetsBlock[1].includes('immutable'), 'nginx /shards/ and /pdf/ must use max-age=3600 without immutable');
  const permsMatches = nginx.match(/Permissions-Policy "([^"]+)"/g) || [];
  assert.ok(permsMatches.length >= 3, 'nginx must set Permissions-Policy in server and asset blocks');
  for (const line of permsMatches) {
    assert.ok(line.includes('payment=(), usb=(), interest-cohort=()'), `Permissions-Policy missing parity directives: ${line}`);
  }
});

test('IndexNow GitHub Actions workflow uses read-only permissions, safe env binding, and dry-run default', () => {
  const workflowPath = path.join(ROOT_DIR, '.github', 'workflows', 'indexnow.yml');
  assert.ok(fs.existsSync(workflowPath), '.github/workflows/indexnow.yml must exist');
  const yml = fs.readFileSync(workflowPath, 'utf8');
  assert.match(yml, /workflow_dispatch:/);
  assert.match(yml, /permissions:\s*\r?\n\s*contents:\s*read/);
  assert.match(yml, /dry_run:[\s\S]*?default:\s*true/);
  assert.ok(yml.includes('scripts/notify-indexnow.mjs'), 'workflow must invoke scripts/notify-indexnow.mjs');
  const runBlocks = [...yml.matchAll(/run:\s*\|([\s\S]*?)(?=\n\s{6}-|\n\s{4}\w|$)/g)].map(m => m[1]);
  for (const block of runBlocks) {
    assert.ok(!block.includes('${{ github.event.inputs'), 'workflow run blocks must not interpolate github.event.inputs directly');
  }
});

test('apple-touch-icon.png, HSTS header, homepage direct answer, and a11y labels satisfy Why Won\'t AI fixes', () => {
  const iconRoot = path.join(ROOT_DIR, 'apple-touch-icon.png');
  const iconDist = path.join(ROOT_DIR, 'dist', 'apple-touch-icon.png');
  assert.ok(fs.existsSync(iconRoot), 'apple-touch-icon.png must exist at repo root');
  assert.ok(fs.existsSync(iconDist), 'dist/apple-touch-icon.png must exist');
  const png = fs.readFileSync(iconDist);
  assert.ok(png.length <= 8192, `apple-touch-icon.png too large: ${png.length} B`);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], 'invalid PNG signature');
  assert.equal(png.readUInt32BE(16), 180, 'apple-touch-icon width must be 180');
  assert.equal(png.readUInt32BE(20), 180, 'apple-touch-icon height must be 180');

  const headers = fs.readFileSync(path.join(ROOT_DIR, 'dist', '_headers'), 'utf8');
  assert.ok(headers.includes('Strict-Transport-Security: max-age=31536000; includeSubDomains'), 'dist/_headers missing HSTS');

  for (const rel of ['dist/index.html', 'dist/categories/text/index.html', 'dist/tools/compress/index.html']) {
    const html = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    assert.ok(html.includes('rel="apple-touch-icon"'), `${rel} missing apple-touch-icon link`);
    const buttons = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)];
    for (const m of buttons) {
      const inner = m[2].replace(/<[^>]+>/g, '').trim();
      if (!inner) {
        assert.match(m[1], /aria-label=/i, `${rel} contains unlabeled button: ${m[0]}`);
      }
    }
  }
  const compressHtml = fs.readFileSync(path.join(ROOT_DIR, 'dist', 'tools', 'compress', 'index.html'), 'utf8');
  assert.ok(compressHtml.includes('<label id="quality-label" for="quality">'), 'compress quality label must use for="quality"');
});
