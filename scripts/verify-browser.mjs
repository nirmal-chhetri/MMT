import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';
import { categoryToSlug, isMainModule } from './lib/manifest.mjs';
import { startDistServer } from './lib/static-server.mjs';
import { CATEGORY_SSR_CAP } from './lib/html-templates.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const MANIFEST_PATH = path.join(ROOT_DIR, 'catalog', 'manifest.json');
const CONCURRENT_TABS = 4;

function findOnPath(names) {
  const pathEnv = process.env.PATH || process.env.Path || '';
  const dirs = pathEnv.split(path.delimiter).filter(Boolean);
  for (const dir of dirs) {
    for (const name of names) {
      const candidate = path.join(dir, name);
      if (fs.existsSync(candidate)) {
        try {
          if (fs.statSync(candidate).isFile()) return candidate;
        } catch {}
      }
    }
  }
  return null;
}

export function findChromiumBinary() {
  for (const envVar of ['CHROME_PATH', 'CHROME_BIN']) {
    const val = process.env[envVar];
    if (val) {
      if (fs.existsSync(val)) return val;
      throw new Error(`${envVar} is set to "${val}", but that file does not exist.`);
    }
  }

  const candidates = [];
  if (process.platform === 'win32') {
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const pf = process.env.ProgramFiles || 'C:\\Program Files';
    const local = process.env.LOCALAPPDATA || '';
    candidates.push(
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      local ? path.join(local, 'Microsoft', 'Edge', 'Application', 'msedge.exe') : '',
      path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      local ? path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe') : ''
    );
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium'
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium',
      '/usr/bin/microsoft-edge',
      '/usr/bin/microsoft-edge-stable'
    );
  }

  for (const candidate of candidates.filter(Boolean)) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  const fromPath = findOnPath(
    process.platform === 'win32'
      ? ['msedge.exe', 'chrome.exe', 'chromium.exe']
      : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']
  );
  if (fromPath) return fromPath;

  throw new Error(
    'Could not find Microsoft Edge, Google Chrome, or Chromium for headless CDP verification.\n' +
    'Install Edge/Chrome/Chromium or set CHROME_PATH / CHROME_BIN to the browser executable path and re-run:\n' +
    '  node scripts/verify-browser.mjs'
  );
}

function createSyntheticPng(width = 2, height = 2) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c >>> 0;
  }
  const crc32 = buf => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const typeBuf = Buffer.from(type, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = 1 + width * 4;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    for (let x = 0; x < width; x++) {
      const off = y * stride + 1 + x * 4;
      raw[off] = 49;
      raw[off + 1] = 91;
      raw[off + 2] = 234;
      raw[off + 3] = 255;
    }
  }
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();

    ws.addEventListener('message', event => {
      const msg = JSON.parse(typeof event.data === 'string' ? event.data : event.data.toString());
      if (msg.id) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          clearTimeout(entry.timer);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method}: ${msg.error.message}`));
          } else {
            entry.resolve(msg.result);
          }
        }
      } else if (msg.method) {
        const list = this.listeners.get(msg.method);
        if (list) {
          for (const fn of list) fn(msg.params || {}, msg.sessionId);
        }
      }
    });
  }

  static async connect(wsUrl) {
    const ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', err => reject(new Error(`CDP WebSocket error: ${err.message || err}`)), { once: true });
    });
    return new CdpClient(ws);
  }

  on(method, fn) {
    const list = this.listeners.get(method) || [];
    list.push(fn);
    this.listeners.set(method, list);
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++;
    const payload = sessionId ? { id, method, params, sessionId } : { id, method, params };
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout waiting for ${method}`));
      }, 20000);
      this.pending.set(id, { resolve, reject, timer, method });
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    for (const entry of this.pending.values()) clearTimeout(entry.timer);
    this.pending.clear();
    try { this.ws.close(); } catch {}
  }
}

async function launchBrowserOnce(binaryPath, userDataDir, timeoutMs = 45000) {
  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--disable-extensions',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--disable-default-apps',
    '--metrics-recording-only',
    '--password-store=basic',
    '--use-mock-keychain',
    '--disable-breakpad',
    '--disable-features=Translate,MediaRouter,OptimizationHints',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ];

  const activePortFile = path.join(userDataDir, 'DevToolsActivePort');
  const proc = spawn(binaryPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';

  const wsUrl = await new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearInterval(portPoller);
      if (err) reject(err);
      else resolve(value);
    };

    const timer = setTimeout(() => {
      finish(new Error(`Timed out waiting for DevTools WebSocket URL after ${timeoutMs}ms.\nStderr:\n${stderr}`));
    }, timeoutMs);

    const portPoller = setInterval(() => {
      try {
        if (!fs.existsSync(activePortFile)) return;
        const lines = fs.readFileSync(activePortFile, 'utf8').trim().split(/\r?\n/);
        const port = lines[0]?.trim();
        const wsPath = lines[1]?.trim();
        if (port && /^\d+$/.test(port) && wsPath && wsPath.startsWith('/')) {
          finish(null, `ws://127.0.0.1:${port}${wsPath}`);
        }
      } catch {}
    }, 200);

    proc.stderr.on('data', chunk => {
      stderr += chunk.toString('utf8');
      const match = /DevTools listening on (ws:\/\/[^\s]+)/.exec(stderr);
      if (match) {
        finish(null, match[1]);
      }
    });
    proc.on('error', err => {
      finish(new Error(`Failed to spawn browser: ${err.message}`));
    });
    proc.on('exit', code => {
      finish(new Error(`Browser exited early with code ${code}.\nStderr:\n${stderr}`));
    });
  }).catch(async err => {
    await stopBrowserProcess(proc);
    throw err;
  });

  return { proc, wsUrl };
}

async function launchBrowser(binaryPath, userDataDir) {
  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (attempt > 1) {
        try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
        fs.mkdirSync(userDataDir, { recursive: true });
      }
      return await launchBrowserOnce(binaryPath, userDataDir, 45000);
    } catch (err) {
      if (attempt >= maxAttempts) throw err;
      console.error(`Browser launch attempt ${attempt}/${maxAttempts} failed; retrying... (${err.message.split('\n')[0]})`);
    }
  }
}

async function stopBrowserProcess(proc) {
  if (!proc || proc.exitCode !== null) return;
  await new Promise(resolve => {
    const forceTimer = setTimeout(() => {
      try { proc.kill('SIGKILL'); } catch {}
      resolve();
    }, 3000);
    proc.once('exit', () => {
      clearTimeout(forceTimer);
      resolve();
    });
    try { proc.kill(); } catch { clearTimeout(forceTimer); resolve(); }
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

const PRELOAD_TELEMETRY_SCRIPT = `
  (() => {
    window.__mmtCls = 0;
    window.__mmtCspViolations = [];
    try {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__mmtCls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
    window.addEventListener('securitypolicyviolation', e => {
      window.__mmtCspViolations.push({
        violatedDirective: e.violatedDirective,
        blockedURI: e.blockedURI
      });
    });
  })();
`;

async function createTabSession(cdp, baseUrl, sessionRegistry) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });

  const state = {
    targetId,
    sessionId,
    allowedMode: 'http',
    loadResolve: null,
    networkRequests: [],
    externalErrors: [],
    badResponses: [],
    failedLoads: [],
    consoleErrors: [],
    pageErrors: [],
    logErrors: []
  };
  sessionRegistry.set(sessionId, state);

  await cdp.send('Page.enable', {}, sessionId);
  await cdp.send('Network.enable', {}, sessionId);
  await cdp.send('Runtime.enable', {}, sessionId);
  await cdp.send('Log.enable', {}, sessionId);
  await cdp.send('Target.setAutoAttach', {
    autoAttach: true,
    waitForDebuggerOnStart: false,
    flatten: true
  }, sessionId);
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: PRELOAD_TELEMETRY_SCRIPT
  }, sessionId);

  async function setViewport(width, height, mobile = false) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile
    }, sessionId);
  }

  async function evalJs(expression) {
    const res = await cdp.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    }, sessionId);
    if (res.exceptionDetails) {
      const msg = res.exceptionDetails.exception?.description || res.exceptionDetails.text;
      throw new Error(`Browser eval failed: ${msg}`);
    }
    return res.result?.value;
  }

  async function waitFor(fnExpr, timeoutMs = 8000, label = fnExpr) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const val = await evalJs(fnExpr);
      if (val) return val;
      await sleep(25);
    }
    throw new Error(`Timed out waiting for: ${label}`);
  }

  async function assertCleanState(stepLabel) {
    assert.deepEqual(state.externalErrors, [], `${stepLabel}: unexpected external/non-file requests`);
    const cspViolations = await evalJs('window.__mmtCspViolations || []');
    assert.deepEqual(cspViolations, [], `${stepLabel}: CSP violations detected`);
    assert.deepEqual(state.badResponses, [], `${stepLabel}: HTTP >= 400 responses`);
    assert.deepEqual(state.failedLoads, [], `${stepLabel}: failed resource loads`);
    assert.deepEqual(state.consoleErrors, [], `${stepLabel}: console.error calls`);
    assert.deepEqual(state.pageErrors, [], `${stepLabel}: uncaught page errors`);
    assert.deepEqual(state.logErrors, [], `${stepLabel}: browser error log entries`);
  }

  async function navigateTo(url, mode = 'http', settleMs = 80) {
    state.allowedMode = mode;
    const loaded = new Promise(resolve => { state.loadResolve = resolve; });
    await cdp.send('Page.navigate', { url }, sessionId);
    await Promise.race([loaded, sleep(8000)]);
    await waitFor('document.readyState === "complete"', 8000, `readyState complete for ${url}`);
    if (settleMs > 0) await sleep(settleMs);
    await assertCleanState(`load ${url}`);
  }

  async function assertZeroNewRequests(label, fn, settleMs = 60) {
    const before = state.networkRequests.length;
    await fn();
    if (settleMs > 0) await sleep(settleMs);
    const added = state.networkRequests.slice(before);
    assert.deepEqual(added, [], `${label}: expected zero Network.requestWillBeSent events, got: ${added.join(', ')}`);
    await assertCleanState(label);
  }

  async function setFieldValue(selector, value) {
    const ok = await evalJs(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      el.value = ${JSON.stringify(value)};
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    assert.equal(ok, true, `Element not found: ${selector}`);
  }

  async function close() {
    sessionRegistry.delete(sessionId);
    try { await cdp.send('Target.closeTarget', { targetId }); } catch {}
  }

  return {
    state,
    setViewport,
    evalJs,
    waitFor,
    assertCleanState,
    navigateTo,
    assertZeroNewRequests,
    setFieldValue,
    close
  };
}

async function verifyUtilities(tab, baseUrl) {
  const click = selector => tab.evalJs(`document.querySelector('#workspace ${selector}').click()`);
  const run = async (id, check) => {
    await tab.navigateTo(baseUrl + '/tools/' + id + '/');
    await tab.assertZeroNewRequests(id, check);
  };
  await run('random-number', async () => {
    await tab.setFieldValue('#workspace input', '101');
    await click('.primary');
    assert.match(await tab.evalJs('document.querySelector("#notice").textContent'), /Minimum/);
    await tab.setFieldValue('#workspace input', '100');
    await click('.primary');
    assert.equal(await tab.evalJs('document.querySelector("output").value'), '100');
  });
  await run('name-picker', async () => {
    await tab.setFieldValue('textarea', '  Alex\n\n');
    await click('input');
    await click('.primary');
    assert.equal(await tab.evalJs('document.querySelector("output").value'), 'Alex');
    assert.equal(await tab.evalJs('document.querySelector("textarea").value'), '');
  });
  await run('notepad', async () => {
    await tab.setFieldValue('textarea', 'Hello world');
    assert.match(await tab.evalJs('document.querySelector("#workspace p").textContent'), /2 words/);
    assert.equal(await tab.evalJs('document.querySelector("#workspace .primary").disabled'), false);
  });
  await run('qr-code', async () => {
    await tab.setFieldValue('textarea', 'https://example.org/');
    await click('.primary');
    assert.ok(await tab.evalJs('document.querySelector("canvas").width >= 720'));
    await tab.setFieldValue('textarea', 'x'.repeat(513));
    await click('.primary');
    assert.ok(await tab.evalJs('document.querySelector("canvas").hidden'));
  });
  await run('stopwatch', async () => {
    await click('.primary');
    await tab.waitFor('document.querySelector("[role=timer]").textContent !== "00:00:00.00"');
    await click('.link');
    await click('.primary');
    assert.equal(await tab.evalJs('document.querySelectorAll("#workspace li").length'), 1);
    await click('button:last-child');
    assert.equal(await tab.evalJs('document.querySelector("[role=timer]").textContent'), '00:00:00.00');
  });
  await run('countdown-timer', async () => {
    await tab.setFieldValue('label:nth-child(2) input', '0');
    await tab.setFieldValue('label:nth-child(3) input', '1');
    await click('.primary');
    await tab.waitFor('document.querySelector("#notice").textContent === "Time is up."', 4000, 'timer completion');
    assert.equal(await tab.evalJs('document.querySelector("[role=timer]").textContent'), '00:00:00');
  });
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ directory is missing. Run "node scripts/build.mjs" before browser verification.');
  }
  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error('catalog/manifest.json is missing. Run "node scripts/build.mjs" first.');
  }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const allTools = manifest.tools || [];
  assert.ok(allTools.length >= 30, `Expected at least 30 tools in catalog/manifest.json, found ${allTools.length}`);

  const binaryPath = findChromiumBinary();
  console.log(`Browser binary: ${binaryPath}`);

  const { server, baseUrl } = await startDistServer({ distDir: DIST_DIR, host: '127.0.0.1', port: 0 });
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mmt-cdp-'));
  let proc = null;
  let cdp = null;
  const tabs = [];

  try {
    const launched = await launchBrowser(binaryPath, userDataDir);
    proc = launched.proc;
    cdp = await CdpClient.connect(launched.wsUrl);

    const sessionRegistry = new Map();
    const childToParent = new Map();

    const ownerState = sid => sessionRegistry.get(sid) || sessionRegistry.get(childToParent.get(sid));

    cdp.on('Target.attachedToTarget', async (params, parentSid) => {
      if (params.sessionId) {
        if (parentSid && sessionRegistry.has(parentSid)) {
          childToParent.set(params.sessionId, parentSid);
        }
        try { await cdp.send('Runtime.enable', {}, params.sessionId); } catch {}
      }
    });

    cdp.on('Page.loadEventFired', (_, sid) => {
      const st = sessionRegistry.get(sid);
      if (st?.loadResolve) {
        const fn = st.loadResolve;
        st.loadResolve = null;
        fn();
      }
    });

    cdp.on('Network.requestWillBeSent', (params, sid) => {
      const st = sessionRegistry.get(sid);
      if (!st) return;
      const url = params.request?.url || '';
      if (url === 'about:blank' || url.startsWith('blob:') || url.startsWith('data:')) return;
      st.networkRequests.push(url);
      if (st.allowedMode === 'http') {
        if (!url.startsWith(baseUrl + '/') && url !== baseUrl) {
          st.externalErrors.push(`External HTTP request: ${url}`);
        }
      } else {
        if (!url.startsWith('file://')) {
          st.externalErrors.push(`Non-file:// request during file:// test: ${url}`);
        }
      }
    });

    cdp.on('Network.responseReceived', (params, sid) => {
      const st = sessionRegistry.get(sid);
      if (!st) return;
      if (params.response?.status >= 400) {
        st.badResponses.push(`${params.response.status} ${params.response.url}`);
      }
    });

    cdp.on('Network.loadingFailed', (params, sid) => {
      const st = sessionRegistry.get(sid);
      if (!st) return;
      if (!params.canceled) {
        st.failedLoads.push(`${params.errorText} (${params.type})`);
      }
    });

    cdp.on('Runtime.consoleAPICalled', (params, sid) => {
      const st = ownerState(sid);
      if (st && params.type === 'error') {
        const text = (params.args || []).map(a => a.value ?? a.description ?? '').join(' ');
        st.consoleErrors.push(text);
      }
    });

    cdp.on('Runtime.exceptionThrown', (params, sid) => {
      const st = ownerState(sid);
      if (st) {
        const text = params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'Uncaught exception';
        st.pageErrors.push(text);
      }
    });

    cdp.on('Log.entryAdded', (params, sid) => {
      const st = ownerState(sid);
      const entry = params.entry || {};
      if (st && entry.level === 'error') {
        st.logErrors.push(`${entry.source || 'log'}: ${entry.text}`);
      }
    });

    const mainTab = await createTabSession(cdp, baseUrl, sessionRegistry);
    tabs.push(mainTab);
    await mainTab.setViewport(1280, 800, false);

    // 1. HTTP MPA Hub: Tier-0 cap, favorites preservation, partitioned lazy search, multi-shard #load-more & category #load-more
    const tier0Tools = allTools.filter(t => t.tier === 0);
    const higherTools = allTools.filter(t => t.tier > 0);
    const sampleTier1 = higherTools[0] || null;
    const lastCatalogTool = higherTools.length > 0 ? higherTools[higherTools.length - 1] : null;
    const expectedExtraShardPaths = [];
    for (const tierDesc of manifest.tiers || []) {
      if (tierDesc.tier === 0) continue;
      if (Array.isArray(tierDesc.parts) && tierDesc.parts.length > 0) {
        for (const p of tierDesc.parts) expectedExtraShardPaths.push(p.path.replace(/^\.\//, ''));
      } else {
        expectedExtraShardPaths.push(tierDesc.path.replace(/^\.\//, ''));
      }
    }
    const expectedSearchParts = (manifest.searchIndex?.parts || []).map(p => p.replace(/^\.\//, ''));

    console.log('1/8 Verifying HTTP MPA Hub, multi-shard #load-more, partitioned search, and category #load-more...');
    await mainTab.navigateTo(`${baseUrl}/`, 'http');
    const hubTotal = await mainTab.evalJs('document.querySelector(".total")?.textContent');
    assert.equal(await mainTab.evalJs('document.querySelectorAll(".picks a").length'), 8);
    assert.equal(await mainTab.evalJs('document.querySelectorAll(".topics a").length'), manifest.categories.length);
    assert.equal(hubTotal, String(allTools.length), `Hub must display ${allTools.length} tools`);
    const initialCardCount = await mainTab.evalJs('document.querySelectorAll("#groups article").length');
    assert.equal(initialCardCount, tier0Tools.length, `Hub cold load must render ${tier0Tools.length} Tier-0 SSR cards`);
    assert.equal(
      mainTab.state.networkRequests.some(u => /\/shards\/tier-[1-9]\d*(?:-\d+)?\.js$/.test(u)),
      false,
      'Hub cold load must NOT fetch Tier-1+ shards'
    );

    await mainTab.evalJs('localStorage.setItem("mmt.favorites", "json,yaml-lint")');
    await mainTab.navigateTo(`${baseUrl}/`, 'http');

    await mainTab.assertZeroNewRequests('Hub mmt.favorites star/unstar', async () => {
      await mainTab.evalJs(`document.querySelector('article a[href$="/tools/words/"]').closest('article').querySelector('.save').click()`);
      const afterStar = await mainTab.evalJs('localStorage.getItem("mmt.favorites")');
      assert.ok(afterStar.split(',').includes('yaml-lint'), 'yaml-lint must remain after starring words');
      assert.ok(afterStar.split(',').includes('words'), 'words must be added to favorites');

      await mainTab.evalJs(`document.querySelector('article a[href$="/tools/words/"]').closest('article').querySelector('.save').click()`);
      const afterUnstar = await mainTab.evalJs('localStorage.getItem("mmt.favorites")');
      assert.ok(afterUnstar.split(',').includes('yaml-lint'), 'yaml-lint must remain after unstarring words');
      assert.ok(!afterUnstar.split(',').includes('words'), 'words must be removed after unstarring');
    });

    assert.equal(await mainTab.evalJs('Boolean(window.MMT_SEARCH_INDEX)'), false, 'search-index.js must not load before #query focus');
    assert.equal(mainTab.state.networkRequests.some(u => u.endsWith('/shards/search-index.js')), false);
    await mainTab.evalJs('document.querySelector("#query").focus()');
    await mainTab.waitFor('Boolean(window.MMT_SEARCH_INDEX)', 5000, 'lazy search-index.js load on focus');
    for (const partRel of expectedSearchParts) {
      await mainTab.waitFor(
        `Boolean(window.MMT_SEARCH_PARTS?.[${JSON.stringify(partRel)}])`,
        5000,
        `partitioned search index ${partRel}`
      );
      assert.equal(
        mainTab.state.networkRequests.some(u => u.endsWith('/' + partRel)),
        true,
        `Partitioned search index ${partRel} must load on search focus`
      );
    }

    await mainTab.assertZeroNewRequests('Hub search typing jwt', async () => {
      await mainTab.setFieldValue('#query', 'jwt');
      const visibleNames = await mainTab.evalJs(`Array.from(document.querySelectorAll('#groups article:not([hidden]) strong')).map(el => el.textContent)`);
      assert.ok(visibleNames.includes('JWT decoder'), 'Searching jwt on Hub must surface JWT decoder');
    });

    if (lastCatalogTool) {
      // Searching the highest-rank unloaded tool (e.g., Rank 600 in search-index-2.js) on cold Hub
      await mainTab.assertZeroNewRequests(`Hub cold search for Rank ${lastCatalogTool.rank} (${lastCatalogTool.id})`, async () => {
        await mainTab.setFieldValue('#query', lastCatalogTool.id);
        const matchInfo = await mainTab.evalJs(`({
          hidden: document.querySelector('#matches')?.hidden ?? true,
          text: document.querySelector('#matches')?.textContent || '',
          hasLink: Boolean(document.querySelector('#matches a[href$="/tools/${lastCatalogTool.id}/"]'))
        })`);
        assert.equal(matchInfo.hidden, false, 'Hub #matches must open for unloaded high-rank search hit');
        assert.ok(matchInfo.text.includes(lastCatalogTool.name), `Hub #matches must show ${lastCatalogTool.name}`);
        assert.equal(matchInfo.hasLink, true, `Hub #matches must link to /tools/${lastCatalogTool.id}/`);
        assert.ok(await mainTab.evalJs('document.querySelector(".empty").getClientRects().length === 0'));
        await mainTab.evalJs('document.querySelector("#reset-query").click()');
      });

      assert.equal(
        mainTab.state.networkRequests.some(u => /\/shards\/tier-[1-9]\d*(?:-\d+)?\.js$/.test(u)),
        false,
        'Non-zero tier shards must remain unloaded before clicking #load-more'
      );

      // Click #load-more through all sequential sub-shards until all tools are displayed
      let clicks = 0;
      while (clicks < expectedExtraShardPaths.length + 2) {
        const visible = await mainTab.evalJs('Boolean(document.querySelector("#load-more") && !document.querySelector("#load-more").hidden)');
        if (!visible) break;
        const prevCount = await mainTab.evalJs('document.querySelectorAll("#groups article").length');
        await mainTab.evalJs('document.querySelector("#load-more").click()');
        await mainTab.waitFor(
          `document.querySelectorAll('#groups article').length > ${prevCount} && (!document.querySelector('#load-more') || document.querySelector('#load-more').hidden || !document.querySelector('#load-more').disabled)`,
          8000,
          `Hub #load-more click #${clicks + 1}`
        );
        clicks++;
      }
      assert.equal(clicks, expectedExtraShardPaths.length, `Expected ${expectedExtraShardPaths.length} #load-more clicks to load all shards`);
      const expandedCount = await mainTab.evalJs('document.querySelectorAll("#groups article").length');
      assert.equal(expandedCount, allTools.length, `Hub #load-more must expand to all ${allTools.length} tools`);
      for (const shardRel of expectedExtraShardPaths) {
        assert.equal(
          mainTab.state.networkRequests.some(u => u.endsWith('/' + shardRel)),
          true,
          `Hub #load-more must load /${shardRel}`
        );
      }
      const loadMoreDoneHidden = await mainTab.evalJs('!document.querySelector("#load-more") || document.querySelector("#load-more").hidden');
      assert.equal(loadMoreDoneHidden, true, '#load-more must hide once all shards are loaded');
      await mainTab.assertCleanState('Hub multi-shard #load-more expansion');

      // Category MPA page .save toggle on unloaded Tier-1 card
      const catSlug = categoryToSlug(sampleTier1.category);
      await mainTab.navigateTo(`${baseUrl}/categories/${catSlug}/`, 'http');
      await mainTab.assertZeroNewRequests(`Category /categories/${catSlug}/ Tier-1 .save toggle`, async () => {
        const beforeFav = await mainTab.evalJs(`(() => {
          const art = document.querySelector('article a[href$="/tools/${sampleTier1.id}/"]')?.closest('article');
          if (!art) return null;
          const btn = art.querySelector('.save');
          btn.click();
          return { pressed: btn.getAttribute('aria-pressed'), favs: localStorage.getItem('mmt.favorites') || '' };
        })()`);
        assert.ok(beforeFav, `Category page must include Tier-1 card ${sampleTier1.id}`);
        assert.equal(beforeFav.pressed, 'true');
        assert.ok(beforeFav.favs.split(',').includes(sampleTier1.id));

        const afterFav = await mainTab.evalJs(`(() => {
          const art = document.querySelector('article a[href$="/tools/${sampleTier1.id}/"]')?.closest('article');
          const btn = art.querySelector('.save');
          btn.click();
          return { pressed: btn.getAttribute('aria-pressed'), favs: localStorage.getItem('mmt.favorites') || '' };
        })()`);
        assert.equal(afterFav.pressed, 'false');
        assert.ok(!afterFav.favs.split(',').includes(sampleTier1.id));
      });

      // Verify loading beyond the initial server-rendered category cards.
      const largeCatEntries = manifest.categories
        .map(cat => ({ cat, slug: categoryToSlug(cat), tools: allTools.filter(t => t.category === cat) }))
        .filter(entry => entry.tools.length > CATEGORY_SSR_CAP);
      // Always test converters + up to 2 other large categories for speed & thoroughness
      const catsToVerify = [
        ...largeCatEntries.filter(e => e.slug === 'converters'),
        ...largeCatEntries.filter(e => e.slug !== 'converters').slice(0, 2)
      ];
      for (const largeCatEntry of catsToVerify) {
        const beforeCatReqs = mainTab.state.networkRequests.length;
        await mainTab.navigateTo(`${baseUrl}/categories/${largeCatEntry.slug}/`, 'http');
        const catColdReqs = mainTab.state.networkRequests.slice(beforeCatReqs);
        assert.equal(
          catColdReqs.some(u => /\/shards\/tier-[1-9]\d*(?:-\d+)?\.js$/.test(u)),
          false,
          `/categories/${largeCatEntry.slug}/ cold load must NOT fetch Tier-1+ shards`
        );
        const catInitial = await mainTab.evalJs(`({
          cards: document.querySelectorAll('#groups article').length,
          total: document.querySelector('.total')?.textContent,
          loadMoreVisible: Boolean(document.querySelector('#load-more') && !document.querySelector('#load-more').hidden)
        })`);
        assert.equal(catInitial.cards, CATEGORY_SSR_CAP, 'Unexpected initial category card count');
        assert.equal(catInitial.total, String(largeCatEntry.tools.length));
        assert.equal(catInitial.loadMoreVisible, true);

        let guard = 0;
        while (guard < expectedExtraShardPaths.length + 2) {
          const vis = await mainTab.evalJs('Boolean(document.querySelector("#load-more") && !document.querySelector("#load-more").hidden)');
          if (!vis) break;
          const prevCount = await mainTab.evalJs('document.querySelectorAll("#groups article").length');
          await mainTab.evalJs('document.querySelector("#load-more").click()');
          await mainTab.waitFor(
            `document.querySelectorAll('#groups article').length > ${prevCount} && (!document.querySelector('#load-more') || document.querySelector('#load-more').hidden || !document.querySelector('#load-more').disabled)`,
            8000,
            `/categories/${largeCatEntry.slug}/ #load-more step ${guard + 1}`
          );
          guard++;
        }
        const catExpanded = await mainTab.evalJs(`(() => {
          const hrefs = Array.from(document.querySelectorAll('#groups article a.open-tool')).map(a => a.getAttribute('href'));
          return {
            count: hrefs.length,
            uniqueCount: new Set(hrefs).size,
            total: document.querySelector('.total')?.textContent,
            loadMoreHidden: !document.querySelector('#load-more') || document.querySelector('#load-more').hidden
          };
        })()`);
        assert.equal(catExpanded.count, largeCatEntry.tools.length);
        assert.equal(catExpanded.uniqueCount, largeCatEntry.tools.length, 'Category #load-more must not append duplicates');
        assert.equal(catExpanded.total, String(largeCatEntry.tools.length));
        assert.equal(catExpanded.loadMoreHidden, true);
        await mainTab.assertCleanState(`Category /categories/${largeCatEntry.slug}/ #load-more`);
      }
    }

    // 2. /tools/json/ over HTTP: CLS <= 0.1, search #matches, input/error/recovery/copy/clear with 0 requests
    console.log('2/8 Verifying /tools/json/ CLS, lazy search dropdown, and zero-network lifecycle...');
    await mainTab.navigateTo(`${baseUrl}/tools/json/`, 'http');
    const jsonCls = await mainTab.evalJs('window.__mmtCls');
    console.log(`    /tools/json/ CLS: ${jsonCls.toFixed(4)}`);
    assert.ok(jsonCls <= 0.1, `/tools/json/ CLS ${jsonCls} exceeds 0.1`);

    await mainTab.evalJs('document.querySelector("#query").focus()');
    await mainTab.waitFor('Boolean(window.MMT_SEARCH_INDEX)', 5000, 'tool route lazy search index');
    for (const partRel of expectedSearchParts) {
      await mainTab.waitFor(`Boolean(window.MMT_SEARCH_PARTS?.[${JSON.stringify(partRel)}])`, 5000, `tool route ${partRel}`);
    }
    await mainTab.assertZeroNewRequests('/tools/json/ full workflow', async () => {
      await mainTab.setFieldValue('#query', 'jwt');
      const matchText = await mainTab.evalJs('document.querySelector("#matches")?.textContent || ""');
      assert.ok(matchText.includes('JWT decoder'), 'Tool page #matches must list JWT decoder for jwt');
      await mainTab.evalJs('document.querySelector("#reset-query").click()');

      await mainTab.setFieldValue('#input', '{"b":2,"a":1}');
      assert.match(await mainTab.evalJs('document.querySelector("#result").value'), /"b": 2/);
      assert.match(await mainTab.evalJs('document.querySelector("#valid").textContent'), /Valid JSON/);

      await mainTab.setFieldValue('#input', '[1,]');
      assert.ok((await mainTab.evalJs('document.querySelector("#notice").textContent')).length > 0, 'Invalid JSON must trigger recovery error');
      assert.equal(await mainTab.evalJs('document.querySelector("#result").value'), '');

      await mainTab.setFieldValue('#input', '{"ok":true}');
      assert.equal(await mainTab.evalJs('document.querySelector("#notice").textContent'), '');
      assert.match(await mainTab.evalJs('document.querySelector("#result").value'), /"ok": true/);

      await mainTab.evalJs('document.querySelector("#copy").click()');
      await sleep(30);

      await mainTab.evalJs('document.querySelector("#clear").click()');
      assert.equal(await mainTab.evalJs('document.querySelector("#input").value'), '');
      assert.equal(await mainTab.evalJs('document.querySelector("#result").value'), '');
    });

    // 3. /tools/password/ over HTTP
    console.log('3/8 Verifying /tools/password/ CLS and zero-network lifecycle...');
    await mainTab.navigateTo(`${baseUrl}/tools/password/`, 'http');
    const pwCls = await mainTab.evalJs('window.__mmtCls');
    console.log(`    /tools/password/ CLS: ${pwCls.toFixed(4)}`);
    assert.ok(pwCls <= 0.1, `/tools/password/ CLS ${pwCls} exceeds 0.1`);

    await mainTab.assertZeroNewRequests('/tools/password/ full workflow', async () => {
      assert.ok((await mainTab.evalJs('document.querySelector("#pw-result").value')).length >= 16);
      await mainTab.setFieldValue('#pw-length', '24');
      await mainTab.setFieldValue('#first', '3');
      await mainTab.evalJs('Array.from(document.querySelectorAll("#workspace button.primary")).find(b => b.textContent === "Generate").click()');
      const lines = (await mainTab.evalJs('document.querySelector("#pw-result").value')).split('\n');
      assert.equal(lines.length, 3);
      assert.ok(lines.every(l => l.length === 24), 'Expected three 24-character passwords');

      await mainTab.evalJs(`(() => {
        for (const cb of document.querySelectorAll('#workspace input[type="checkbox"]')) {
          if (cb.checked) { cb.checked = false; cb.dispatchEvent(new Event('input', { bubbles: true })); }
        }
      })()`);
      assert.ok((await mainTab.evalJs('document.querySelector("#notice").textContent')).length > 0, 'Empty character pool must show notice');

      await mainTab.evalJs(`(() => {
        const cbs = document.querySelectorAll('#workspace input[type="checkbox"]');
        cbs[0].checked = true; cbs[0].dispatchEvent(new Event('input', { bubbles: true }));
        cbs[1].checked = true; cbs[1].dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
      assert.equal(await mainTab.evalJs('document.querySelector("#notice").textContent'), '');
      assert.equal((await mainTab.evalJs('document.querySelector("#pw-result").value')).split('\n').length, 3);

      await mainTab.evalJs('Array.from(document.querySelectorAll("#workspace button.primary")).find(b => b.textContent === "Copy").click()');
    });

    // 4. /tools/regex/ over HTTP (persistent Web Worker: strict ZERO post-ready requests)
    console.log('4/8 Verifying /tools/regex/ persistent Web Worker (zero post-ready requests)...');
    await mainTab.navigateTo(`${baseUrl}/tools/regex/`, 'http');
    await mainTab.waitFor('document.querySelectorAll(".regex-list li").length === 2', 5000, 'HTTP regex worker matches');
    assert.ok(
      mainTab.state.networkRequests.some(u => u.endsWith('/tools/developer/regex/regex.worker.js')),
      'regex.worker.js must be requested from self on initial load over HTTP'
    );
    assert.match(await mainTab.evalJs('document.querySelector("#workspace").textContent'), /Web Worker/);

    await mainTab.assertZeroNewRequests('/tools/regex/ post-ready edits', async () => {
      await mainTab.setFieldValue('#input', 'Single date 2025-05-01.');
      await mainTab.waitFor('document.querySelectorAll(".regex-list li").length === 1', 3000, 'updated worker match');

      await mainTab.setFieldValue('#first', '([a-z');
      await mainTab.waitFor('document.querySelector("#notice").textContent.length > 0', 3000, 'invalid regex notice');

      await mainTab.evalJs('Array.from(document.querySelectorAll("#workspace button.link")).find(b => b.textContent === "Clear").click()');
      assert.equal(await mainTab.evalJs('document.querySelector("#input").value'), '');
    }, 100);

    // 5. Adversarial XSS & parser-DoS checks over HTTP
    console.log('5/8 Verifying adversarial XSS & parser guards on markdown-preview, words, and svg-sanitize...');
    await mainTab.navigateTo(`${baseUrl}/tools/markdown-preview/`, 'http');
    await mainTab.assertZeroNewRequests('/tools/markdown-preview/ XSS & HR check', async () => {
      await mainTab.setFieldValue('#input', '---\n\n<b>sample</b>\n\n[link](javascript:window.__xss=1)\n\n<script>window.__xss=2</script>');
      const check = await mainTab.evalJs(`({
        hasHr: Boolean(document.querySelector('.md-preview hr')),
        hasBoldEl: Boolean(document.querySelector('.md-preview b')),
        hasScriptEl: Boolean(document.querySelector('.md-preview script')),
        hasJsHref: Boolean(document.querySelector('.md-preview a[href^="javascript:"]')),
        text: document.querySelector('.md-preview')?.textContent || '',
        xss: window.__xss
      })`);
      assert.equal(check.hasHr, true);
      assert.equal(check.hasBoldEl, false);
      assert.equal(check.hasScriptEl, false);
      assert.equal(check.hasJsHref, false);
      assert.ok(check.text.includes('<b>sample</b>'));
      assert.equal(check.xss, undefined);
    });

    await mainTab.navigateTo(`${baseUrl}/tools/words/`, 'http');
    await mainTab.assertZeroNewRequests('/tools/words/ XSS check', async () => {
      await mainTab.setFieldValue('#input', '<b>sample</b>');
      const check = await mainTab.evalJs(`({
        hasBoldEl: Boolean(document.querySelector('#workspace b')),
        readingsText: document.querySelector('#workspace .readings')?.textContent || '',
        xss: window.__xss
      })`);
      assert.equal(check.hasBoldEl, false);
      assert.ok(check.readingsText.includes('1'));
      assert.equal(check.xss, undefined);
    });

    await mainTab.navigateTo(`${baseUrl}/tools/svg-sanitize/`, 'http');
    await mainTab.assertZeroNewRequests('/tools/svg-sanitize/ XSS check', async () => {
      await mainTab.setFieldValue('#input', '<svg onload="window.__xss=1"><script>window.__xss=2</script><rect width="10" height="10"/></svg>');
      const check = await mainTab.evalJs(`({
        out: document.querySelector('#result').value,
        xss: window.__xss
      })`);
      assert.ok(!/<script/i.test(check.out), 'svg-sanitize must strip <script>');
      assert.ok(!/\bonload\b/i.test(check.out), 'svg-sanitize must strip onload');
      assert.ok(check.out.includes('<rect width="10" height="10"/>'), 'svg-sanitize must preserve safe geometry');
      assert.equal(check.xss, undefined);
    });

    // 6. Synthetic PNG image workflow (/tools/image-convert/)
    console.log('6/8 Verifying /tools/image-convert/ with synthetic PNG + blob: export + cleanup...');
    await mainTab.navigateTo(`${baseUrl}/tools/image-convert/`, 'http');
    const pngBytes = Array.from(createSyntheticPng(4, 4));
    await mainTab.assertZeroNewRequests('/tools/image-convert/ synthetic PNG workflow', async () => {
      await mainTab.evalJs(`(() => {
        const bytes = new Uint8Array(${JSON.stringify(pngBytes)});
        const file = new File([bytes], 'synthetic.png', { type: 'image/png' });
        const dt = new DataTransfer();
        dt.items.add(file);
        const input = document.querySelector('#file');
        input.files = dt.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      })()`);
      await mainTab.waitFor('document.querySelector("#image-options") && !document.querySelector("#image-options").hidden', 5000, 'image loaded');
      await mainTab.evalJs('document.querySelector("#process").click()');
      await mainTab.waitFor('document.querySelector("#download") && !document.querySelector("#download").hidden', 5000, 'image converted');

      const dlInfo = await mainTab.evalJs(`({
        href: document.querySelector('#download').getAttribute('href') || '',
        afterSrc: document.querySelector('#after').getAttribute('src') || ''
      })`);
      assert.ok(dlInfo.href.startsWith('blob:'), `Expected blob: download URL, got ${dlInfo.href}`);
      assert.ok(dlInfo.afterSrc.startsWith('blob:'), `Expected blob: preview URL, got ${dlInfo.afterSrc}`);

      await mainTab.evalJs('document.querySelector("#remove").click()');
      const cleared = await mainTab.evalJs(`({
        stageHidden: document.querySelector('#stage').hidden,
        optsHidden: document.querySelector('#image-options').hidden,
        fileVal: document.querySelector('#file').value
      })`);
      assert.equal(cleared.stageHidden, true);
      assert.equal(cleared.optsHidden, true);
      assert.equal(cleared.fileVal, '');
    });

    // 7. file:// local checkout: #/regex fallback, #/hash pure-JS SHA-256, and deep-link to final sub-shard tool
    console.log('7/8 Verifying file:// local checkout (#/regex, #/hash, and multi-shard deep-link)...');
    const fileIndexUrl = pathToFileURL(path.join(ROOT_DIR, 'index.html')).href;
    await mainTab.navigateTo(fileIndexUrl, 'file');
    await mainTab.evalJs('document.querySelector(".topics a").click()');
    await mainTab.waitFor(`document.querySelectorAll('#groups article:not([hidden])').length === ${allTools.filter(t => t.category === 'Text').length}`,
      8000, 'file category includes every text tool');
    await mainTab.navigateTo('about:blank', 'file', 0);
    await mainTab.navigateTo(`${fileIndexUrl}#/regex`, 'file');
    await mainTab.waitFor('document.querySelectorAll(".regex-list li").length === 2', 5000, 'file:// #/regex bounded fallback matches');
    assert.match(await mainTab.evalJs('document.querySelector("#workspace").textContent'), /file:\/\/ safe mode/);

    await mainTab.assertZeroNewRequests('file:// #/regex ReDoS guard & recovery', async () => {
      await mainTab.setFieldValue('#first', '(a+)+$');
      assert.match(await mainTab.evalJs('document.querySelector("#notice").textContent'), /nested|backtracking|guard|ReDoS/i);
      await mainTab.setFieldValue('#first', '\\d{4}');
      assert.equal(await mainTab.evalJs('document.querySelectorAll(".regex-list li").length'), 2);
    });

    const expectedSha256 = crypto.createHash('sha256').update('Hello, MMT!').digest('hex');
    await mainTab.navigateTo(`${fileIndexUrl}#/hash`, 'file');
    await mainTab.assertZeroNewRequests('file:// #/hash pure-JS SHA-256', async () => {
      await mainTab.setFieldValue('#input', 'Hello, MMT!');
      await mainTab.waitFor(
        `document.querySelector('#workspace .readings')?.textContent?.includes(${JSON.stringify(expectedSha256)})`,
        5000,
        'pure-JS SHA-256 digest on file://'
      );
    });

    if (lastCatalogTool) {
      await mainTab.navigateTo('about:blank', 'file', 0);
      await mainTab.navigateTo(`${fileIndexUrl}#/${lastCatalogTool.id}`, 'file');
      await mainTab.waitFor(
        `document.querySelector('#tool-title')?.textContent === ${JSON.stringify(lastCatalogTool.name)} && document.querySelector('#workspace')?.children.length > 0`,
        8000,
        `file:// deep-link auto-load Rank ${lastCatalogTool.rank} (#/${lastCatalogTool.id})`
      );
      assert.ok(
        await mainTab.evalJs('Object.keys(window.MMT_SHARDS || {}).length >= 1'),
        'file:// high-rank deep-link must auto-load non-zero tier shards'
      );
      await mainTab.assertCleanState(`file:// deep-link #/${lastCatalogTool.id}`);
    }

    await verifyUtilities(mainTab, baseUrl);

    // 8. Full concurrent 4-tab sweep across ALL catalog tools: HTTP MPA (360x800) + file://
    console.log(`8/8 Running full ${allTools.length}-tool sweep across ${CONCURRENT_TABS} concurrent CDP tabs (HTTP MPA 360x800 + file://)...`);
    while (tabs.length < CONCURRENT_TABS) {
      tabs.push(await createTabSession(cdp, baseUrl, sessionRegistry));
    }

    const buckets = Array.from({ length: CONCURRENT_TABS }, () => []);
    for (let idx = 0; idx < allTools.length; idx++) {
      buckets[idx % CONCURRENT_TABS].push(allTools[idx]);
    }

    let maxSweepCls = 0;

    // 8A. Concurrent HTTP MPA + 360x800 mobile overflow + 0 post-ready requests sweep
    await Promise.all(tabs.map(async (tab, tabIdx) => {
      const slice = buckets[tabIdx];
      await tab.setViewport(360, 800, true);
      for (const tool of slice) {
        await tab.navigateTo(`${baseUrl}/tools/${tool.id}/`, 'http', 0);
        await tab.waitFor('document.querySelector("#workspace")?.children.length > 0', 8000, `HTTP mount ${tool.id}`);

        const metrics = await tab.evalJs(`({
          cls: window.__mmtCls || 0,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          title: document.querySelector('#tool-title')?.textContent || ''
        })`);
        if (metrics.cls > maxSweepCls) maxSweepCls = metrics.cls;
        assert.ok(metrics.cls <= 0.1, `HTTP /tools/${tool.id}/ CLS ${metrics.cls} exceeds 0.1`);
        assert.ok(
          metrics.scrollWidth <= metrics.innerWidth,
          `HTTP /tools/${tool.id}/ horizontal overflow at 360x800 (${metrics.scrollWidth} > ${metrics.innerWidth})`
        );
        assert.equal(metrics.title, tool.name, `HTTP /tools/${tool.id}/ title mismatch`);

        if (tool.id === 'regex') {
          await tab.waitFor('document.querySelectorAll(".regex-list li").length > 0', 5000, 'regex initial mount');
        }

        await tab.assertZeroNewRequests(`HTTP /tools/${tool.id}/ interaction`, async () => {
          await tab.evalJs(`(() => {
            const sample = document.querySelector('#workspace #sample');
            if (sample && !sample.hidden) {
              sample.click();
              return;
            }
            const field = document.querySelector('#workspace textarea:not([readonly]), #workspace input[type="text"], #workspace input[type="number"], #workspace input[type="search"], #workspace input[type="date"]');
            if (field && !field.readOnly) {
              if (field.type === 'number') field.value = field.value || '12';
              else if (field.type === 'date') field.value = field.value || '2000-01-15';
              else field.value = field.value || 'sample';
              field.dispatchEvent(new Event('input', { bubbles: true }));
              field.dispatchEvent(new Event('change', { bubbles: true }));
              return;
            }
            const toggle = document.querySelector('#workspace input[type="checkbox"], #workspace select');
            if (toggle) {
              if (toggle.type === 'checkbox') toggle.checked = !toggle.checked;
              toggle.dispatchEvent(new Event('input', { bubbles: true }));
              toggle.dispatchEvent(new Event('change', { bubbles: true }));
            }
          })()`);
        }, 10);
      }
    }));

    // 8B. Concurrent file:// sweep in 50-tool chunks per fresh document (avoids Chromium 200-nav/10s throttle)
    const FILE_CHUNK_SIZE = 50;
    await Promise.all(tabs.map(async (tab, tabIdx) => {
      const slice = buckets[tabIdx];
      await tab.setViewport(1280, 800, false);
      for (let offset = 0; offset < slice.length; offset += FILE_CHUNK_SIZE) {
        await tab.navigateTo('about:blank', 'file', 0);
        await tab.navigateTo(`${fileIndexUrl}#/`, 'file', 20);
        const batch = slice.slice(offset, offset + FILE_CHUNK_SIZE);
        for (const tool of batch) {
          await tab.evalJs(`location.hash = ${JSON.stringify('#/' + tool.id)}`);
          await tab.waitFor(
            `document.querySelector('#tool-title')?.textContent === ${JSON.stringify(tool.name)} && document.querySelector('#workspace')?.children.length > 0`,
            8000,
            `file:// #/${tool.id} mount`
          );
          await tab.assertCleanState(`file:// #/${tool.id}`);
          await tab.evalJs('document.querySelector("#back")?.click()');
          await tab.waitFor('document.querySelector("#editor")?.hidden === true', 4000, `file:// #/${tool.id} close`);
        }
      }
    }));

    const totalRequests = tabs.reduce((sum, tab) => sum + tab.state.networkRequests.length, 0);
    console.log(
      `Browser verification passed across all ${allTools.length} tools (${CONCURRENT_TABS} concurrent tabs) on HTTP MPA (${baseUrl}), ` +
      `360x800 mobile (0 overflows, max CLS ${maxSweepCls.toFixed(4)}), and file:// (${fileIndexUrl}). ` +
      `Total requests observed: ${totalRequests}, zero external requests, zero CSP/console errors.`
    );
  } finally {
    for (const tab of tabs) await tab.close();
    if (cdp) cdp.close();
    await stopBrowserProcess(proc);
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

if (isMainModule(import.meta.url)) {
  main().catch(err => {
    console.error('Browser verification FAILED:', err.stack || err.message);
    process.exit(1);
  });
}
