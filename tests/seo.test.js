const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('curated next steps resolve to distinct tools across the full catalog', async () => {
  const { nextSteps, selections, relatedTools } = await import('../scripts/lib/related-tools.mjs');
  const { tools } = JSON.parse(fs.readFileSync(path.join(root, 'catalog/manifest.json'), 'utf8'));
  const byId = new Map(tools.map(t => [t.id, t]));
  const pick = relatedTools(tools);
  for (const [source, targets] of [...Object.entries(nextSteps), ...Object.entries(selections)]) {
    assert.ok(byId.has(source), source);
    assert.ok(!(source in nextSteps && source in selections), source);
    assert.equal(new Set(targets).size, targets.length, source);
    for (const id of targets) assert.ok(id !== source && byId.has(id), source + ' → ' + id);
    const actual = pick(byId.get(source)).map(t => t.id);
    assert.deepEqual(actual.slice(0, targets.length), targets, source);
    assert.ok(actual.length <= 7, source);
  }
  assert.ok(!pick(byId.get('html-heading-outline')).includes(byId.get('compass')));
});

test('each README workflow can be followed using related tools', async () => {
  const { relatedTools } = await import('../scripts/lib/related-tools.mjs');
  const { tools } = JSON.parse(fs.readFileSync(path.join(root, 'catalog/manifest.json'), 'utf8'));
  const byId = new Map(tools.map(t => [t.id, t]));
  const pick = relatedTools(tools);
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const rows = readme.split('## Try a workflow')[1].split('\n## ')[0].split('\n');
  let workflows = 0;
  for (const row of rows) {
    const ids = [...row.matchAll(/\]\(https:\/\/mmt-tools\.pages\.dev\/tools\/([\w-]+)\/\)/g)].map(m => m[1]);
    if (!ids.length) continue;
    assert.ok(ids.length >= 2, row);
    for (const id of ids) assert.ok(byId.has(id), id);
    for (let i = 1; i < ids.length; i++) {
      assert.ok(pick(byId.get(ids[i - 1])).includes(byId.get(ids[i])), ids.join(' → '));
    }
    workflows++;
  }
  assert.ok(workflows >= 4);
});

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
    record: { meta, flags: '', catDir: 'text' }, siblings: [], example: { sample: text, mode: text, format: text, result: text, alternatives: [text] },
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

test('lastmod resolver parses git log accurately and omits dates cleanly when git is unavailable', async () => {
  const { collectLastMod, ISO_DATE_RE, parseGitLogDates } = await import('../scripts/lib/lastmod.mjs');

  const sampleLog = [
    'DATE:2026-12-28',
    'tools/pdf/pdf-merge/meta.json',
    'tools/suites/math.js',
    'README.md',
    '',
    'DATE:2026-12-20',
    'tools/pdf/pdf-merge/panel.js',
    'tools/pdf/pdf-split/meta.json',
    'DATE:not-a-date',
    'tools/text/words/meta.json'
  ].join('\n');

  const parsed = parseGitLogDates(sampleLog);
  assert.equal(parsed.toolDates.get('pdf-merge'), '2026-12-28');
  assert.equal(parsed.toolDates.get('pdf-split'), '2026-12-20');
  assert.equal(parsed.toolDates.get('words'), undefined);
  assert.equal(parsed.categoryDates.get('pdf'), '2026-12-28');
  assert.equal(parsed.categoryDates.get('suites'), undefined);
  assert.equal(parsed.fileDates.get('README.md'), '2026-12-28');

  if (fs.existsSync(path.join(root, '.git'))) {
    const live = collectLastMod(root);
    assert.equal(live.available, true);
    for (const route of ['/', '/categories/pdf/', '/tools/pdf-merge/', '/about/', '/benchmarks/']) {
      assert.match(live.forRoute(route), ISO_DATE_RE, `Expected ISO date for ${route}`);
    }
    assert.equal(live.forRoute('/nonexistent-route/'), null);
  }

  const tmpNoGit = fs.mkdtempSync(path.join(os.tmpdir(), 'mmt-no-git-'));
  try {
    const unavailable = collectLastMod(tmpNoGit);
    assert.equal(unavailable.available, false);
    assert.equal(unavailable.forRoute('/'), null);
    assert.equal(unavailable.forRoute('/tools/pdf-merge/'), null);
    assert.equal(unavailable.forRoute('/about/'), null);
  } finally {
    fs.rmSync(tmpNoGit, { recursive: true, force: true });
  }
});

test('homepage emits Organization JSON-LD, og:image, twitter:image, and footer links to all SITE_PAGES', async () => {
  const { renderHubHtml } = await import('../scripts/lib/html-templates.mjs');
  const { SITE_PAGES } = await import('../scripts/lib/site-pages.mjs');

  const html = renderHubHtml({
    tools: [],
    totalTools: 1151,
    baseUrl: 'https://site.example',
    sponsorUrl: 'https://github.com/nirmal-chhetri/MMT#support',
    metaCsp: "default-src 'none'"
  });

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
    .map(m => JSON.parse(m[1]));
  const website = blocks.find(b => b['@type'] === 'WebSite');
  const org = blocks.find(b => b['@type'] === 'Organization');
  assert.ok(website, 'Homepage missing WebSite JSON-LD');
  assert.ok(org, 'Homepage missing Organization JSON-LD');
  assert.equal(website.name, 'MMT Tools');
  assert.equal(website.alternateName, 'MMT');
  assert.equal(org.name, 'MMT Tools');
  assert.equal(org.alternateName, 'MMT');
  assert.equal(org.url, 'https://site.example/');
  assert.deepEqual(org.sameAs, ['https://github.com/nirmal-chhetri/MMT']);
  assert.ok(html.includes('<meta property="og:site_name" content="MMT Tools">'));

  assert.ok(html.includes('<meta property="og:image" content="https://site.example/og-card.png">'));
  assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'));
  assert.ok(html.includes('<meta name="twitter:image" content="https://site.example/og-card.png">'));
  for (const page of SITE_PAGES) {
    assert.ok(html.includes(`href=".${page.route}"`), `Homepage footer missing link to ${page.route}`);
  }
});

test('toolGuide rendering escapes markup, deduplicates siblings, and keeps title and description within limits', async () => {
  const { renderToolHtml } = await import('../scripts/lib/html-templates.mjs');
  const payload = '"><script>alert(1)</script>';
  const meta = {
    id: 'demo-tool',
    category: 'Converters',
    name: 'Kilograms to Pounds Converter Demo!',
    template: 'numbers',
    description: 'Convert kilograms to pounds with exact SI factor.',
    route: '/tools/demo-tool/'
  };
  const html = renderToolHtml({
    record: { meta, flags: 'cw', catDir: 'converters' },
    siblings: [
      { id: 'units', name: 'Unit converter' },
      { id: 'lbs-to-kg', name: 'Pounds to kilograms' }
    ],
    example: { tip: 'Enter kilograms to convert.' },
    guide: {
      sections: [
        {
          heading: `Guide ${payload}`,
          answer: `Answer ${payload}`,
          table: { headers: [`In ${payload}`, 'Out'], rows: [[`1 ${payload}`, '2.20462']] },
          links: [
            { id: 'units', label: `Units ${payload}` },
            { id: 'missing-tool', label: 'Should be filtered' }
          ]
        }
      ]
    },
    knownToolIds: new Set(['demo-tool', 'units', 'lbs-to-kg']),
    baseUrl: 'https://site.example',
    sponsorUrl: 'https://github.com/nirmal-chhetri/MMT#support',
    metaCsp: "default-src 'none'"
  });

  assert.ok(!html.includes(payload), 'Unescaped payload leaked into tool HTML');
  assert.ok(html.includes('<div class="table-wrap"><table>'));
  assert.ok(!html.includes('missing-tool'), 'Unknown tool link must be filtered when knownToolIds is provided');
  assert.equal((html.match(/href="\.\.\/\.\.\/tools\/units\/"/g) || []).length, 1, 'units link must not be duplicated between guide and siblings');
  assert.equal((html.match(/href="\.\.\/\.\.\/tools\/lbs-to-kg\/"/g) || []).length, 1, 'non-overlapping sibling must remain');
  const title = /<title>([^<]+)<\/title>/.exec(html)[1];
  const desc = /<meta name="description" content="([^"]+)">/.exec(html)[1];
  assert.ok(title.length <= 60, `Title exceeded 60 chars (${title.length}): ${title}`);
  assert.ok(desc.length <= 155, `Description exceeded 155 chars (${desc.length}): ${desc}`);
});

test('isolated build emits SITE_PAGES, IndexNow key, and opt-in AdSense assets while keeping default and preview builds ad-free', async () => {
  const { runBuild } = await import('../scripts/build.mjs');
  const { loadCspPolicy, monetizedHostedPolicy, validateHeadersContent } = await import('../scripts/lib/csp.mjs');
  const { monetizedCspExtensions } = await import('../scripts/lib/monetization.mjs');
  const { SITE_PAGES } = await import('../scripts/lib/site-pages.mjs');

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mmt-seo-optin-'));
  const copyTop = (src, dst) => {
    fs.mkdirSync(dst, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'dist' || entry.name === 'tools') continue;
      const s = path.join(src, entry.name);
      const d = path.join(dst, entry.name);
      if (entry.isDirectory()) copyTop(s, d);
      else fs.copyFileSync(s, d);
    }
  };
  const copyRecursive = (src, dst) => {
    fs.mkdirSync(dst, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      const s = path.join(src, entry.name);
      const d = path.join(dst, entry.name);
      if (entry.isDirectory()) copyRecursive(s, d);
      else fs.copyFileSync(s, d);
    }
  };

  try {
    copyTop(root, tmpRoot);
    // Copy shared tools files + first 30 tools so isolated build runs in <1s
    fs.mkdirSync(path.join(tmpRoot, 'tools'), { recursive: true });
    for (const shared of ['image-size.js', 'utilities.js', 'utilities.css']) {
      const s = path.join(root, 'tools', shared);
      if (fs.existsSync(s)) fs.copyFileSync(s, path.join(tmpRoot, 'tools', shared));
    }
    if (fs.existsSync(path.join(root, 'tools', 'suites'))) {
      copyRecursive(path.join(root, 'tools', 'suites'), path.join(tmpRoot, 'tools', 'suites'));
    }
    const liveManifest = JSON.parse(fs.readFileSync(path.join(root, 'catalog', 'manifest.json'), 'utf8'));
    for (const t of liveManifest.tools.filter(t => t.rank <= 30)) {
      const relDir = path.dirname(t.module);
      copyRecursive(path.resolve(root, relDir), path.resolve(tmpRoot, relDir));
    }

    const dist = path.join(tmpRoot, 'dist');

    // 1. Default production build with IndexNow key (no monetization)
    const defaultSummary = runBuild(tmpRoot, {
      baseUrl: 'https://tools.example',
      indexNowKey: 'mmt-test-indexnow-key-1234'
    });
    assert.equal(defaultSummary.monetized, false);
    assert.equal(defaultSummary.sitePageCount, SITE_PAGES.length);
    assert.equal(defaultSummary.indexNowKey, 'mmt-test-indexnow-key-1234');
    assert.equal(fs.readFileSync(path.join(dist, 'mmt-test-indexnow-key-1234.txt'), 'utf8'), 'mmt-test-indexnow-key-1234\n');
    assert.equal(fs.existsSync(path.join(dist, 'og-card.png')), true);
    const llmsTxt = fs.readFileSync(path.join(dist, 'llms.txt'), 'utf8');
    assert.ok(llmsTxt.startsWith('# MMT Tools'), 'llms.txt must start with # MMT Tools');
    assert.ok(llmsTxt.includes('https://tools.example/'), 'llms.txt must use configured baseUrl');
    assert.ok(!llmsTxt.includes('.invalid'), 'llms.txt must not leak .invalid on configured build');
    for (const cat of liveManifest.categories) {
      const slug = cat === 'Security & Crypto' ? 'security' : cat === 'Time & Date' ? 'time' : cat === 'Data & Web' ? 'data' : cat.toLowerCase();
      assert.ok(llmsTxt.includes(`https://tools.example/categories/${slug}/`), `llms.txt missing category ${slug}`);
    }
    assert.ok(llmsTxt.includes('https://tools.example/tools/json/'), 'llms.txt missing flagship tool link');
    assert.equal(fs.existsSync(path.join(dist, 'ads.txt')), false);
    assert.equal(fs.existsSync(path.join(dist, 'ads.js')), false);
    for (const page of SITE_PAGES) {
      assert.equal(fs.existsSync(path.join(dist, page.slug, 'index.html')), true);
    }
    const defaultPrivacy = fs.readFileSync(path.join(dist, 'privacy', 'index.html'), 'utf8');
    assert.match(defaultPrivacy, /zero advertisements/i);
    assert.ok(!defaultPrivacy.includes('ad-slot'));
    const defaultBenchmarks = fs.readFileSync(path.join(dist, 'benchmarks', 'index.html'), 'utf8');
    assert.match(defaultBenchmarks, /30 tools across 9 categories/);
    const defaultSitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
    assert.ok(!defaultSitemap.includes('<lastmod>'), 'Temp dir without .git must omit <lastmod>');
    for (const page of SITE_PAGES) {
      assert.ok(defaultSitemap.includes(`<loc>https://tools.example${page.route}</loc>`));
    }

    // 2. Opt-in monetized build on verified public origin
    const pubId = 'pub-1234567890123456';
    const cmpUrl = 'https://cmp.example/tcf.js';
    const review = { baseUrl: 'https://tools.example', adsensePubId: pubId };
    const homepage = () => fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
    assert.doesNotMatch(homepage(), /google-adsense-account/);
    assert.equal(runBuild(tmpRoot, { baseUrl: 'https://mmt-tools.pages.dev' }).monetized, false);
    const seller = fs.readFileSync(path.join(dist, 'ads.txt'), 'utf8').split(', ')[1];
    assert.match(seller, /^pub-\d{16}$/);
    assert.ok(homepage().split('</head>')[0].includes(`name="google-adsense-account" content="ca-${seller}"`));
    assert.doesNotMatch(homepage(), /adsbygoogle|ads\.js|googlesyndication/);
    assert.ok(!fs.existsSync(path.join(dist, 'ads.js')));
    assert.equal(runBuild(tmpRoot, review).monetized, false);
    assert.ok(homepage().includes(`name="google-adsense-account" content="ca-${pubId}"`));
    assert.ok(fs.existsSync(path.join(dist, 'ads.txt')));
    assert.ok(!fs.existsSync(path.join(dist, 'ads.js')));
    assert.throws(() => runBuild(tmpRoot, { ...review, adsenseSlot: '1234567890' }), /CMP script/);
    assert.throws(() => runBuild(tmpRoot, { ...review, adsenseSlot: 'bad', cmpScriptUrl: cmpUrl }), /10-digit/);
    const monSummary = runBuild(tmpRoot, {
      baseUrl: 'https://tools.example',
      adsensePubId: `ca-${pubId}`,
      adsenseSlot: '1234567890',
      cmpScriptUrl: cmpUrl
    });
    assert.equal(monSummary.monetized, true);
    assert.equal(
      fs.readFileSync(path.join(dist, 'ads.txt'), 'utf8'),
      `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`
    );
    assert.equal(fs.existsSync(path.join(dist, 'ads.js')), true);
    const directoryCss = fs.readFileSync(path.join(dist, 'directory.css'), 'utf8');
    assert.ok(directoryCss.includes('.ad-slot'));
    assert.ok(!directoryCss.includes('.numbers-workspace'));
    assert.ok(fs.readFileSync(path.join(dist, 'styles.css'), 'utf8').includes('.numbers-workspace'));

    const headersText = fs.readFileSync(path.join(dist, '_headers'), 'utf8');
    const monPolicy = monetizedHostedPolicy(loadCspPolicy(tmpRoot), 'https://tools.example', monetizedCspExtensions(pubId, cmpUrl));
    assert.deepEqual(validateHeadersContent(headersText, monPolicy), []);
    assert.ok(headersText.includes('https://pagead2.googlesyndication.com'));
    assert.ok(headersText.includes('https://cmp.example'));
    assert.ok(!headersText.includes("'unsafe-inline'"));

    const monToolHtml = fs.readFileSync(path.join(dist, 'tools', 'json', 'index.html'), 'utf8');
    assert.doesNotMatch(monToolHtml, /ad-slot|ads\.js|cmp\.example|googlesyndication/);
    for (const page of ['index.html', 'categories/text/index.html']) {
      const html = fs.readFileSync(path.join(dist, page), 'utf8');
      assert.ok(html.includes('data-ad-unit="1234567890"'));
      assert.ok(html.includes('data-ad-client="ca-pub-1234567890123456"'));
      assert.ok(html.includes('src="' + cmpUrl + '"'));
    }

    for (const page of SITE_PAGES) {
      const pageHtml = fs.readFileSync(path.join(dist, page.slug, 'index.html'), 'utf8');
      assert.ok(!pageHtml.includes('class="ad-slot"'), `Ad slot leaked onto excluded route ${page.route}`);
      assert.ok(!pageHtml.includes('ads.js'), `ads.js leaked onto excluded route ${page.route}`);
      assert.doesNotMatch(pageHtml, /cmp\.example|googlesyndication/);
    }
    const monPrivacy = fs.readFileSync(path.join(dist, 'privacy', 'index.html'), 'utf8');
    assert.ok(monPrivacy.includes(pubId));
    assert.match(monPrivacy, /Global Privacy Control/);

    // 3. Preview (.invalid) origin ignores monetization and IndexNow key
    const previewSummary = runBuild(tmpRoot, {
      baseUrl: 'https://mmt.invalid',
      indexNowKey: 'mmt-test-indexnow-key-1234',
      adsensePubId: pubId,
      adsenseSlot: '1234567890',
      cmpScriptUrl: cmpUrl
    });
    assert.equal(previewSummary.monetized, false);
    assert.equal(previewSummary.indexNowKey, null);
    assert.equal(fs.existsSync(path.join(dist, 'ads.txt')), false);
    assert.doesNotMatch(homepage(), /google-adsense-account/);
    assert.equal(fs.existsSync(path.join(dist, 'ads.js')), false);
    assert.equal(fs.existsSync(path.join(dist, 'mmt-test-indexnow-key-1234.txt')), false);
    assert.ok(!fs.readFileSync(path.join(dist, 'tools', 'json', 'index.html'), 'utf8').includes('ad-slot'));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
