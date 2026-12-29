const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('hosted CSP permits only the configured robots path and leaves disk policy intact', async () => {
  const { loadCspPolicy, hostedPolicy, generateHeadersContent, validateHeadersContent } = await import('../scripts/lib/csp.mjs');
  const original = loadCspPolicy(root);
  const endpoint = 'https://tools.example/robots.txt';
  const hosted = hostedPolicy(original, 'https://tools.example/subfolder/');
  assert.deepEqual(hosted.baselineMetaPolicy.directives['connect-src'], [endpoint]);
  assert.deepEqual(original.baselineMetaPolicy.directives['connect-src'], ["'none'"]);
  assert.equal(hostedPolicy(original, 'https://mmt.invalid'), original);
  const headers = generateHeadersContent(hosted);
  assert.deepEqual(validateHeadersContent(headers, hosted), []);
  for (const invalid of ["'self'", '*', 'https://tools.example/', 'https://different.example/robots.txt']) {
    assert.ok(validateHeadersContent(headers.replace(endpoint, invalid), hosted).length);
  }
  assert.throws(() => hostedPolicy(original, 'https://*.example/'));
});

test('build rejects ambiguous canonical URLs', async () => {
  const { parseBuildArgs } = await import('../scripts/build.mjs');
  for (const url of ['https://site.example/?ref=other', 'https://site.example/#/', 'https://*.example']) {
    assert.throws(() => parseBuildArgs(['--base-url', url]));
  }
});

test('the homepage escapes optional Google verification and omits it on previews', async () => {
  const { renderHubHtml } = await import('../scripts/lib/html-templates.mjs');
  const hub = { tools: [], baseUrl: 'https://site.example', sponsorUrl: '#', metaCsp: '' };
  const tag = 'google-site-verification';
  assert.ok(!renderHubHtml(hub).includes(tag));
  const configured = { ...hub, googleVerification: 'example_Token-1' };
  const head = renderHubHtml(configured).split('</head>')[0];
  assert.ok(head.includes(`<meta name="${tag}" content="example_Token-1">`));
  assert.ok(!renderHubHtml({ ...configured, baseUrl: 'https://mmt.invalid' }).includes(tag));
  assert.ok(renderHubHtml({ ...hub, googleVerification: '"><img>' }).includes('&quot;&gt;&lt;img&gt;'));
});

test('tool metadata, sample text and breadcrumb values cannot create markup', async () => {
  const { renderToolHtml } = await import('../scripts/lib/html-templates.mjs');
  const text = '</script><img src=x onerror=alert(1)>';
  const meta = {
    id: 'example', category: 'Text', name: text, template: 'text', description: text, route: '/tools/example/'
  };
  const html = renderToolHtml({
    record: { meta, flags: '', catDir: 'text' }, siblings: [], example: { sample: text, mode: text, result: text, alternatives: [text] },
    baseUrl: 'https://site.example', sponsorUrl: 'https://site.example/about', metaCsp: "default-src 'none'"
  });
  assert.ok(!html.includes(text));
  assert.match(html, /<pre>&lt;\/script&gt;&lt;img/);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)];
  assert.equal(blocks.length, 2);
  assert.equal(JSON.parse(blocks[1][1]).itemListElement.at(-1).name, text);
  assert.ok(!html.includes('noindex'));
});

test('checkout examples are read as data without importing tool modules', async () => {
  const { toolExample } = await import('../scripts/lib/tool-examples.mjs');
  const metaPath = path.join(root, 'tools/converters/bytes-to-bits/meta.json');
  const example = toolExample({ metaPath, hasCore: true, meta: JSON.parse(fs.readFileSync(metaPath)) });
  assert.equal(example.mode, 'Auto (B default)');
  assert.equal(example.sample, '32 B');
  assert.match(example.result, /256 b/);
});

test('published worked results agree with the current tools and presets', async () => {
  const { collectExamples } = await import('../scripts/generate-examples.mjs');
  const saved = JSON.parse(fs.readFileSync(path.join(root,'scripts/lib/worked-examples.json'), 'utf8'));
  const actual = collectExamples();
  assert.deepEqual(Object.keys(saved).sort(), Object.keys(actual).sort());
  for (const id of Object.keys(saved)) {
    assert.deepEqual(saved[id], actual[id], id + ' needs a review and node scripts/generate-examples.mjs');
  }
});
