import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainModule } from './lib/manifest.mjs';
import { startDistServer } from './lib/static-server.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function printHelp() {
  console.log(
    'Usage: node scripts/serve.mjs [--port <port>] [--host <host>] [--dir <dist-dir>] [--quiet]\n\n' +
    'Serves MMT dist/ locally with exact Cloudflare Pages _headers CSP and Cache-Control semantics.\n' +
    'Defaults: --host 127.0.0.1 --port 8788 --dir dist'
  );
}

export function parseServeArgs(argv) {
  const opts = {
    host: '127.0.0.1',
    port: 8788,
    dir: path.join(ROOT_DIR, 'dist'),
    quiet: false
  };

  for (let i = 0; i < argv.length; i++) {
    const raw = argv[i];
    if (raw === '--help' || raw === '-h') {
      printHelp();
      process.exit(0);
    }
    if (raw === '--quiet' || raw === '-q') {
      opts.quiet = true;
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

    if (flag === '--port') {
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) {
        throw new Error(`Invalid --port "${value}": must be an integer 0..65535`);
      }
      opts.port = parsed;
    } else if (flag === '--host') {
      if (!value) throw new Error('Invalid --host: must be non-empty');
      opts.host = value;
    } else if (flag === '--dir') {
      if (!value) throw new Error('Invalid --dir: must be non-empty');
      opts.dir = path.resolve(ROOT_DIR, value);
    } else {
      throw new Error(`Unknown option: "${flag}"`);
    }
  }

  return opts;
}

if (isMainModule(import.meta.url)) {
  try {
    const opts = parseServeArgs(process.argv.slice(2));
    const logger = opts.quiet ? null : msg => console.log(`[serve] ${msg}`);
    const instance = await startDistServer({
      distDir: opts.dir,
      host: opts.host,
      port: opts.port,
      logger
    });

    const isLoopback = opts.host === '127.0.0.1' || opts.host === 'localhost' || opts.host === '::1';
    if (!isLoopback) {
      console.warn(`WARN: Listening on non-loopback address ${opts.host}. Use 127.0.0.1 for local-only previews.`);
    }
    console.log(`MMT CSP preview server listening at ${instance.baseUrl}/`);
    console.log(`Root: ${instance.rootRealDir}`);
    console.log(`Headers: ${instance.headersPath} (${instance.ruleCount} rules)`);
    console.log(`Active CSP: ${instance.defaultHeaders['Content-Security-Policy']}`);

    const shutdown = () => {
      instance.server.close(() => process.exit(0));
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}
