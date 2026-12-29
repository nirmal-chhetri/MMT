import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { startDistServer } from './lib/static-server.mjs';
import { verifySeo } from './verify-seo.mjs';

// Optional development dependency. Keep Lighthouse outside the shipped app.
const prefix = process.argv[2];
if (!prefix) throw new Error('Pass the directory containing the Lighthouse install. See docs/seo.md.');
const load = file => import(pathToFileURL(path.resolve(prefix, 'node_modules', file)).href);
const { default: lighthouse } = await load('lighthouse/core/index.js');
const { default: desktop } = await load('lighthouse/core/config/desktop-config.js');
const chrome = await load('chrome-launcher/dist/index.js');
const { url } = await verifySeo();
const site = new URL(url);
if (site.hostname !== '127.0.0.1' || site.protocol !== 'http:' || !site.port || site.pathname !== '/') {
  throw new Error('Build with --base-url http://127.0.0.1:18788 to test the hosted CSP locally.');
}
const routes = process.argv.length > 3 ? process.argv.slice(3) :
  ['/', '/categories/calculators/', '/categories/pdf/', '/tools/json/', '/tools/words/', '/tools/pdf-merge/', '/tools/bytes-to-bits/'];
const { server } = await startDistServer({ distDir: path.resolve('dist'), host: site.hostname, port: +site.port });
let browser;
try {
  browser = await chrome.launch({
    chromePath: process.env.CHROME_PATH || undefined,
    chromeFlags: ['--headless=new', '--no-first-run', '--disable-extensions', '--disable-background-networking']
  });
  for (const config of [undefined, desktop]) {
    for (const route of routes) {
      const target = new URL(route, site);
      if (target.origin !== site.origin) throw new Error('Use local paths only.');
      const { lhr } = await lighthouse(target.href, {
        port: browser.port,
        onlyCategories: ['seo', 'performance', 'accessibility'],
        logLevel: 'error',
        output: 'json'
      }, config);
      const seo = lhr.categories.seo;
      const perf = lhr.categories.performance;
      const a11y = lhr.categories.accessibility;
      const lcp = lhr.audits['largest-contentful-paint']?.numericValue;
      const cls = lhr.audits['cumulative-layout-shift']?.numericValue;
      const tbt = lhr.audits['total-blocking-time']?.numericValue;
      const fmtScore = cat => (cat?.score != null ? Math.round(cat.score * 100) : 'n/a');
      const fmtMs = val => (typeof val === 'number' ? `${Math.round(val)}ms` : 'n/a');
      const fmtCls = val => (typeof val === 'number' ? val.toFixed(3) : 'n/a');
      console.log(
        `Lighthouse ${lhr.lighthouseVersion} ${lhr.configSettings.formFactor} ${route} ` +
        `SEO=${fmtScore(seo)} Perf=${fmtScore(perf)} A11y=${fmtScore(a11y)} ` +
        `LCP=${fmtMs(lcp)} CLS=${fmtCls(cls)} TBT=${fmtMs(tbt)}`
      );
      if (seo.score !== 1) {
        process.exitCode = 1;
        for (const { id } of seo.auditRefs) {
          const audit = lhr.audits[id];
          if (audit.score !== null && audit.score < 1) console.error(id, audit.explanation || audit.errorMessage || audit.title);
        }
      }
    }
  }
} finally {
  server.close();
  await browser?.kill();
}
