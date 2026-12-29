import fs from 'node:fs';
import path from 'node:path';
import { isMainModule } from './lib/manifest.mjs';

export const DEFAULT_INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
export const MAX_URLS_PER_BATCH = 10000;

const INDEXNOW_KEY_RE = /^[A-Za-z0-9-]{8,128}$/;

export function normalizeIndexNowKey(raw) {
  if (typeof raw !== 'string') {
    throw new Error('Invalid IndexNow key: expected a non-empty string');
  }
  if (/[\x00-\x1f\x7f\s]/.test(raw)) {
    throw new Error('Invalid IndexNow key: whitespace or control characters are not allowed');
  }
  if (!INDEXNOW_KEY_RE.test(raw)) {
    throw new Error(
      `Invalid IndexNow key "${raw}": must be 8 to 128 ASCII letters, digits, or hyphens`
    );
  }
  return raw;
}

function validateHttpsPublicUrl(raw, label, { allowLocalhost = false } = {}) {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new Error(`Invalid ${label}: URL must be a non-empty string`);
  }
  if (/[\x00-\x1f\x7f\s]/.test(raw)) {
    throw new Error(`Invalid ${label} "${raw}": whitespace or control characters are not allowed`);
  }
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`Invalid ${label} "${raw}": must be an absolute https:// URL`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`Invalid ${label} "${raw}": protocol must be https:`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`Invalid ${label} "${raw}": embedded credentials are not allowed`);
  }
  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || hostname.includes('*')) {
    throw new Error(`Invalid ${label} "${raw}": invalid hostname`);
  }
  if (hostname === 'invalid' || hostname.endsWith('.invalid')) {
    throw new Error(`Refusing IndexNow submission for reserved preview host "${parsed.host}"`);
  }
  if (!allowLocalhost && (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname === '127.0.0.1' || hostname === '::1')) {
    throw new Error(`Refusing IndexNow submission for local host "${parsed.host}"`);
  }
  return parsed;
}

export function chunkUrls(urls, maxPerBatch = MAX_URLS_PER_BATCH) {
  if (!Array.isArray(urls)) {
    throw new Error('chunkUrls: urls must be an array');
  }
  if (!Number.isInteger(maxPerBatch) || maxPerBatch < 1 || maxPerBatch > MAX_URLS_PER_BATCH) {
    throw new Error(`chunkUrls: maxPerBatch must be an integer between 1 and ${MAX_URLS_PER_BATCH}`);
  }
  const chunks = [];
  for (let i = 0; i < urls.length; i += maxPerBatch) {
    chunks.push(urls.slice(i, i + maxPerBatch));
  }
  return chunks;
}

export function buildIndexNowPayload({ host = null, key, keyLocation = null, urlList } = {}) {
  const validKey = normalizeIndexNowKey(key);
  if (!Array.isArray(urlList) || urlList.length === 0) {
    throw new Error('IndexNow urlList must be a non-empty array of HTTPS URLs');
  }
  if (urlList.length > MAX_URLS_PER_BATCH) {
    throw new Error(`IndexNow batch cannot exceed ${MAX_URLS_PER_BATCH} URLs (got ${urlList.length})`);
  }

  let resolvedHost = null;
  if (host != null && host !== '') {
    if (typeof host !== 'string' || /[\x00-\x1f\x7f\s/\\]/.test(host)) {
      throw new Error(`Invalid IndexNow host "${host}"`);
    }
    const parsedHost = validateHttpsPublicUrl(`https://${host}/`, 'host');
    resolvedHost = parsedHost.host;
  }

  const seen = new Set();
  const normalizedUrls = [];
  for (const rawUrl of urlList) {
    const parsed = validateHttpsPublicUrl(rawUrl, 'urlList entry');
    if (!resolvedHost) {
      resolvedHost = parsed.host;
    } else if (parsed.host.toLowerCase() !== resolvedHost.toLowerCase()) {
      throw new Error(`URL "${parsed.href}" host "${parsed.host}" does not match expected host "${resolvedHost}"`);
    }
    if (!seen.has(parsed.href)) {
      seen.add(parsed.href);
      normalizedUrls.push(parsed.href);
    }
  }

  let resolvedKeyLocation;
  if (keyLocation) {
    const parsedKeyLoc = validateHttpsPublicUrl(keyLocation, 'keyLocation');
    if (parsedKeyLoc.host.toLowerCase() !== resolvedHost.toLowerCase()) {
      throw new Error(
        `IndexNow keyLocation host "${parsedKeyLoc.host}" must match host "${resolvedHost}"`
      );
    }
    resolvedKeyLocation = parsedKeyLoc.href;
  } else {
    resolvedKeyLocation = `https://${resolvedHost}/${validKey}.txt`;
  }

  return {
    host: resolvedHost,
    key: validKey,
    keyLocation: resolvedKeyLocation,
    urlList: normalizedUrls
  };
}

export function readSitemapUrls(sitemapPath) {
  const resolved = path.resolve(sitemapPath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Sitemap file not found: ${sitemapPath}`);
  }
  const text = fs.readFileSync(resolved, 'utf8');
  if (resolved.toLowerCase().endsWith('.xml') || text.trimStart().startsWith('<?xml')) {
    return [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim()).filter(Boolean);
  }
  return text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
}

export async function submitIndexNow({
  host = null,
  key,
  keyLocation = null,
  urlList,
  endpoint = DEFAULT_INDEXNOW_ENDPOINT,
  dryRun = false,
  maxPerBatch = MAX_URLS_PER_BATCH,
  fetchImpl = globalThis.fetch
} = {}) {
  const validEndpoint = validateHttpsPublicUrl(endpoint, 'endpoint').href;
  const validKey = normalizeIndexNowKey(key);
  if (!Array.isArray(urlList) || urlList.length === 0) {
    throw new Error('No URLs provided for IndexNow submission');
  }

  // Deduplicate and validate every URL up front before batching or issuing any request.
  const seen = new Set();
  const dedupedUrls = [];
  let resolvedHost = host ? validateHttpsPublicUrl(`https://${host}/`, 'host').host : null;
  for (const rawUrl of urlList) {
    const parsed = validateHttpsPublicUrl(rawUrl, 'urlList entry');
    if (!resolvedHost) {
      resolvedHost = parsed.host;
    } else if (parsed.host.toLowerCase() !== resolvedHost.toLowerCase()) {
      throw new Error(`URL "${parsed.href}" host "${parsed.host}" does not match expected host "${resolvedHost}"`);
    }
    if (!seen.has(parsed.href)) {
      seen.add(parsed.href);
      dedupedUrls.push(parsed.href);
    }
  }

  const batches = chunkUrls(dedupedUrls, maxPerBatch).map(batch =>
    buildIndexNowPayload({
      host: resolvedHost,
      key: validKey,
      keyLocation,
      urlList: batch
    })
  );

  const resolvedKeyLocation = batches[0].keyLocation;

  if (dryRun) {
    return {
      dryRun: true,
      endpoint: validEndpoint,
      host: resolvedHost,
      keyLocation: resolvedKeyLocation,
      totalUrls: dedupedUrls.length,
      batchCount: batches.length,
      batches
    };
  }

  if (typeof fetchImpl !== 'function') {
    throw new Error('fetch implementation is unavailable in this Node runtime');
  }

  const results = [];
  for (let i = 0; i < batches.length; i++) {
    const payload = batches[i];
    const response = await fetchImpl(validEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload)
    });
    const status = response.status;
    if (status !== 200 && status !== 202) {
      let bodySnippet = '';
      try {
        bodySnippet = (await response.text()).slice(0, 240);
      } catch {}
      throw new Error(
        `IndexNow batch ${i + 1}/${batches.length} rejected with HTTP ${status}${bodySnippet ? `: ${bodySnippet}` : ''}`
      );
    }
    results.push({ batch: i + 1, status, urlCount: payload.urlList.length });
  }

  return {
    dryRun: false,
    endpoint: validEndpoint,
    host: resolvedHost,
    keyLocation: resolvedKeyLocation,
    totalUrls: dedupedUrls.length,
    batchCount: batches.length,
    results
  };
}

export function parseIndexNowArgs(argv) {
  let key = process.env.MMT_INDEXNOW_KEY || '';
  let sitemap = null;
  let keyLocation = null;
  let endpoint = DEFAULT_INDEXNOW_ENDPOINT;
  let dryRun = false;
  const urls = [];

  for (let i = 0; i < argv.length; i++) {
    const raw = argv[i];
    if (raw === '--help' || raw === '-h') {
      return { help: true };
    }
    if (raw === '--dry-run') {
      dryRun = true;
      continue;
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

    if (flag === '--key') {
      key = value;
    } else if (flag === '--sitemap') {
      sitemap = value;
    } else if (flag === '--url') {
      urls.push(value);
    } else if (flag === '--key-location') {
      keyLocation = value;
    } else if (flag === '--endpoint') {
      endpoint = value;
    } else {
      throw new Error(`Unknown option: "${flag}"`);
    }
  }

  if (!sitemap && urls.length === 0) {
    sitemap = 'dist/sitemap.txt';
  }

  return { help: false, key, sitemap, urls, keyLocation, endpoint, dryRun };
}

if (isMainModule(import.meta.url)) {
  try {
    const args = parseIndexNowArgs(process.argv.slice(2));
    if (args.help) {
      console.log(
        'Usage: node scripts/notify-indexnow.mjs --key <key> [--sitemap dist/sitemap.txt] [--url <single-url>] [--key-location <url>] [--endpoint https://api.indexnow.org/indexnow] [--dry-run]'
      );
      process.exit(0);
    }

    const urlList = [...args.urls];
    if (args.sitemap) {
      urlList.push(...readSitemapUrls(args.sitemap));
    }

    const summary = await submitIndexNow({
      key: args.key,
      keyLocation: args.keyLocation,
      urlList,
      endpoint: args.endpoint,
      dryRun: args.dryRun
    });

    const output = summary.dryRun
      ? {
          dryRun: true,
          endpoint: summary.endpoint,
          host: summary.host,
          keyLocation: summary.keyLocation,
          totalUrls: summary.totalUrls,
          batchCount: summary.batchCount,
          sampleUrls: summary.batches[0]?.urlList.slice(0, 5) || []
        }
      : summary;

    console.log(JSON.stringify(output, null, 2));
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}
