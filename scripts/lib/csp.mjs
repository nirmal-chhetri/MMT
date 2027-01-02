import fs from 'node:fs';
import path from 'node:path';

export const MAX_HEADER_RULES = 100;
export const MAX_HEADER_LINE_LENGTH = 2000;

export function loadCspPolicy(rootDir) {
  const policyPath = path.join(rootDir, 'docs', 'contracts', 'csp-policy.json');
  return JSON.parse(fs.readFileSync(policyPath, 'utf8'));
}

// A hosted audit fetches robots.txt in the page's CSP context. Pin the
// scheme, host, port and path. Local checkouts and previews stay locked.
export function hostedPolicy(policy, baseUrl) {
  const site = new URL(baseUrl);
  if (site.hostname.endsWith('.invalid')) return policy;
  if (!['https:', 'http:'].includes(site.protocol) || !/^[a-z0-9.-]+$/i.test(site.hostname)
      || site.username || site.password || site.search || site.hash) {
    throw new Error('Invalid public site URL for hosted CSP');
  }
  const copy = structuredClone(policy);
  const source = site.origin + policy.invariants.hostedConnectPath;
  for (const rule of [copy.baselineMetaPolicy, copy.httpHeaders.defaultDocument['Content-Security-Policy']]) {
    rule.directives['connect-src'] = [source];
    rule.serialized = rule.serialized.replace("connect-src 'none'", 'connect-src ' + source);
  }
  return copy;
}

const CSP_EXTENSION_DIRECTIVES = {
  scriptSrc: 'script-src',
  frameSrc: 'frame-src',
  imgSrc: 'img-src',
  connectSrc: 'connect-src',
  styleSrc: 'style-src'
};

function serializeCspDirectives(directives) {
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ');
}

function isSafeCspOriginToken(token, forbidden) {
  if (typeof token !== 'string' || !token) return false;
  if (forbidden.includes(token)) return false;
  if (token === "'self'") return true;
  if (/[\s;,'"<>*\\]/.test(token)) return false;
  let parsed;
  try {
    parsed = new URL(token);
  } catch {
    return false;
  }
  return parsed.protocol === 'https:' && !parsed.username && !parsed.password && !parsed.search && !parsed.hash;
}

// Opt-in monetization CSP extension: extends hostedPolicy ONLY when extensions
// are explicitly supplied for a non-.invalid deployment. Default & file:// stay locked.
export function monetizedHostedPolicy(policy, baseUrl, extensions) {
  const base = hostedPolicy(policy, baseUrl);
  if (!extensions) return base;
  const site = new URL(baseUrl);
  if (site.hostname.endsWith('.invalid')) return base;

  const forbidden = base.invariants?.forbiddenTokens || [];
  const copy = structuredClone(base);
  const rules = [
    copy.baselineMetaPolicy,
    copy.httpHeaders.defaultDocument['Content-Security-Policy']
  ];

  for (const [extKey, directive] of Object.entries(CSP_EXTENSION_DIRECTIVES)) {
    const tokens = extensions[extKey];
    if (!Array.isArray(tokens) || tokens.length === 0) continue;
    for (const token of tokens) {
      if (!isSafeCspOriginToken(token, forbidden)) {
        throw new Error(`Invalid monetized CSP source "${token}" for ${directive}`);
      }
    }
    for (const rule of rules) {
      const current = Array.isArray(rule.directives[directive])
        ? rule.directives[directive].filter(v => v !== "'none'")
        : [];
      for (const token of tokens) {
        if (!current.includes(token)) current.push(token);
      }
      rule.directives[directive] = current;
    }
  }

  for (const rule of rules) {
    rule.serialized = serializeCspDirectives(rule.directives);
  }
  return copy;
}

export function generateHeadersContent(policy) {
  const doc = policy.httpHeaders.defaultDocument;
  const lines = [
    '/*',
    `  Content-Security-Policy: ${doc['Content-Security-Policy'].serialized}`,
    `  Referrer-Policy: ${doc['Referrer-Policy']}`,
    `  X-Content-Type-Options: ${doc['X-Content-Type-Options']}`,
    `  Strict-Transport-Security: ${doc['Strict-Transport-Security']}`,
    `  Permissions-Policy: ${doc['Permissions-Policy']}`,
    '',
    '/fonts/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    ''
  ];

  // Mutually disjoint rules with at most one '*' splat each (Cloudflare Pages limit).
  // Disjointness prevents Cloudflare Pages additive header concatenation on Cache-Control.
  const shortCachedPaths = [
    '/styles.css',
    '/home.css',
    '/home.js',
    '/icons.js',
    '/app.js',
    '/tool.js',
    '/workspace.js',
    '/images.js',
    '/mark.svg',
    '/apple-touch-icon.png',
    '/og-card.png',
    '/shards/*',
    '/pdf/*',
    '/tools/*.js',
    '/tools/*.css'
  ];

  for (const route of shortCachedPaths) {
    lines.push(route, '  Cache-Control: public, max-age=3600', '');
  }

  return lines.join('\n');
}

export function countPatternSplats(pattern) {
  let count = 0;
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '*') count++;
  }
  return count;
}

export function compileHeaderPattern(pattern) {
  if (typeof pattern !== 'string' || !pattern.startsWith('/')) {
    throw new Error(`Invalid _headers path pattern "${pattern}": must start with "/"`);
  }
  if (countPatternSplats(pattern) > 1) {
    throw new Error(
      `Invalid _headers path pattern "${pattern}": Cloudflare Pages permits at most one "*" splat per rule`
    );
  }

  const placeholderNames = [];
  let regexSource = '^';
  let i = 0;
  while (i < pattern.length) {
    const ch = pattern[i];
    if (ch === '*') {
      regexSource += '(.*)';
      placeholderNames.push('splat');
      i++;
    } else if (ch === ':' && i + 1 < pattern.length && /[A-Za-z]/.test(pattern[i + 1])) {
      let j = i + 2;
      while (j < pattern.length && /[A-Za-z0-9_]/.test(pattern[j])) j++;
      const name = pattern.slice(i + 1, j);
      if (placeholderNames.includes(name)) {
        throw new Error(`Invalid _headers path pattern "${pattern}": duplicate placeholder ":${name}"`);
      }
      placeholderNames.push(name);
      // Cloudflare Pages placeholders match up to the next '/' or '.' delimiter
      regexSource += '([^/.]+)';
      i = j;
    } else {
      regexSource += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');
      i++;
    }
  }
  regexSource += '$';
  const regex = new RegExp(regexSource);
  return { pattern, regex, placeholderNames };
}

export function parseHeadersFile(headersText) {
  const sections = [];
  let current = null;
  const rawLines = headersText.split(/\r?\n/);

  for (let idx = 0; idx < rawLines.length; idx++) {
    const rawLine = rawLines[idx];
    const lineNo = idx + 1;
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (!/^\s/.test(rawLine)) {
      current = { path: trimmed, lineNo, headers: new Map(), entries: [] };
      sections.push(current);
    } else if (current) {
      if (trimmed.startsWith('!')) {
        const detachName = trimmed.slice(1).trim();
        if (!detachName || detachName.includes(':')) {
          throw new Error(`Malformed detach header at line ${lineNo}: "${rawLine}"`);
        }
        current.entries.push({ op: 'detach', name: detachName, lineNo });
        current.headers.delete(detachName);
      } else {
        const colonIdx = rawLine.indexOf(':');
        if (colonIdx === -1) {
          throw new Error(`Malformed header line ${lineNo}: "${rawLine}"`);
        }
        const key = rawLine.slice(0, colonIdx).trim();
        const value = rawLine.slice(colonIdx + 1).trim();
        if (!key) {
          throw new Error(`Empty header name at line ${lineNo}: "${rawLine}"`);
        }
        current.entries.push({ op: 'set', name: key, value, lineNo });
        current.headers.set(key, value);
      }
    } else {
      throw new Error(`Orphaned header directive before any URL pattern at line ${lineNo}: "${rawLine}"`);
    }
  }
  return sections;
}

export function applyHeaderRules(sections, pathname) {
  const compiled = sections.map(sec => ({
    sec,
    matcher: sec._compiled || compileHeaderPattern(sec.path)
  }));

  // Track canonical header casing by lower-case key to match HTTP & Cloudflare Pages semantics
  const out = new Map();

  for (const { sec, matcher } of compiled) {
    const match = matcher.regex.exec(pathname);
    if (!match) continue;

    const captures = new Map();
    for (let i = 0; i < matcher.placeholderNames.length; i++) {
      captures.set(matcher.placeholderNames[i], match[i + 1] ?? '');
    }

    const entries = Array.isArray(sec.entries) && sec.entries.length > 0
      ? sec.entries
      : [...sec.headers.entries()].map(([name, value]) => ({ op: 'set', name, value }));

    for (const entry of entries) {
      const lower = entry.name.toLowerCase();
      if (entry.op === 'detach') {
        out.delete(lower);
        continue;
      }
      let value = entry.value;
      if (captures.size > 0 && value.includes(':')) {
        value = value.replace(/:([A-Za-z][A-Za-z0-9_]*)/g, (full, name) =>
          captures.has(name) ? captures.get(name) : full
        );
      }
      const existing = out.get(lower);
      if (existing) {
        existing.value = `${existing.value}, ${value}`;
      } else {
        out.set(lower, { name: entry.name, value });
      }
    }
  }

  const headers = {};
  for (const { name, value } of out.values()) {
    headers[name] = value;
  }
  return headers;
}

export function validateHeadersContent(headersText, policy) {
  const errors = [];
  const rawLines = headersText.split(/\r?\n/);
  for (let i = 0; i < rawLines.length; i++) {
    if (rawLines[i].length > MAX_HEADER_LINE_LENGTH) {
      errors.push(`dist/_headers (line ${i + 1}): exceeds Cloudflare Pages ${MAX_HEADER_LINE_LENGTH}-character line limit`);
    }
  }

  let sections;
  try {
    sections = parseHeadersFile(headersText);
  } catch (err) {
    return [err.message];
  }

  if (sections.length > MAX_HEADER_RULES) {
    errors.push(`dist/_headers: ${sections.length} rules exceed Cloudflare Pages limit of ${MAX_HEADER_RULES}`);
  }

  for (const sec of sections) {
    try {
      sec._compiled = compileHeaderPattern(sec.path);
    } catch (err) {
      errors.push(`dist/_headers (line ${sec.lineNo}): ${err.message}`);
    }
  }

  const rootSection = sections.find(s => s.path === '/*');
  if (!rootSection) {
    errors.push('dist/_headers: missing /* default rule');
    return errors;
  }

  const expected = policy.httpHeaders.defaultDocument;
  const expectedCsp = expected['Content-Security-Policy'].serialized;
  if (rootSection.headers.get('Content-Security-Policy') !== expectedCsp) {
    errors.push('dist/_headers: Content-Security-Policy does not match docs/contracts/csp-policy.json');
  }
  for (const headerName of ['Referrer-Policy', 'X-Content-Type-Options', 'Strict-Transport-Security', 'Permissions-Policy']) {
    if (rootSection.headers.get(headerName) !== expected[headerName]) {
      errors.push(`dist/_headers: ${headerName} does not match docs/contracts/csp-policy.json`);
    }
  }

  const forbidden = policy.invariants.forbiddenTokens || [];
  for (const sec of sections) {
    const csp = sec.headers.get('Content-Security-Policy');
    if (csp) {
      for (const token of forbidden) {
        if (csp.split(/[\s;]+/).includes(token)) {
          errors.push(`dist/_headers (${sec.path}): forbidden CSP token "${token}"`);
        }
      }
      const expectedConnect = expected['Content-Security-Policy'].directives['connect-src'].join(' ');
      if (!csp.split(';').map(v => v.trim()).includes('connect-src ' + expectedConnect)) {
        errors.push(`dist/_headers (${sec.path}): invalid connect-src`);
      }
      if (!csp.includes("frame-ancestors 'none'")) {
        errors.push(`dist/_headers (${sec.path}): missing frame-ancestors 'none'`);
      }
    }

    const cc = sec.headers.get('Cache-Control');
    if (cc && cc.includes('immutable') && sec.path !== '/fonts/*') {
      errors.push(`dist/_headers (${sec.path}): immutable Cache-Control is permitted only on /fonts/*`);
    }
  }

  const fontsSection = sections.find(s => s.path === '/fonts/*');
  if (!fontsSection || fontsSection.headers.get('Cache-Control') !== 'public, max-age=31536000, immutable') {
    errors.push('dist/_headers: /fonts/* must set Cache-Control: public, max-age=31536000, immutable');
  }

  const requiredShortStatic = [
    '/styles.css',
    '/home.css',
    '/home.js',
    '/icons.js',
    '/app.js',
    '/tool.js',
    '/workspace.js',
    '/images.js',
    '/mark.svg',
    '/apple-touch-icon.png',
    '/og-card.png',
    '/shards/*',
    '/pdf/*',
    '/tools/*.js',
    '/tools/*.css'
  ];
  for (const requiredStatic of requiredShortStatic) {
    const sec = sections.find(s => s.path === requiredStatic);
    if (!sec || sec.headers.get('Cache-Control') !== 'public, max-age=3600') {
      errors.push(`dist/_headers: ${requiredStatic} must set Cache-Control: public, max-age=3600`);
    }
  }

  // Verify effective Cloudflare Pages rule evaluation on representative paths
  if (sections.every(s => s._compiled)) {
    const probeChecks = [
      { path: '/', expectCache: undefined },
      { path: '/about/', expectCache: undefined },
      { path: '/benchmarks/', expectCache: undefined },
      { path: '/categories/developer/', expectCache: undefined },
      { path: '/tools/json/', expectCache: undefined },
      { path: '/styles.css', expectCache: 'public, max-age=3600' },
      { path: '/home.css', expectCache: 'public, max-age=3600' },
      { path: '/home.js', expectCache: 'public, max-age=3600' },
      { path: '/app.js', expectCache: 'public, max-age=3600' },
      { path: '/mark.svg', expectCache: 'public, max-age=3600' },
      { path: '/apple-touch-icon.png', expectCache: 'public, max-age=3600' },
      { path: '/og-card.png', expectCache: 'public, max-age=3600' },
      { path: '/shards/tier-0.js', expectCache: 'public, max-age=3600' },
      { path: '/pdf/panel.js', expectCache: 'public, max-age=3600' },
      { path: '/pdf/edit.worker.js', expectCache: 'public, max-age=3600' },
      { path: '/tools/developer/regex/core.js', expectCache: 'public, max-age=3600' },
      { path: '/tools/developer/regex/regex.worker.js', expectCache: 'public, max-age=3600' },
      { path: '/tools/developer/regex/panel.css', expectCache: 'public, max-age=3600' },
      { path: '/fonts/geist-latin-wght-normal.woff2', expectCache: 'public, max-age=31536000, immutable' }
    ];
    for (const probe of probeChecks) {
      const applied = applyHeaderRules(sections, probe.path);
      if (applied['Content-Security-Policy'] !== expectedCsp) {
        errors.push(`dist/_headers: effective CSP mismatch on ${probe.path}`);
      }
      if (applied['Cache-Control'] !== probe.expectCache) {
        errors.push(
          `dist/_headers: effective Cache-Control on ${probe.path} is "${applied['Cache-Control'] ?? 'none'}", expected "${probe.expectCache ?? 'none'}"`
        );
      }
    }
  }

  return errors;
}
