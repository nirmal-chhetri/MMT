import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { applyHeaderRules, compileHeaderPattern, parseHeadersFile } from './csp.mjs';

export const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm'
};

const HIDDEN_CONTROL_FILES = new Set(['_headers', '_redirects', '_routes.json']);

export function resolveSafeStaticPath(rootRealDir, rawPathname) {
  let pathname;
  try {
    pathname = decodeURIComponent(rawPathname);
  } catch {
    return { status: 400, error: 'Malformed URL encoding' };
  }

  if (pathname.includes('\0') || pathname.includes('\\') || pathname.includes('//')) {
    return { status: 400, error: 'Invalid path characters' };
  }

  const segments = pathname.split('/');
  for (const seg of segments) {
    if (seg === '..' || seg === '.') {
      return { status: 403, error: 'Forbidden' };
    }
    if (seg.startsWith('.') && seg.length > 1) {
      return { status: 404, error: 'Not found' };
    }
  }

  const cleanRel = pathname.replace(/^\/+/, '');
  const canonicalPath = cleanRel ? `/${cleanRel}` : '/';
  const firstSegment = cleanRel.split('/')[0];
  if (HIDDEN_CONTROL_FILES.has(firstSegment)) {
    return { status: 404, error: 'Not found' };
  }

  const candidate = path.resolve(rootRealDir, cleanRel);
  const relFromRoot = path.relative(rootRealDir, candidate);
  if (relFromRoot.startsWith('..') || path.isAbsolute(relFromRoot)) {
    return { status: 403, error: 'Forbidden' };
  }

  if (!fs.existsSync(candidate)) {
    return { status: 404, error: 'Not found' };
  }

  let realCandidate;
  try {
    realCandidate = fs.realpathSync(candidate);
  } catch {
    return { status: 404, error: 'Not found' };
  }
  const realRel = path.relative(rootRealDir, realCandidate);
  if (realRel.startsWith('..') || path.isAbsolute(realRel)) {
    return { status: 403, error: 'Forbidden' };
  }

  const stat = fs.statSync(realCandidate);
  if (stat.isDirectory()) {
    const indexPath = path.join(realCandidate, 'index.html');
    if (!fs.existsSync(indexPath) || !fs.statSync(indexPath).isFile()) {
      return { status: 404, error: 'Not found' };
    }
    if (!canonicalPath.endsWith('/')) {
      return { status: 308, redirectTo: `${canonicalPath}/`, pathname: canonicalPath };
    }
    return { status: 200, filePath: indexPath, stat: fs.statSync(indexPath), pathname: canonicalPath };
  }

  if (!stat.isFile()) {
    return { status: 404, error: 'Not found' };
  }

  return { status: 200, filePath: realCandidate, stat, pathname: canonicalPath };
}

export function createDistServer({ distDir, headersFile = null, logger = null } = {}) {
  if (!distDir || !fs.existsSync(distDir)) {
    throw new Error(`Static root "${distDir}" does not exist. Run "node scripts/build.mjs" first.`);
  }
  const rootRealDir = fs.realpathSync(path.resolve(distDir));
  const resolvedHeadersPath = headersFile
    ? path.resolve(headersFile)
    : path.join(rootRealDir, '_headers');

  if (!fs.existsSync(resolvedHeadersPath)) {
    throw new Error(`Headers file "${resolvedHeadersPath}" is missing. Run "node scripts/build.mjs" first.`);
  }

  const sections = parseHeadersFile(fs.readFileSync(resolvedHeadersPath, 'utf8'));
  for (const sec of sections) {
    sec._compiled = compileHeaderPattern(sec.path);
  }

  const defaultSecurityHeaders = applyHeaderRules(sections, '/');

  const server = http.createServer((req, res) => {
    const method = (req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, {
        ...defaultSecurityHeaders,
        Allow: 'GET, HEAD',
        'Content-Type': 'text/plain; charset=utf-8'
      });
      res.end('Method Not Allowed');
      return;
    }

    const rawUrl = req.url || '/';
    if (!rawUrl.startsWith('/') || rawUrl.startsWith('//')) {
      res.writeHead(400, {
        ...defaultSecurityHeaders,
        'Content-Type': 'text/plain; charset=utf-8'
      });
      res.end('Bad Request');
      return;
    }

    let reqUrl;
    try {
      reqUrl = new URL(rawUrl, 'http://127.0.0.1');
      if (reqUrl.origin !== 'http://127.0.0.1') {
        throw new Error('Unexpected origin');
      }
    } catch {
      res.writeHead(400, {
        ...defaultSecurityHeaders,
        'Content-Type': 'text/plain; charset=utf-8'
      });
      res.end('Bad Request');
      return;
    }

    const resolved = resolveSafeStaticPath(rootRealDir, reqUrl.pathname);

    if (resolved.status === 308) {
      const location = resolved.redirectTo + (reqUrl.search || '');
      res.writeHead(308, {
        ...defaultSecurityHeaders,
        Location: location,
        'Content-Type': 'text/plain; charset=utf-8'
      });
      if (method === 'HEAD') res.end();
      else res.end(`Redirecting to ${location}`);
      if (logger) logger(`${method} ${reqUrl.pathname} -> 308 ${location}`);
      return;
    }

    if (resolved.status !== 200) {
      res.writeHead(resolved.status, {
        ...defaultSecurityHeaders,
        'Content-Type': 'text/plain; charset=utf-8'
      });
      if (method === 'HEAD') res.end();
      else res.end(resolved.error || 'Error');
      if (logger) logger(`${method} ${reqUrl.pathname} -> ${resolved.status}`);
      return;
    }

    const appliedHeaders = applyHeaderRules(sections, resolved.pathname);
    const ext = path.extname(resolved.filePath).toLowerCase();
    appliedHeaders['Content-Type'] = MIME_TYPES[ext] || 'application/octet-stream';
    appliedHeaders['Content-Length'] = String(resolved.stat.size);

    res.writeHead(200, appliedHeaders);
    if (logger) logger(`${method} ${resolved.pathname} -> 200 (${resolved.stat.size} B)`);

    if (method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(resolved.filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end();
    });
    stream.pipe(res);
  });

  return { server, sections, rootRealDir, headersPath: resolvedHeadersPath };
}

export function startDistServer({ distDir, host = '127.0.0.1', port = 0, headersFile = null, logger = null } = {}) {
  const { server, sections, rootRealDir, headersPath } = createDistServer({ distDir, headersFile, logger });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, host, () => {
      const addr = server.address();
      const boundPort = typeof addr === 'object' && addr ? addr.port : port;
      const displayHost = host.includes(':') ? `[${host}]` : host;
      resolve({
        server,
        host,
        port: boundPort,
        baseUrl: `http://${displayHost}:${boundPort}`,
        ruleCount: sections.length,
        rootRealDir,
        headersPath,
        defaultHeaders: applyHeaderRules(sections, '/')
      });
    });
  });
}
