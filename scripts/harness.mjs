import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, discoverTools, isMainModule } from './lib/manifest.mjs';
import { validateCatalog } from './validate-catalog.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO_MAP_TOKEN_CAP = 1500;

export function estimateTokens(text) {
  return Math.ceil(Buffer.byteLength(text, 'utf8') / 4);
}

export function formatRepoMapFromRecords(records) {
  const headerLines = [
    '# MMT Repository Map',
    'Root: index.html | styles.css | icons.js | app.js | workspace.js | images.js | mark.svg | fonts/*',
    'Contracts: docs/contracts/catalog-manifest.schema.json | docs/contracts/csp-policy.json',
    'Docs: AGENTS.md | CONTRIBUTING.md | docs/engineering.md | docs/architecture.md | docs/frontend-integration-contract.md | docs/ai-harness-token-budget.md',
    'Build/QA: scripts/build.mjs | scripts/validate-catalog.mjs | scripts/scaffold-tool.mjs | scripts/harness.mjs | scripts/serve.mjs | scripts/verify-browser.mjs | scripts/lib/{manifest,csp,html-templates,static-server}.mjs',
    'Outputs: catalog/manifest.json | shards/tier-*.js | shards/search-index.js | dist/ (gitignored)',
    `Tools (${records.length}):`
  ];

  const byCategory = new Map();
  for (const cat of CATEGORIES) byCategory.set(cat, []);
  for (const rec of records) {
    const list = byCategory.get(rec.meta.category) || [];
    list.push(rec);
    byCategory.set(rec.meta.category, list);
  }

  // Try full compact listing first; automatically switch to Tier-0 + summary if > REPO_MAP_TOKEN_CAP
  const fullLines = [...headerLines];
  for (const [cat, items] of byCategory.entries()) {
    if (items.length > 0) {
      const formatted = items.map(rec => `${rec.meta.id}#${rec.meta.rank}[${rec.meta.template}:${rec.flags || 'c'}]`);
      fullLines.push(`- ${cat}: ${formatted.join(', ')}`);
    }
  }
  const fullText = fullLines.join('\n');
  const fullTokens = estimateTokens(fullText);
  if (fullTokens <= REPO_MAP_TOKEN_CAP) {
    return { text: fullText, tokens: fullTokens, toolCount: records.length, summarized: false };
  }

  // Tiered summary mode (scales cleanly to 1,000 tools well under 1,500 tokens)
  const tieredLines = [
    ...headerLines.slice(0, -1),
    `Tools (${records.length}; Tier-0 listed in full, Tiers 1-3 summarized — see catalog/manifest.json for full index):`
  ];
  for (const [cat, items] of byCategory.entries()) {
    if (items.length === 0) continue;
    const tier0 = items.filter(r => (r.meta.tier ?? 0) === 0);
    const higher = items.filter(r => (r.meta.tier ?? 0) > 0);
    const parts = [];
    if (tier0.length > 0) {
      parts.push(tier0.map(r => `${r.meta.id}#${r.meta.rank}[${r.meta.template}:${r.flags || 'c'}]`).join(', '));
    }
    if (higher.length > 0) {
      const minR = higher[0].meta.rank;
      const maxR = higher[higher.length - 1].meta.rank;
      parts.push(`+${higher.length} more in Tiers 1-3 (#${minR}..#${maxR})`);
    }
    tieredLines.push(`- ${cat} (${items.length}): ${parts.join('; ')}`);
  }
  const tieredText = tieredLines.join('\n');
  const tieredTokens = estimateTokens(tieredText);
  if (tieredTokens <= REPO_MAP_TOKEN_CAP) {
    return { text: tieredText, tokens: tieredTokens, toolCount: records.length, summarized: true };
  }

  // Extreme fallback: pure category counts & rank spans
  const compactLines = [
    ...headerLines.slice(0, -1),
    `Tools (${records.length}; category summary — inspect catalog/manifest.json):`
  ];
  for (const [cat, items] of byCategory.entries()) {
    if (items.length === 0) continue;
    compactLines.push(`- ${cat}: ${items.length} tools (#${items[0].meta.rank}..#${items[items.length - 1].meta.rank})`);
  }
  const compactText = compactLines.join('\n');
  const compactTokens = estimateTokens(compactText);
  if (compactTokens > REPO_MAP_TOKEN_CAP) {
    throw new Error(`Repo map (${compactTokens} tokens) exceeds ${REPO_MAP_TOKEN_CAP}-token budget.`);
  }
  return { text: compactText, tokens: compactTokens, toolCount: records.length, summarized: true };
}

export function buildRepoMap(rootDir = ROOT_DIR) {
  const records = discoverTools(rootDir);
  return formatRepoMapFromRecords(records);
}

function readOptional(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null;
}

export function buildContextPack(rootDir = ROOT_DIR, { toolId, role = 'worker' }) {
  if (!toolId) {
    throw new Error('Missing --tool <id>');
  }
  if (role !== 'worker' && role !== 'judge') {
    throw new Error(`Invalid --role "${role}". Expected "worker" or "judge".`);
  }

  const records = discoverTools(rootDir);
  const record = records.find(r => r.meta.id === toolId);
  if (!record) {
    throw new Error(`Tool "${toolId}" not found under tools/*/*/meta.json`);
  }

  const repoMap = buildRepoMap(rootDir);
  const agents = readOptional(path.join(rootDir, 'AGENTS.md')) || '';
  const exemplarCore = readOptional(path.join(rootDir, 'tools', 'text', 'words', 'core.js')) || '';
  const exemplarTest = readOptional(path.join(rootDir, 'tools', 'text', 'words', 'core.test.js')) || '';

  const cacheablePrefix = [
    '=== CACHEABLE PREFIX (Shared Rules + Repo Map + Golden Exemplar) ===',
    agents.trim(),
    '--- Contract Summary ---',
    '- Pure core.js uses UMD-lite IIFE assigning root.MMT.cores[id] in browser and module.exports in Node.',
    '- Enforce maxInputBytes via TextEncoder UTF-8 byte count; zero DOM/localStorage/network.',
    '- Render untrusted input via textContent/value only (never innerHTML); cleanup() aborts listeners, revokes blob URLs, zeroes canvases, terminates Workers.',
    repoMap.text,
    '--- Golden Exemplar (tools/text/words/core.js) ---',
    exemplarCore.trim(),
    '--- Golden Exemplar Test (tools/text/words/core.test.js) ---',
    exemplarTest.trim()
  ].join('\n\n');

  const toolDir = path.dirname(record.metaPath);
  const toolFiles = fs.readdirSync(toolDir).sort();
  const dynamicSections = [
    `=== DYNAMIC BRIEF (Role: ${role.toUpperCase()} | Tool: ${toolId}) ===`,
    `Owned directory: tools/${record.catDir}/${toolId}/`,
    role === 'worker'
      ? `Task: Implement or refine ${toolId} (${record.meta.name}) cleanly within tools/${record.catDir}/${toolId}/ and verify with node --test tools/${record.catDir}/${toolId}/core.test.js.`
      : `Task: Review-only audit of tools/${record.catDir}/${toolId}/ against docs/engineering.md (#review-a-tool), privacy (connect-src 'none'), XSS (<b>sample</b>), and bounds (${record.meta.maxInputBytes} B). Emit PASS or FAIL.`
  ];

  for (const fileName of toolFiles) {
    const content = fs.readFileSync(path.join(toolDir, fileName), 'utf8');
    dynamicSections.push(`--- tools/${record.catDir}/${toolId}/${fileName} ---\n${content.trim()}`);
  }

  const dynamicBrief = dynamicSections.join('\n\n');
  const rawPrefixTokens = estimateTokens(cacheablePrefix);
  const rawDynamicTokens = estimateTokens(dynamicBrief);
  const totalRawTokens = rawPrefixTokens + rawDynamicTokens;
  const waveCacheAdjustedTokens = Math.round(totalRawTokens * 0.3375);
  const warmReadTokens = Math.round(rawPrefixTokens * 0.1 + rawDynamicTokens);

  return {
    toolId,
    role,
    cacheablePrefix,
    dynamicBrief,
    metrics: {
      rawPrefixTokens,
      rawDynamicTokens,
      totalRawTokens,
      waveCacheAdjustedTokens,
      warmReadTokens,
      cacheMultiplier: 0.3375
    }
  };
}

export function buildReport(rootDir = ROOT_DIR) {
  const records = discoverTools(rootDir);
  const validation = validateCatalog(rootDir, { strictRanks: false, requireDist: false });
  const repoMap = buildRepoMap(rootDir);

  let coreCount = 0;
  let testCount = 0;
  let panelCount = 0;
  let workerCount = 0;
  const missingArtifacts = [];

  for (const rec of records) {
    const toolDir = path.dirname(rec.metaPath);
    const shared = rec.catDir === 'pdf' ? 'pdf' : rec.suite ? 'suites' : rec.flags.includes('u') ? 'utilities' : '';
    const hasTest = fs.existsSync(shared ? path.join(rootDir, 'tests', shared+'.test.js') : path.join(toolDir, 'core.test.js'));
    if (rec.hasCore) coreCount++;
    else if (!shared) missingArtifacts.push(`${rec.meta.id}: missing core.js`);
    if (hasTest) testCount++;
    else missingArtifacts.push(`${rec.meta.id}: missing test for ${shared || 'core'}`);
    if (rec.hasPanel) panelCount++;
    if ((rec.meta.template === 'custom' || rec.meta.template === 'file') && !rec.hasPanel) {
      missingArtifacts.push(`${rec.meta.id}: ${rec.meta.template} template missing panel.js`);
    }
    if (rec.workerPath) workerCount++;
  }

  const maxJs = validation.routeStats.reduce((m, r) => Math.max(m, r.jsBytes), 0);
  const maxTotal = validation.routeStats.reduce((m, r) => Math.max(m, r.totalBytes), 0);

  const samplePack = records.length > 0
    ? buildContextPack(rootDir, { toolId: records[0].meta.id, role: 'worker' }).metrics
    : null;

  const tier0Count = records.filter(r => r.meta.tier === 0).length;
  const tier1Count = records.filter(r => r.meta.tier === 1).length;
  const tier2Count = records.filter(r => r.meta.tier === 2).length;
  const tier3Count = records.filter(r => r.meta.tier === 3).length;
  return {
    waveProgress: {
      discoveredTools: records.length,
      tier0Count,
      tier1Count,
      tier2Count,
      tier3Count,
      tier0Cap: 50,
      tier1Cap: 200,
      tier2Cap: 350,
      wave1Target: 30,
      coreCount,
      testCount,
      panelCount,
      workerCount,
      missingArtifacts
    },
    validation: {
      ok: validation.ok,
      errors: validation.errors,
      warnings: validation.warnings,
      routeCount: validation.routeStats.length,
      maxJsBytes: maxJs,
      maxTotalBytes: maxTotal,
      jsBudgetBytes: 40960,
      totalBudgetBytes: 102400
    },
    tokenBudget: {
      repoMapTokens: repoMap.tokens,
      repoMapCap: REPO_MAP_TOKEN_CAP,
      repoMapSummarized: repoMap.summarized,
      sampleContextPack: samplePack,
      modeled1000ToolFactory: {
        naiveRawTokens: 316230000,
        cachedFactoryRawTokens: 133725000,
        cachedFactoryEffectiveInput: 41343750,
        hybridRawTokens: 102515000,
        hybridEffectiveInput: 31691250
      }
    }
  };
}

function parseArgs(argv) {
  const cmd = argv[0];
  const opts = {};
  for (let i = 1; i < argv.length; i++) {
    const raw = argv[i];
    const eqIdx = raw.indexOf('=');
    if (raw.startsWith('--') && eqIdx !== -1) {
      opts[raw.slice(2, eqIdx)] = raw.slice(eqIdx + 1);
    } else if (raw.startsWith('--') && i + 1 < argv.length) {
      opts[raw.slice(2)] = argv[++i];
    }
  }
  return { cmd, opts };
}

if (isMainModule(import.meta.url)) {
  const { cmd, opts } = parseArgs(process.argv.slice(2));
  if (!cmd || cmd === '--help' || cmd === '-h') {
    console.log('Usage:\n  node scripts/harness.mjs repomap\n  node scripts/harness.mjs context-pack --tool <id> --role worker|judge\n  node scripts/harness.mjs report');
    process.exit(0);
  }

  if (cmd === 'repomap') {
    const map = buildRepoMap(ROOT_DIR);
    console.log(map.text);
    console.error(`\n[repomap] ${map.toolCount} tools, ~${map.tokens} tokens (cap ${REPO_MAP_TOKEN_CAP}${map.summarized ? ', summarized' : ''})`);
  } else if (cmd === 'context-pack') {
    const pack = buildContextPack(ROOT_DIR, { toolId: opts.tool, role: opts.role || 'worker' });
    console.log(pack.cacheablePrefix);
    console.log('\n' + pack.dynamicBrief);
    console.error(
      `\n[context-pack:${pack.toolId}:${pack.role}] prefix=${pack.metrics.rawPrefixTokens} tok, dynamic=${pack.metrics.rawDynamicTokens} tok, raw=${pack.metrics.totalRawTokens} tok, wave-cached(0.3375x)=${pack.metrics.waveCacheAdjustedTokens} tok, warm-read=${pack.metrics.warmReadTokens} tok`
    );
  } else if (cmd === 'report') {
    const rep = buildReport(ROOT_DIR);
    const wp = rep.waveProgress;
    const tierSummary = [`Tier 0: ${wp.tier0Count}/${wp.tier0Cap}`];
    if (wp.tier1Count > 0) tierSummary.push(`Tier 1: ${wp.tier1Count}/${wp.tier1Cap}`);
    if (wp.tier2Count > 0) tierSummary.push(`Tier 2: ${wp.tier2Count}/${wp.tier2Cap}`);
    if (wp.tier3Count > 0) tierSummary.push(`Tier 3: ${wp.tier3Count}`);
    const goalLabel = wp.discoveredTools <= wp.tier0Cap
      ? `${wp.discoveredTools}/${wp.tier0Cap} Tier 0`
      : `${wp.discoveredTools} (${tierSummary.join(', ')})`;
    console.log('# MMT Harness & Catalog Status Report');
    console.log(`- Tools on disk: ${goalLabel} (cores: ${rep.waveProgress.coreCount}, tools with shared or standalone tests: ${rep.waveProgress.testCount}, custom/image panels: ${rep.waveProgress.panelCount}, workers: ${rep.waveProgress.workerCount})`);
    console.log(`- Repo Map tokens: ~${rep.tokenBudget.repoMapTokens} / ${rep.tokenBudget.repoMapCap}`);
    if (rep.tokenBudget.sampleContextPack) {
      const m = rep.tokenBudget.sampleContextPack;
      console.log(`- Sample context-pack: raw=${m.totalRawTokens} tokens vs 0.3375x cache-adjusted=${m.waveCacheAdjustedTokens} tokens (warm read=${m.warmReadTokens} tokens)`);
    }
    console.log(`- Validation: ${rep.validation.ok ? 'PASS' : 'FAIL'} (${rep.validation.routeCount} dist routes; max JS ${rep.validation.maxJsBytes} / ${rep.validation.jsBudgetBytes} B; max total ${rep.validation.maxTotalBytes} / ${rep.validation.totalBudgetBytes} B)`);
    console.log('- 1,000-Tool Budget Model (docs/ai-harness-token-budget.md): Naive 316.23M raw | Cached Factory 133.73M raw (41.34M eff. input) | Hybrid 102.52M raw (31.69M eff. input)');
    if (rep.waveProgress.missingArtifacts.length > 0) {
      console.log('- Missing artifacts:\n  - ' + rep.waveProgress.missingArtifacts.join('\n  - '));
    }
    if (!rep.validation.ok) {
      console.error('- Validation errors:\n  - ' + rep.validation.errors.join('\n  - '));
      process.exit(1);
    }
  } else {
    console.error(`Unknown subcommand "${cmd}"`);
    process.exit(1);
  }
}
