import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import {
  CATEGORIES,
  ICONS,
  TOOL_ID_RE,
  buildCatalogArtifacts,
  categoryToSlug,
  discoverTools,
  expectedTierForRank,
  isMainModule,
  validateToolMeta
} from './lib/manifest.mjs';
import { adConfiguration, monetizedCspExtensions } from './lib/monetization.mjs';
import { hostedPolicy, monetizedHostedPolicy, loadCspPolicy, validateHeadersContent } from './lib/csp.mjs';
import { CATEGORY_SSR_CAP } from './lib/html-templates.mjs';
import { ISO_DATE_RE } from './lib/lastmod.mjs';
import { SITE_PAGES } from './lib/site-pages.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_JS_BYTES = 40960;
const MAX_TOTAL_BYTES = 102400;
const MAX_STYLES_BYTES = 20480;
const MAX_ICONS_BYTES = 3584;

const REGEX_PRECEDING_KEYWORDS = new Set([
  'return', 'case', 'throw', 'in', 'instanceof', 'of', 'typeof',
  'void', 'delete', 'new', 'yield', 'await', 'else', 'do'
]);
const CONTROL_PAREN_KEYWORDS = new Set(['if', 'while', 'for', 'with']);

/**
 * Strips JavaScript line and block comments while properly lexing strings,
 * template literals (including nested ${...} expressions), and regular
 * expression literals so regexes containing '/', '/*', or quotes cannot
 * corrupt comment state or hide forbidden calls.
 */
export function stripJsComments(source) {
  let out = '';
  let i = 0;
  const len = source.length;
  let state = 'code'; // 'code' | 'line' | 'block' | 'string' | 'template' | 'regex'
  let quote = '';
  let inRegexClass = false;
  let regexCanFollow = true;
  let prevKeyword = '';
  const parenStack = []; // tracks whether matching '(' belonged to if/while/for/with
  const templateBraceDepths = []; // stack of open '{' counts inside ${...}

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];

    if (state === 'code') {
      if (ch === '/' && next === '/') {
        state = 'line';
        i += 2;
        continue;
      }
      if (ch === '/' && next === '*') {
        state = 'block';
        i += 2;
        continue;
      }
      if (ch === '/' && regexCanFollow) {
        state = 'regex';
        inRegexClass = false;
        out += ch;
        i++;
        continue;
      }
      if (ch === "'" || ch === '"') {
        state = 'string';
        quote = ch;
        out += ch;
        regexCanFollow = false;
        prevKeyword = '';
        i++;
        continue;
      }
      if (ch === '`') {
        state = 'template';
        out += ch;
        regexCanFollow = false;
        prevKeyword = '';
        i++;
        continue;
      }
      if (/[A-Za-z_$]/.test(ch)) {
        let j = i + 1;
        while (j < len && /[A-Za-z0-9_$]/.test(source[j])) j++;
        const ident = source.slice(i, j);
        out += ident;
        prevKeyword = ident;
        regexCanFollow = REGEX_PRECEDING_KEYWORDS.has(ident);
        i = j;
        continue;
      }
      if (/[0-9]/.test(ch)) {
        let j = i + 1;
        while (j < len && /[0-9A-Za-z._]/.test(source[j])) j++;
        out += source.slice(i, j);
        prevKeyword = '';
        regexCanFollow = false;
        i = j;
        continue;
      }
      if (/\s/.test(ch)) {
        out += ch;
        i++;
        continue;
      }
      if (ch === '(') {
        parenStack.push(CONTROL_PAREN_KEYWORDS.has(prevKeyword));
        prevKeyword = '';
        regexCanFollow = true;
        out += ch;
        i++;
        continue;
      }
      if (ch === ')') {
        const wasControl = parenStack.length > 0 ? parenStack.pop() : false;
        prevKeyword = '';
        regexCanFollow = wasControl;
        out += ch;
        i++;
        continue;
      }
      if (ch === '{') {
        if (templateBraceDepths.length > 0) {
          templateBraceDepths[templateBraceDepths.length - 1]++;
        }
        prevKeyword = '';
        regexCanFollow = true;
        out += ch;
        i++;
        continue;
      }
      if (ch === '}') {
        if (templateBraceDepths.length > 0) {
          if (templateBraceDepths[templateBraceDepths.length - 1] === 0) {
            templateBraceDepths.pop();
            out += ch;
            state = 'template';
            i++;
            continue;
          }
          templateBraceDepths[templateBraceDepths.length - 1]--;
        }
        prevKeyword = '';
        regexCanFollow = true;
        out += ch;
        i++;
        continue;
      }
      if (ch === ']') {
        prevKeyword = '';
        regexCanFollow = false;
        out += ch;
        i++;
        continue;
      }
      if ((ch === '+' && next === '+') || (ch === '-' && next === '-')) {
        out += ch + next;
        prevKeyword = '';
        regexCanFollow = false;
        i += 2;
        continue;
      }
      out += ch;
      prevKeyword = '';
      regexCanFollow = true;
      i++;
    } else if (state === 'line') {
      if (ch === '\n') {
        state = 'code';
        out += '\n';
      }
      i++;
    } else if (state === 'block') {
      if (ch === '*' && next === '/') {
        state = 'code';
        out += ' ';
        i += 2;
      } else {
        if (ch === '\n') out += '\n';
        i++;
      }
    } else if (state === 'string') {
      out += ch;
      if (ch === '\\' && i + 1 < len) {
        out += source[i + 1];
        i += 2;
      } else if (ch === quote) {
        state = 'code';
        regexCanFollow = false;
        i++;
      } else {
        i++;
      }
    } else if (state === 'template') {
      if (ch === '\\' && i + 1 < len) {
        out += ch + source[i + 1];
        i += 2;
      } else if (ch === '$' && next === '{') {
        out += '${';
        templateBraceDepths.push(0);
        state = 'code';
        regexCanFollow = true;
        prevKeyword = '';
        i += 2;
      } else if (ch === '`') {
        out += ch;
        state = 'code';
        regexCanFollow = false;
        i++;
      } else {
        out += ch;
        i++;
      }
    } else if (state === 'regex') {
      out += ch;
      if (ch === '\\' && i + 1 < len) {
        out += source[i + 1];
        i += 2;
      } else if (ch === '[') {
        inRegexClass = true;
        i++;
      } else if (ch === ']') {
        inRegexClass = false;
        i++;
      } else if (ch === '/' && !inRegexClass) {
        state = 'code';
        regexCanFollow = false;
        prevKeyword = '';
        i++;
        while (i < len && /[a-z]/i.test(source[i])) {
          out += source[i];
          i++;
        }
      } else if (ch === '\n') {
        // Recover defensively if a regex literal was somehow unterminated
        state = 'code';
        regexCanFollow = true;
        i++;
      } else {
        i++;
      }
    }
  }
  return out;
}

const PRIVACY_XSS_RULES = [
  { name: 'fetch()', pattern: /\bfetch\s*\(/ },
  { name: 'XMLHttpRequest', pattern: /\bXMLHttpRequest\b/ },
  { name: 'WebSocket', pattern: /\bWebSocket\b/ },
  { name: 'navigator.sendBeacon', pattern: /navigator\s*\.\s*sendBeacon\b/ },
  { name: 'EventSource', pattern: /\bEventSource\b/ },
  { name: '.innerHTML', pattern: /\.innerHTML\b/ },
  { name: '.outerHTML', pattern: /\.outerHTML\b/ },
  { name: '.insertAdjacentHTML', pattern: /\.insertAdjacentHTML\b/ },
  { name: 'document.write', pattern: /document\s*\.\s*write\b/ },
  { name: 'eval()', pattern: /\beval\s*\(/ },
  { name: 'new Function()', pattern: /\bnew\s+Function\s*\(/ }
];

function walkFiles(dir, predicate, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, predicate, acc);
    } else if (predicate(entry.name, full)) {
      acc.push(full);
    }
  }
  return acc;
}

export function measureHtmlRoute(htmlPath, baseRoot) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const htmlDir = path.dirname(htmlPath);
  const visited = new Set();
  let jsBytes = 0;
  let totalBytes = Buffer.byteLength(html, 'utf8');

  const resolveAsset = ref => {
    if (!ref || /^(?:https?:|data:|blob:|mailto:|#)/i.test(ref)) return null;
    const cleanRef = ref.split(/[?#]/)[0];
    if (!cleanRef) return null;
    return cleanRef.startsWith('/')
      ? path.join(baseRoot, cleanRef.slice(1))
      : path.resolve(htmlDir, cleanRef);
  };

  for (const match of html.matchAll(/<script\b([^>]*)>/gi)) {
    const attrs = match[1];
    const typeMatch = /\btype=["']([^"']+)["']/i.exec(attrs);
    if (typeMatch && typeMatch[1].toLowerCase() === 'application/ld+json') continue;
    const srcMatch = /\bsrc=["']([^"']+)["']/i.exec(attrs);
    if (!srcMatch) continue;
    const assetPath = resolveAsset(srcMatch[1]);
    if (assetPath && fs.existsSync(assetPath) && !visited.has(assetPath)) {
      visited.add(assetPath);
      const size = fs.statSync(assetPath).size;
      jsBytes += size;
      totalBytes += size;
    }
  }

  // Count declared Web Worker scripts per docs/engineering.md ("including fonts, images and any worker code")
  const workerMatch = /\bdata-worker=["']([^"']+)["']/i.exec(html);
  if (workerMatch) {
    const cleanWorker = workerMatch[1].split(/[?#]/)[0].replace(/^\.\//, '').replace(/^\/+/, '');
    const workerPath = path.resolve(baseRoot, cleanWorker);
    if (fs.existsSync(workerPath) && !visited.has(workerPath)) {
      visited.add(workerPath);
      const size = fs.statSync(workerPath).size;
      jsBytes += size;
      totalBytes += size;
    }
  }

  const cssFiles = [];
  for (const match of html.matchAll(/<link\b([^>]*)>/gi)) {
    const attrs = match[1];
    const relMatch = /\brel=["']([^"']+)["']/i.exec(attrs);
    const hrefMatch = /\bhref=["']([^"']+)["']/i.exec(attrs);
    if (!relMatch || !hrefMatch) continue;
    const rel = relMatch[1].toLowerCase();
    if (rel !== 'stylesheet' && rel !== 'icon') continue;
    const assetPath = resolveAsset(hrefMatch[1]);
    if (assetPath && fs.existsSync(assetPath) && !visited.has(assetPath)) {
      visited.add(assetPath);
      const size = fs.statSync(assetPath).size;
      totalBytes += size;
      if (rel === 'stylesheet') cssFiles.push(assetPath);
    }
  }

  for (const match of html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)) {
    const assetPath = resolveAsset(match[1]);
    if (assetPath && fs.existsSync(assetPath) && !visited.has(assetPath)) {
      visited.add(assetPath);
      totalBytes += fs.statSync(assetPath).size;
    }
  }

  for (const cssPath of cssFiles) {
    const cssText = fs.readFileSync(cssPath, 'utf8');
    const cssDir = path.dirname(cssPath);
    for (const urlMatch of cssText.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
      const ref = urlMatch[1].trim();
      if (/^(?:data:|https?:)/i.test(ref)) continue;
      const assetPath = path.resolve(cssDir, ref);
      if (fs.existsSync(assetPath) && !visited.has(assetPath)) {
        visited.add(assetPath);
        totalBytes += fs.statSync(assetPath).size;
      }
    }
  }

  return { jsBytes, totalBytes };
}

function checkHtmlMetaAndDom(htmlPath, expectedMetaCsp, role = 'root') {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const errors = [];
  if (!html.includes(`content="${expectedMetaCsp}"`)) {
    errors.push(`${htmlPath}: missing or mismatched baselineMetaPolicy CSP <meta>`);
  }
  if (!/<meta\s+name=["']referrer["']\s+content=["']no-referrer["']\s*>/i.test(html)) {
    errors.push(`${htmlPath}: missing <meta name="referrer" content="no-referrer">`);
  }

  if (role !== 'root') {
    const sharedIds = ['query', 'theme', 'matches', 'reset-query'];
    const dirIds = ['directory', 'filters', 'groups', 'explore', 'favorites', 'reset', 'feedback', 'category-name', 'grid', 'list'];
    const toolIds = ['editor', 'pin', 'workspace', 'notice', 'back', 'group-name', 'tool-title'];
    const pageIds = ['theme', 'privacy', 'close', 'back', 'page-title'];

    const requiredIds = role === 'tool'
      ? [...sharedIds, ...toolIds]
      : role === 'page'
        ? pageIds
        : [...sharedIds, ...dirIds];

    for (const id of requiredIds) {
      if (!new RegExp(`\\bid=["']${id}["']`).test(html)) {
        errors.push(`${htmlPath}: missing required element #${id}`);
      }
    }
    if (role !== 'tool' && role !== 'page') {
      for (const cls of ['empty', 'total']) {
        if (!new RegExp(`\\bclass=["'][^"']*\\b${cls}\\b`).test(html)) {
          errors.push(`${htmlPath}: missing required class .${cls}`);
        }
      }
    }
    if (!/<dialog\b/i.test(html)) {
      errors.push(`${htmlPath}: missing <dialog>`);
    }
    if (!/<noscript\b/i.test(html)) {
      errors.push(`${htmlPath}: missing <noscript>`);
    }

    // Validate JSON-LD structured data blocks
    const ldBlocks = [...html.matchAll(/<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi)];
    const allowedPageTypes = new Set(SITE_PAGES.map(p => p.schemaType));
    const expectedLdType = role === 'hub' ? 'WebSite' : role === 'category' ? 'CollectionPage' : role === 'tool' ? 'WebApplication' : null;
    if (ldBlocks.length === 0) {
      errors.push(`${htmlPath}: missing application/ld+json block (${expectedLdType || 'WebPage'})`);
    } else {
      let foundType = false;
      for (const block of ldBlocks) {
        try {
          const parsed = JSON.parse(block[1]);
          if (parsed['@context'] !== 'https://schema.org') {
            errors.push(`${htmlPath}: JSON-LD @context must be https://schema.org`);
          }
          if (role === 'page' ? allowedPageTypes.has(parsed['@type']) : parsed['@type'] === expectedLdType) {
            foundType = true;
          }
        } catch (err) {
          errors.push(`${htmlPath}: invalid JSON-LD (${err.message})`);
        }
      }
      if (!foundType) {
        errors.push(`${htmlPath}: JSON-LD missing @type "${expectedLdType || [...allowedPageTypes].join('|')}"`);
      }
    }
  }
  return errors;
}

export function validateCatalog(rootDir = ROOT_DIR, options = {}) {
  const { strictRanks = false, requireDist = false } = options;
  const errors = [];
  const warnings = [];
  const policy = loadCspPolicy(rootDir);
  const expectedMetaCsp = policy.baselineMetaPolicy.serialized;

  // 1. Shared asset size caps
  const stylesPath = path.join(rootDir, 'styles.css');
  const iconsPath = path.join(rootDir, 'icons.js');
  if (fs.existsSync(stylesPath)) {
    const size = fs.statSync(stylesPath).size;
    if (size > MAX_STYLES_BYTES) {
      errors.push(`styles.css (${size} B) exceeds ${MAX_STYLES_BYTES} B cap`);
    }
  }
  if (fs.existsSync(iconsPath)) {
    const size = fs.statSync(iconsPath).size;
    if (size > MAX_ICONS_BYTES) {
      errors.push(`icons.js (${size} B) exceeds ${MAX_ICONS_BYTES} B cap`);
    }
  }

  // 2. Discover tools on disk and validate catalog/manifest.json + freshness
  const discovered = discoverTools(rootDir);
  let expectedArtifacts = null;
  try {
    expectedArtifacts = buildCatalogArtifacts(rootDir);
  } catch (err) {
    errors.push(err.message);
  }

  const manifestPath = path.join(rootDir, 'catalog', 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    errors.push('catalog/manifest.json does not exist (run node scripts/build.mjs)');
  } else {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (manifest.totalTools !== discovered.length || manifest.tools?.length !== discovered.length) {
      errors.push(`catalog/manifest.json out of sync with disk tools (${manifest.totalTools} vs ${discovered.length})`);
    } else if (expectedArtifacts && JSON.stringify(manifest) !== JSON.stringify(expectedArtifacts.manifest)) {
      errors.push('catalog/manifest.json is stale relative to tools/*/*/meta.json (run node scripts/build.mjs)');
    }

    const seenIds = new Set();
    const seenRanks = new Set();
    for (const tool of manifest.tools || []) {
      errors.push(...validateToolMeta(tool, rootDir, `manifest:${tool.id}`));
      if (seenIds.has(tool.id)) errors.push(`duplicate id in manifest: ${tool.id}`);
      seenIds.add(tool.id);
      if (seenRanks.has(tool.rank)) errors.push(`duplicate rank in manifest: ${tool.rank}`);
      seenRanks.add(tool.rank);
      if (tool.tier !== expectedTierForRank(tool.rank)) {
        errors.push(`manifest:${tool.id}: tier mismatch for rank ${tool.rank}`);
      }
    }

    const enforceContiguous = strictRanks || (manifest.tools && manifest.tools.length >= 30);
    if (manifest.tools && enforceContiguous) {
      for (let rank = 1; rank <= manifest.tools.length; rank++) {
        if (!seenRanks.has(rank)) {
          errors.push(`ranks must be contiguous 1..${manifest.tools.length}; missing ${rank}`);
        }
      }
    } else if (manifest.tools) {
      const missing = [];
      for (let r = 1; r <= manifest.tools.length; r++) {
        if (!seenRanks.has(r)) missing.push(r);
      }
      if (missing.length > 0) {
        warnings.push(
          `${manifest.tools.length} tools on disk (partial Wave 1); rank contiguity deferred until 30 tools or --strict-ranks`
        );
      }
    }

    // 3. Validate shards (including sub-sharded tiers) in isolated VM context + freshness + full file size caps
    const expectedExtraShards = [];
    for (const tierDesc of manifest.tiers || []) {
      if (tierDesc.tier === 0) continue;
      if (Array.isArray(tierDesc.parts) && tierDesc.parts.length > 0) {
        for (const p of tierDesc.parts) expectedExtraShards.push(p.path.replace(/^\.\//, ''));
      } else {
        expectedExtraShards.push(tierDesc.path.replace(/^\.\//, ''));
      }
    }

    for (const tierDesc of manifest.tiers || []) {
      const partSpecs = Array.isArray(tierDesc.parts) && tierDesc.parts.length > 0
        ? tierDesc.parts.map(p => ({ ...p, tier: tierDesc.tier }))
        : [{ tier: tierDesc.tier, shardId: String(tierDesc.tier), path: tierDesc.path, maxBytes: tierDesc.maxBytes }];

      for (const spec of partSpecs) {
        const shardFile = path.resolve(rootDir, spec.path);
        if (!fs.existsSync(shardFile)) {
          errors.push(`missing shard file ${spec.path}`);
          continue;
        }
        const code = fs.readFileSync(shardFile, 'utf8');
        const expectedTier = expectedArtifacts?.tierFiles.get(spec.path.replace(/^\.\//, ''));
        if (expectedTier && code !== expectedTier.content) {
          errors.push(`${spec.path} is stale relative to tools/*/*/meta.json (run node scripts/build.mjs)`);
        }
        const totalShardBytes = Buffer.byteLength(code, 'utf8');
        if (totalShardBytes > spec.maxBytes) {
          errors.push(`${spec.path}: file size ${totalShardBytes} B exceeds ${spec.maxBytes} B`);
        }

        let callbackShard = null;
        const sentinelCatalog = { __sentinel: 'catalog' };
        const sentinelAssets = { __sentinel: 'assets' };
        const sandbox = spec.tier === 0
          ? { window: {} }
          : {
            window: {
              MMT_CATALOG: sentinelCatalog,
              MMT_TOOL_ASSETS: sentinelAssets,
              MMT_ON_SHARD: shard => { callbackShard = shard; }
            }
          };
        vm.runInNewContext(code, sandbox, { filename: shardFile });
        const catalogObj = spec.tier === 0
          ? sandbox.window.MMT_CATALOG
          : (sandbox.window.MMT_SHARDS?.[spec.shardId] ?? sandbox.window.MMT_SHARDS?.[spec.tier]);
        if (!catalogObj || !Array.isArray(catalogObj.tuples)) {
          errors.push(`${spec.path}: missing catalog tuples`);
          continue;
        }
        if (spec.tier === 0) {
          if (catalogObj.version !== 1) {
            errors.push(`${spec.path}: MMT_CATALOG.version must be 1`);
          }
          if (catalogObj.totalTools !== manifest.totalTools) {
            errors.push(`${spec.path}: MMT_CATALOG.totalTools (${catalogObj.totalTools}) != manifest.totalTools (${manifest.totalTools})`);
          }
          if (JSON.stringify(catalogObj.shards) !== JSON.stringify(expectedExtraShards)) {
            errors.push(`${spec.path}: MMT_CATALOG.shards mismatch`);
          }
        } else {
          if (sandbox.window.MMT_CATALOG !== sentinelCatalog || sandbox.window.MMT_TOOL_ASSETS !== sentinelAssets) {
            errors.push(`${spec.path}: non-zero tier shard must not clobber window.MMT_CATALOG or window.MMT_TOOL_ASSETS`);
          }
          if (catalogObj.shardId !== spec.shardId) {
            errors.push(`${spec.path}: shardId "${catalogObj.shardId}" does not match "${spec.shardId}"`);
          }
          if (!catalogObj.assets || typeof catalogObj.assets !== 'object') {
            errors.push(`${spec.path}: missing shard.assets map`);
          }
          if (callbackShard !== catalogObj) {
            errors.push(`${spec.path}: did not invoke window.MMT_ON_SHARD(shard)`);
          }
        }
        const payloadBytes = Buffer.byteLength(JSON.stringify(catalogObj.tuples), 'utf8');
        if (payloadBytes > spec.maxBytes) {
          errors.push(`${spec.path}: tuple payload ${payloadBytes} B exceeds ${spec.maxBytes} B`);
        }
        for (const row of catalogObj.tuples) {
          if (!Array.isArray(row) || row.length !== 6) {
            errors.push(`${spec.path}: compact tuple must have 6 elements`);
            break;
          }
          const [id, name, catIdx, iconIdx, desc, tags] = row;
          if (!TOOL_ID_RE.test(id) || typeof name !== 'string' || !Number.isInteger(catIdx) || catIdx < 0 || catIdx >= CATEGORIES.length || !Number.isInteger(iconIdx) || iconIdx < 0 || iconIdx >= ICONS.length || typeof desc !== 'string' || typeof tags !== 'string') {
            errors.push(`${spec.path}: invalid compact tuple for "${id}"`);
          }
          if (spec.tier > 0 && catalogObj.assets && !Array.isArray(catalogObj.assets[id])) {
            errors.push(`${spec.path}: missing assets entry for "${id}"`);
          }
        }
        if (spec.tier === 0 && !sandbox.window.MMT_TOOL_ASSETS) {
          errors.push('shards/tier-0.js: missing window.MMT_TOOL_ASSETS');
        }
      }
    }

    if (manifest.searchIndex) {
      const searchFile = path.resolve(rootDir, manifest.searchIndex.path);
      if (!fs.existsSync(searchFile)) {
        errors.push(`missing search index ${manifest.searchIndex.path}`);
      } else {
        const searchCode = fs.readFileSync(searchFile, 'utf8');
        if (expectedArtifacts && searchCode !== expectedArtifacts.searchIndexJs) {
          errors.push(`${manifest.searchIndex.path} is stale relative to tools/*/*/meta.json (run node scripts/build.mjs)`);
        }
        const totalSearchBytes = Buffer.byteLength(searchCode, 'utf8');
        if (totalSearchBytes > manifest.searchIndex.maxBytes) {
          errors.push(`${manifest.searchIndex.path}: file size ${totalSearchBytes} B exceeds ${manifest.searchIndex.maxBytes} B`);
        }
        const sandbox = { window: {} };
        vm.runInNewContext(searchCode, sandbox, { filename: searchFile });
        const idx = sandbox.window.MMT_SEARCH_INDEX;
        if (!idx || !Array.isArray(idx.tuples)) {
          errors.push(`${manifest.searchIndex.path}: missing MMT_SEARCH_INDEX.tuples`);
        } else {
          const allSearchTuples = [...idx.tuples];
          const expectedNext = (manifest.searchIndex.parts || []).map(p => p.replace(/^\.\//, ''));
          if (JSON.stringify(idx.next || []) !== JSON.stringify(expectedNext)) {
            errors.push(`${manifest.searchIndex.path}: MMT_SEARCH_INDEX.next mismatch`);
          }
          for (const partRelWithDot of manifest.searchIndex.parts || []) {
            const partRel = partRelWithDot.replace(/^\.\//, '');
            const partPath = path.resolve(rootDir, partRelWithDot);
            if (!fs.existsSync(partPath)) {
              errors.push(`missing search index partition ${partRelWithDot}`);
              continue;
            }
            const partCode = fs.readFileSync(partPath, 'utf8');
            const expectedPart = expectedArtifacts?.searchIndexFiles?.get(partRel);
            if (expectedPart && partCode !== expectedPart.content) {
              errors.push(`${partRelWithDot} is stale relative to tools/*/*/meta.json (run node scripts/build.mjs)`);
            }
            const partBytes = Buffer.byteLength(partCode, 'utf8');
            if (partBytes > manifest.searchIndex.maxBytes) {
              errors.push(`${partRelWithDot}: file size ${partBytes} B exceeds ${manifest.searchIndex.maxBytes} B`);
            }
            vm.runInNewContext(partCode, sandbox, { filename: partPath });
            const partObj = sandbox.window.MMT_SEARCH_PARTS?.[partRel];
            if (!partObj || !Array.isArray(partObj.tuples)) {
              errors.push(`${partRelWithDot}: missing MMT_SEARCH_PARTS["${partRel}"].tuples`);
            } else {
              allSearchTuples.push(...partObj.tuples);
            }
          }
          if (allSearchTuples.length !== manifest.totalTools) {
            errors.push(`search index total tuples (${allSearchTuples.length}) != manifest.totalTools (${manifest.totalTools})`);
          }
          for (const row of allSearchTuples) {
            if (!Array.isArray(row) || row.length !== 6 || typeof row[4] !== 'string' || !Number.isInteger(row[5])) {
              errors.push(`${manifest.searchIndex.path}: invalid search tuple for "${row?.[0]}"`);
            }
          }
        }
      }
    }
  }

  // 4. Static privacy / XSS lint (including tools.js)
  const pdfDir = path.join(rootDir, 'pdf');
  const pdfScriptsDir = path.join(rootDir, 'scripts', 'pdf');
  const jsToLint = [
    path.join(rootDir, 'icons.js'),
    path.join(rootDir, 'app.js'),
    path.join(rootDir, 'home.js'),
    path.join(rootDir, 'workspace.js'),
    path.join(rootDir, 'images.js'),
    path.join(rootDir, 'tools.js'),
    ...(fs.existsSync(pdfDir)
      ? fs.readdirSync(pdfDir).filter(name => name.endsWith('.js') && !name.endsWith('.worker.js')).sort().map(name => path.join(pdfDir, name))
      : []),
    ...(fs.existsSync(pdfScriptsDir)
      ? fs.readdirSync(pdfScriptsDir).filter(name => name.endsWith('.mjs')).sort().map(name => path.join(pdfScriptsDir, name))
      : []),
    ...walkFiles(path.join(rootDir, 'tools'), name => name.endsWith('.js') && !name.endsWith('.test.js'))
  ].filter(p => fs.existsSync(p));

  for (const filePath of jsToLint) {
    const stripped = stripJsComments(fs.readFileSync(filePath, 'utf8'));
    for (const rule of PRIVACY_XSS_RULES) {
      if (rule.pattern.test(stripped)) {
        errors.push(`privacy/XSS lint failed in ${path.relative(rootDir, filePath).replace(/\\/g, '/')}: forbidden ${rule.name}`);
      }
    }
  }

  // 5. Root index.html CSP & budget check
  const rootIndex = path.join(rootDir, 'index.html');
  if (fs.existsSync(rootIndex)) {
    errors.push(...checkHtmlMetaAndDom(rootIndex, expectedMetaCsp, 'root'));
    const rootMetrics = measureHtmlRoute(rootIndex, rootDir);
    if (rootMetrics.jsBytes > MAX_JS_BYTES) {
      errors.push(`index.html cold JS ${rootMetrics.jsBytes} B exceeds ${MAX_JS_BYTES} B`);
    }
    if (rootMetrics.totalBytes > MAX_TOTAL_BYTES) {
      errors.push(`index.html cold total ${rootMetrics.totalBytes} B exceeds ${MAX_TOTAL_BYTES} B`);
    }
  }

  // 6. dist/ checks
  const distDir = path.join(rootDir, 'dist');
  const routeStats = [];
  if (!fs.existsSync(distDir)) {
    if (requireDist) {
      errors.push('dist/ directory missing (--require-dist)');
    } else {
      warnings.push('dist/ directory not present; skipping dist/ validation');
    }
  } else {
    const leakedTests = walkFiles(distDir, name => /(?:\.test|\.spec)\.[cm]?js$/i.test(name));
    if (leakedTests.length > 0) {
      errors.push(`dist/ contains prohibited test file(s): ${leakedTests.map(p => path.relative(rootDir, p).replace(/\\/g, '/')).join(', ')}`);
    }

    let sitemapBaseUrl = null;
    const sitemapPath = path.join(distDir, 'sitemap.xml');
    if (!fs.existsSync(sitemapPath)) {
      errors.push('dist/sitemap.xml is missing');
    } else {
      const sitemap = fs.readFileSync(sitemapPath, 'utf8');
      if (!sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>') || !sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) {
        errors.push('dist/sitemap.xml missing XML declaration or Sitemaps 0.9 namespace');
      }
      const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
      if (new Set(locs).size !== locs.length) {
        errors.push('dist/sitemap.xml contains duplicate <loc> entries');
      }
      if (locs.length > 0 && locs[0].endsWith('/')) {
        sitemapBaseUrl = locs[0].slice(0, -1);
      }
      const expectedCategoryUrls = sitemapBaseUrl
        ? CATEGORIES.map(cat => `${sitemapBaseUrl}/categories/${categoryToSlug(cat)}/`)
        : [];
      for (const catUrl of expectedCategoryUrls) {
        if (!locs.includes(catUrl)) {
          errors.push(`dist/sitemap.xml missing category URL ${catUrl}`);
        }
      }
      if (sitemapBaseUrl) {
        for (const page of SITE_PAGES) {
          const pageUrl = `${sitemapBaseUrl}${page.route}`;
          if (!locs.includes(pageUrl)) {
            errors.push(`dist/sitemap.xml missing site page URL ${pageUrl}`);
          }
        }
      }
      for (const m of sitemap.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)) {
        if (!ISO_DATE_RE.test(m[1])) {
          errors.push(`dist/sitemap.xml contains invalid <lastmod> value "${m[1]}"`);
        }
      }
      const toolIdsInSitemap = locs
        .map(loc => /\/tools\/([a-z0-9-]+)\/$/.exec(loc)?.[1])
        .filter(Boolean);
      const expectedOrder = discovered.map(d => d.meta.id);
      if (JSON.stringify(toolIdsInSitemap) !== JSON.stringify(expectedOrder)) {
        errors.push('dist/sitemap.xml tool URLs are not ordered by ascending rank');
      }
      const expectedCount = 1 + CATEGORIES.length + SITE_PAGES.length + discovered.length;
      if (locs.length !== expectedCount) {
        errors.push(`dist/sitemap.xml URL count mismatch (${locs.length} vs ${expectedCount})`);
      }
    }

    let distPolicy = policy;
    let firstParty = policy;
    try {
      firstParty = hostedPolicy(policy, sitemapBaseUrl);
      const { monetization } = adConfiguration(sitemapBaseUrl, options);
      distPolicy = monetization
        ? monetizedHostedPolicy(policy, sitemapBaseUrl, monetizedCspExtensions(monetization.pubId, monetization.cmpScriptUrl))
        : firstParty;
    } catch (error) { errors.push('Invalid site configuration: ' + error.message); }
    const headersPath = path.join(distDir, '_headers');
    if (!fs.existsSync(headersPath)) {
      errors.push('dist/_headers is missing');
    } else {
      errors.push(...validateHeadersContent(fs.readFileSync(headersPath, 'utf8'), distPolicy));
    }
    const robotsPath = path.join(distDir, 'robots.txt');
    if (!fs.existsSync(robotsPath)) {
      errors.push('dist/robots.txt is missing');
    } else {
      const robots = fs.readFileSync(robotsPath, 'utf8');
      if (!/^User-agent:\s*\*\s*$/m.test(robots) || !/^Allow:\s*\/\s*$/m.test(robots)) {
        errors.push('dist/robots.txt must declare User-agent: * and Allow: /');
      }
      const advertised = robots.split(/\r?\n/).filter(line => /^Sitemap:/i.test(line));
      const expectedMaps = ['sitemap.xml', 'sitemap-index.xml'].map(name => `Sitemap: ${sitemapBaseUrl}/${name}`);
      if (advertised.length !== expectedMaps.length || !expectedMaps.every(line => advertised.includes(line))) {
        errors.push(`dist/robots.txt must advertise the complete sitemap and index at ${sitemapBaseUrl}`);
      }
      if (!fs.existsSync(path.join(distDir, 'sitemap-index.xml'))) errors.push('Missing sitemap index');
    }

    if (!fs.existsSync(path.join(distDir, 'index.html'))) {
      errors.push('dist/index.html is missing');
    } else if (discovered.some(r => r.meta.tier > 0)) {
      const hubHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
      if (!/\bid=["']load-more["']/.test(hubHtml)) {
        errors.push('dist/index.html: missing #load-more button when Tier-1+ shards exist');
      }
    }
    for (const cat of CATEGORIES) {
      const slug = categoryToSlug(cat);
      const catHtmlPath = path.join(distDir, 'categories', slug, 'index.html');
      if (!fs.existsSync(catHtmlPath)) {
        errors.push(`dist/categories/${slug}/index.html is missing`);
      } else {
        const catCount = discovered.filter(r => r.meta.category === cat).length;
        if (catCount > CATEGORY_SSR_CAP) {
          const catHtml = fs.readFileSync(catHtmlPath, 'utf8');
          if (!/\bid=["']load-more["']/.test(catHtml)) {
            errors.push(`dist/categories/${slug}/index.html: missing #load-more button for ${catCount} tools`);
          }
        }
      }
    }
    for (const page of SITE_PAGES) {
      if (!fs.existsSync(path.join(distDir, page.slug, 'index.html'))) {
        errors.push(`dist/${page.slug}/index.html is missing`);
      }
    }
    if (!fs.existsSync(path.join(distDir, 'og-card.png'))) {
      errors.push('dist/og-card.png is missing');
    }
    for (const rec of discovered) {
      if (!fs.existsSync(path.join(distDir, 'tools', rec.meta.id, 'index.html'))) {
        errors.push(`dist/tools/${rec.meta.id}/index.html is missing`);
      }
    }

    const sitePageRoutes = new Set(SITE_PAGES.map(p => `${p.slug}/index.html`));
    const distHtmlFiles = walkFiles(distDir, name => name === 'index.html');
    for (const htmlFile of distHtmlFiles) {
      const rel = (path.relative(distDir, htmlFile) || 'index.html').replace(/\\/g, '/');
      const role = rel === 'index.html'
        ? 'hub'
        : rel.startsWith('categories/')
          ? 'category'
          : sitePageRoutes.has(rel)
            ? 'page'
            : 'tool';
      const expected = role === 'hub' || role === 'category' ? distPolicy : firstParty;
      errors.push(...checkHtmlMetaAndDom(htmlFile, expected.baselineMetaPolicy.serialized, role));
      const { jsBytes, totalBytes } = measureHtmlRoute(htmlFile, distDir);
      routeStats.push({ route: rel, jsBytes, totalBytes });
      if (jsBytes > MAX_JS_BYTES) {
        errors.push(`dist/${rel}: cold JS ${jsBytes} B exceeds ${MAX_JS_BYTES} B`);
      }
      if (totalBytes > MAX_TOTAL_BYTES) {
        errors.push(`dist/${rel}: cold total ${totalBytes} B exceeds ${MAX_TOTAL_BYTES} B`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    toolCount: discovered.length,
    routeStats
  };
}

if (isMainModule(import.meta.url)) {
  const args = new Set(process.argv.slice(2));
  const result = validateCatalog(ROOT_DIR, {
    strictRanks: args.has('--strict-ranks'),
    requireDist: args.has('--require-dist'),
    adsensePubId: process.env.MMT_ADSENSE_PUB_ID,
    adsenseSlot: process.env.MMT_ADSENSE_SLOT,
    cmpScriptUrl: process.env.MMT_CMP_SCRIPT_URL
  });
  for (const w of result.warnings) {
    console.warn(`WARN: ${w}`);
  }
  if (!result.ok) {
    for (const e of result.errors) {
      console.error(`ERROR: ${e}`);
    }
    process.exit(1);
  }
  const maxJs = result.routeStats.reduce((m, r) => Math.max(m, r.jsBytes), 0);
  const maxTotal = result.routeStats.reduce((m, r) => Math.max(m, r.totalBytes), 0);
  console.log(
    `Catalog validation passed (${result.toolCount} tools, ${result.routeStats.length} dist routes; max JS ${maxJs} B / ${MAX_JS_BYTES} B, max total ${maxTotal} B / ${MAX_TOTAL_BYTES} B).`
  );
}
