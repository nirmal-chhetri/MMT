const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const ROOT_DIR = path.resolve(__dirname, '..');
const CSP_POLICY_PATH = path.join(ROOT_DIR, 'docs', 'contracts', 'csp-policy.json');
const OG_CARD_PATH = path.join(ROOT_DIR, 'og-card.png');

function stripTagsToWords(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  return (c ^ 0xffffffff) >>> 0;
}

test('normalizeAdsensePubId and normalizeCmpScriptUrl validate strictly and default to null', async () => {
  const { normalizeAdsensePubId, normalizeCmpScriptUrl } = await import('../scripts/lib/monetization.mjs');

  assert.equal(normalizeAdsensePubId(null), null);
  assert.equal(normalizeAdsensePubId(undefined), null);
  assert.equal(normalizeAdsensePubId(''), null);
  assert.equal(normalizeAdsensePubId('   '), null);
  assert.equal(normalizeAdsensePubId('pub-1234567890123456'), 'pub-1234567890123456');
  assert.equal(normalizeAdsensePubId('ca-pub-1234567890123456'), 'pub-1234567890123456');
  assert.equal(normalizeAdsensePubId('  ca-pub-0000111122223333  '), 'pub-0000111122223333');

  for (const bad of [
    'pub-12345',
    'pub-12345678901234567',
    'pub-123456789012345a',
    'ca-1234567890123456',
    'pub-1234567890123456\nInjected',
    123456
  ]) {
    assert.throws(() => normalizeAdsensePubId(bad), /Invalid AdSense publisher ID/);
  }

  assert.equal(normalizeCmpScriptUrl(null), null);
  assert.equal(normalizeCmpScriptUrl(undefined), null);
  assert.equal(normalizeCmpScriptUrl(''), null);
  assert.equal(normalizeCmpScriptUrl('   '), null);
  assert.equal(
    normalizeCmpScriptUrl('https://fundingchoicesmessages.google.com/i/pub-1234567890123456?ers=1'),
    'https://fundingchoicesmessages.google.com/i/pub-1234567890123456?ers=1'
  );

  for (const badUrl of [
    'http://cmp.example/loader.js',
    'javascript:alert(1)',
    'https://user:pass@cmp.example/loader.js',
    'https://cmp.example/a b.js',
    'https://cmp.example/loader.js\n',
    'https://*.cmp.example/loader.js',
    'not-a-url'
  ]) {
    assert.throws(() => normalizeCmpScriptUrl(badUrl), /Invalid CMP script URL/);
  }
});

test('adsTxtContent emits exact IAB Google AdSense line and rejects missing IDs', async () => {
  const { adsTxtContent } = await import('../scripts/lib/monetization.mjs');

  assert.equal(
    adsTxtContent('ca-pub-1234567890123456'),
    'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n'
  );
  assert.equal(
    adsTxtContent('pub-9876543210987654'),
    'google.com, pub-9876543210987654, DIRECT, f08c47fec0942fa0\n'
  );
  assert.throws(() => adsTxtContent(null), /without a valid AdSense publisher ID/);
  assert.throws(() => adsTxtContent(''), /without a valid AdSense publisher ID/);
});

test('renderAdHeadSnippet and renderAdSlotHtml stay empty by default, exclude SITE_PAGES, and avoid inline scripts', async () => {
  const {
    EXCLUDED_AD_ROUTES,
    renderAdHeadSnippet,
    renderAdSlotHtml
  } = await import('../scripts/lib/monetization.mjs');
  const { SITE_PAGES } = await import('../scripts/lib/site-pages.mjs');

  assert.equal(renderAdHeadSnippet({ pubId: null, assetPrefix: '../../' }), '');
  assert.equal(renderAdHeadSnippet({ pubId: '', assetPrefix: '../../' }), '');
  assert.equal(renderAdSlotHtml({ pubId: null, slotId: '1234567890', route: '/tools/json/' }), '');
  assert.equal(renderAdSlotHtml({ pubId: '', slotId: '1234567890', route: '/tools/json/' }), '');

  const pubId = 'ca-pub-1234567890123456';
  const headNoCmp = renderAdHeadSnippet({ pubId, assetPrefix: '../..' });
  assert.equal(headNoCmp, '<script defer src="../../ads.js" data-ad-client="ca-pub-1234567890123456"></script>');

  const headWithCmp = renderAdHeadSnippet({
    pubId,
    cmpScriptUrl: 'https://cmp.example/tcf.js?site=mmt&v=2',
    assetPrefix: './'
  });
  assert.match(headWithCmp, /^<script defer src="https:\/\/cmp\.example\/tcf\.js\?site=mmt&amp;v=2"><\/script>\n<script defer src="\.\/ads\.js" data-ad-client="ca-pub-1234567890123456"><\/script>$/);

  // Ensure every emitted <script> has an external src attribute (zero inline scripts)
  for (const snippet of [headNoCmp, headWithCmp]) {
    const scripts = [...snippet.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    assert.ok(scripts.length >= 1);
    for (const [, attrs, body] of scripts) {
      assert.match(attrs, /\bsrc="[^"]+"/);
      assert.equal(body.trim(), '', 'Ad head snippet must never emit inline script bodies');
    }
  }

  // Every SITE_PAGES route and every EXCLUDED_AD_ROUTES entry must be excluded
  for (const page of SITE_PAGES) {
    assert.ok(EXCLUDED_AD_ROUTES.has(page.route), `EXCLUDED_AD_ROUTES missing ${page.route}`);
    assert.equal(renderAdSlotHtml({ pubId, slotId: '1111222233', route: page.route }), '');
    assert.equal(renderAdSlotHtml({ pubId, slotId: '1111222233', route: page.route.slice(0, -1) }), '');
    assert.equal(renderAdHeadSnippet({ pubId, assetPrefix: '../', route: page.route }), '');
  }

  const slot = renderAdSlotHtml({ pubId, slotId: '1234567890', route: '/tools/json/' });
  assert.equal(
    slot,
    '<aside class="ad-slot" aria-label="Advertisement" data-ad-slot="1234567890"><span class="ad-label">Advertisement</span><div class="ad-frame" data-ad-unit="1234567890"></div></aside>'
  );
  assert.ok(!slot.includes('data-ad-format="auto"'), 'Must not include responsive auto-format CLS override');
  assert.ok(!slot.includes('data-full-width-responsive'), 'Must not include full-width-responsive CLS override');

  const escapedSlot = renderAdSlotHtml({ pubId, slotId: '"><img src=x>', route: '/tools/json/' });
  assert.ok(!escapedSlot.includes('<img'), 'slotId must be HTML-escaped');
  assert.ok(escapedSlot.includes('&quot;&gt;&lt;img src=x&gt;'));
});

test('monetizedCspExtensions lists exact HTTPS origins only and forbids unsafe tokens or wildcards', async () => {
  const { monetizedCspExtensions } = await import('../scripts/lib/monetization.mjs');
  const policy = JSON.parse(fs.readFileSync(CSP_POLICY_PATH, 'utf8'));
  const forbidden = new Set(policy.invariants.forbiddenTokens);

  assert.deepEqual(monetizedCspExtensions(null), {
    scriptSrc: [],
    frameSrc: [],
    imgSrc: [],
    connectSrc: [],
    styleSrc: []
  });

  const ext = monetizedCspExtensions('pub-1234567890123456', 'https://consent.example/tcf/v2.js');
  assert.deepEqual(Object.keys(ext).sort(), ['connectSrc', 'frameSrc', 'imgSrc', 'scriptSrc', 'styleSrc']);

  for (const [key, origins] of Object.entries(ext)) {
    assert.ok(Array.isArray(origins) && origins.length > 0, `${key} should list explicit origins`);
    assert.equal(new Set(origins).size, origins.length, `${key} must not contain duplicate origins`);
    assert.ok(origins.includes('https://consent.example'), `${key} must include custom CMP origin`);
    for (const origin of origins) {
      assert.equal(forbidden.has(origin), false, `Forbidden CSP token "${origin}" in ${key}`);
      assert.ok(!origin.includes('*'), `Wildcard origin "${origin}" forbidden in ${key}`);
      assert.ok(!origin.includes("'unsafe-"), `Unsafe directive token "${origin}" forbidden in ${key}`);
      const parsed = new URL(origin);
      assert.equal(parsed.protocol, 'https:');
      assert.equal(origin, parsed.origin, `Origin "${origin}" must be scheme+host only`);
    }
  }

  // Deduplicates when CMP uses Google Funding Choices
  const fcExt = monetizedCspExtensions(
    'pub-1234567890123456',
    'https://fundingchoicesmessages.google.com/i/pub-1234567890123456?ers=1'
  );
  for (const origins of Object.values(fcExt)) {
    assert.equal(new Set(origins).size, origins.length);
  }
});

test('ADS_LOADER_JS passes privacy/XSS static checks and lazy-loads only after consent and viewport intersection', async () => {
  const { ADS_LOADER_JS } = await import('../scripts/lib/monetization.mjs');
  const { stripJsComments } = await import('../scripts/validate-catalog.mjs');

  assert.equal(typeof ADS_LOADER_JS, 'string');
  assert.ok(ADS_LOADER_JS.length > 200 && ADS_LOADER_JS.length < 6000);
  assert.match(ADS_LOADER_JS, /IntersectionObserver/);
  assert.match(ADS_LOADER_JS, /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/);
  assert.match(ADS_LOADER_JS, /__tcfapi/);

  const stripped = stripJsComments(ADS_LOADER_JS);
  for (const bad of [
    /\beval\s*\(/,
    /\bnew\s+Function\s*\(/,
    /\.innerHTML\b/,
    /\.outerHTML\b/,
    /\.insertAdjacentHTML\b/,
    /document\s*\.\s*write\b/,
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/
  ]) {
    assert.equal(bad.test(stripped), false, `ADS_LOADER_JS must not match ${bad}`);
  }

  // Behavioral simulation 1: file:// protocol must no-op completely
  let appendedFile = false;
  vm.runInNewContext(ADS_LOADER_JS, {
    window: { location: { protocol: 'file:' } },
    document: {
      currentScript: { getAttribute: () => 'ca-pub-1234567890123456' },
      querySelectorAll: () => [{ dataset: {} }],
      head: { appendChild: () => { appendedFile = true; } }
    },
    navigator: { onLine: true }
  });
  assert.equal(appendedFile, false, 'ADS_LOADER_JS must no-op on file://');

  // Behavioral simulation 2: waits for __tcfapi + IntersectionObserver before appending adsbygoogle.js
  const appendedScripts = [];
  const frameChildren = [];
  let tcfCb = null;
  let removedListenerId = null;
  let ioCb = null;
  let observedEl = null;

  const fakeFrame = {
    getAttribute: name => (name === 'data-ad-unit' ? '1234567890' : null),
    appendChild: el => frameChildren.push(el)
  };
  const fakeSlot = {
    dataset: {},
    querySelector: sel => (sel === '.ad-frame' ? fakeFrame : null)
  };

  const sandbox = {
    window: {
      location: { protocol: 'https:' },
      __tcfapi: (cmd, _ver, cb, listenerId) => {
        if (cmd === 'addEventListener') tcfCb = cb;
        if (cmd === 'removeEventListener') removedListenerId = listenerId;
      },
      IntersectionObserver: class {
        constructor(cb) { ioCb = cb; }
        observe(el) { observedEl = el; }
        unobserve() {}
      }
    },
    document: {
      currentScript: { getAttribute: () => 'ca-pub-1234567890123456' },
      querySelectorAll: () => [fakeSlot],
      createElement: tag => {
        const attrs = {};
        return {
          tag,
          attrs,
          setAttribute(k, v) { attrs[k] = v; }
        };
      },
      head: {
        appendChild: el => appendedScripts.push(el)
      }
    },
    navigator: { onLine: true }
  };

  vm.runInNewContext(ADS_LOADER_JS, sandbox);
  assert.equal(typeof tcfCb, 'function', 'Should register TCF v2 listener first');
  assert.equal(observedEl, null, 'Must not observe or load ads before consent settles');
  assert.equal(appendedScripts.length, 0);

  // Consent settles -> observer attaches, still no network script until slot enters viewport
  const denied = { gdprApplies: true, eventStatus: 'tcloaded', listenerId: 7 };
  tcfCb(denied, true);
  assert.equal(observedEl, null);
  tcfCb({ ...denied, purpose: { consents: { 1: true } }, vendor: { consents: { 755: true } } }, true);
  assert.equal(removedListenerId, null);
  tcfCb(denied, true);
  ioCb([{ isIntersecting: true, target: fakeSlot }]);
  assert.equal(appendedScripts.length, 0);
  tcfCb({ gdprApplies: false }, true);
  assert.equal(observedEl, fakeSlot);
  assert.equal(appendedScripts.length, 0);

  // Slot intersects viewport -> creates <ins class="adsbygoogle"> and loads adsbygoogle.js
  ioCb([{ isIntersecting: true, target: fakeSlot }]);
  assert.equal(frameChildren.length, 1);
  assert.equal(frameChildren[0].tag, 'ins');
  assert.equal(frameChildren[0].attrs['data-ad-client'], 'ca-pub-1234567890123456');
  assert.equal(frameChildren[0].attrs['data-ad-slot'], '1234567890');
  assert.equal(appendedScripts.length, 1);
  assert.equal(
    appendedScripts[0].src,
    'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456'
  );
  // Trigger script onload -> queues adsbygoogle.push({})
  appendedScripts[0].onload();
  assert.equal(sandbox.window.adsbygoogle.length, 1);
});

test('renderSitePageHtml renders all 6 SITE_PAGES with valid SEO metadata, JSON-LD, no ads, and escaped inputs', async () => {
  const { SITE_PAGES, renderSitePageHtml } = await import('../scripts/lib/site-pages.mjs');

  assert.deepEqual(
    SITE_PAGES.map(p => [p.slug, p.route, p.schemaType]),
    [
      ['about', '/about/', 'AboutPage'],
      ['privacy', '/privacy/', 'WebPage'],
      ['contact', '/contact/', 'ContactPage'],
      ['editorial-policy', '/editorial-policy/', 'WebPage'],
      ['terms', '/terms/', 'WebPage'],
      ['benchmarks', '/benchmarks/', 'TechArticle']
    ]
  );

  assert.throws(() => renderSitePageHtml({ slug: 'nonexistent' }), /Unknown site page slug/);

  const baseUrl = 'https://tools.example';
  const metaCsp = "default-src 'none'; script-src 'self'; connect-src https://tools.example/robots.txt";
  const sampleStats = {
    totalTools: 1151,
    routeCount: 1167,
    tierCount: 8,
    stylesBytes: 19200,
    iconsBytes: 3008,
    maxJsBytes: 40819,
    maxJsRoute: '/tools/regex/',
    maxTotalBytes: 100973,
    maxTotalRoute: '/categories/calculators/',
    pdfEditWorkerBytes: 469817,
    pdfRenderWorkerBytes: 2134855,
    categories: [
      { name: 'Text', slug: 'text', count: 142 },
      { name: 'Developer', slug: 'developer', count: 124 },
      { name: 'Images', slug: 'images', count: 32 },
      { name: 'Converters', slug: 'converters', count: 247 },
      { name: 'Calculators', slug: 'calculators', count: 252 },
      { name: 'Security & Crypto', slug: 'security', count: 60 },
      { name: 'Time & Date', slug: 'time', count: 65 },
      { name: 'Data & Web', slug: 'data', count: 150 },
      { name: 'PDF', slug: 'pdf', count: 79 }
    ]
  };

  const titles = new Set();
  const descriptions = new Set();

  for (const page of SITE_PAGES) {
    const html = renderSitePageHtml({
      slug: page.slug,
      baseUrl,
      sponsorUrl: 'https://github.com/nirmal-chhetri/MMT#support',
      metaCsp,
      ogImageUrl: `${baseUrl}/og-card.png`,
      monetization: { pubId: 'pub-1234567890123456' }, // Even when passed, SITE_PAGES must NEVER emit ads!
      stats: sampleStats
    });

    assert.ok(html.includes(`content="${metaCsp}"`), `${page.slug}: missing meta CSP`);
    assert.ok(html.includes('<meta name="referrer" content="no-referrer">'));
    assert.ok(!html.includes('noindex'), `${page.slug}: public URL must not emit noindex`);

    const titleMatch = /<title>([^<]+)<\/title>/.exec(html);
    assert.ok(titleMatch, `${page.slug}: missing title`);
    assert.ok(titleMatch[1].length <= 60, `${page.slug}: title exceeds 60 chars (${titleMatch[1].length})`);
    assert.equal(titles.has(titleMatch[1]), false, `${page.slug}: duplicate title`);
    titles.add(titleMatch[1]);

    const descMatch = /<meta name="description" content="([^"]+)">/.exec(html);
    assert.ok(descMatch, `${page.slug}: missing description`);
    assert.ok(
      descMatch[1].length >= 90 && descMatch[1].length <= 155,
      `${page.slug}: description length ${descMatch[1].length} outside 90..155`
    );
    assert.equal(descriptions.has(descMatch[1]), false, `${page.slug}: duplicate description`);
    descriptions.add(descMatch[1]);

    const expectedUrl = `${baseUrl}${page.route}`;
    assert.ok(html.includes(`<link rel="canonical" href="${expectedUrl}">`));
    assert.ok(html.includes(`<meta property="og:image" content="${baseUrl}/og-card.png">`));
    assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'));

    // Single plain-text H1
    const h1s = [...html.matchAll(/<h1\b[^>]*>([^<]+)<\/h1>/g)];
    assert.equal(h1s.length, 1, `${page.slug}: expected exactly one plain-text <h1>`);

    // Valid JSON-LD blocks: Page schema + BreadcrumbList
    const ldBlocks = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(m => JSON.parse(m[1]));
    assert.equal(ldBlocks.length, 2, `${page.slug}: expected 2 JSON-LD blocks`);
    assert.equal(ldBlocks[0]['@context'], 'https://schema.org');
    assert.equal(ldBlocks[0]['@type'], page.schemaType);
    assert.equal(ldBlocks[0].url, expectedUrl);
    assert.equal(ldBlocks[1]['@type'], 'BreadcrumbList');
    assert.deepEqual(
      ldBlocks[1].itemListElement.map(e => [e.position, e.item]),
      [[1, `${baseUrl}/`], [2, expectedUrl]]
    );

    // Substantive content without placeholder text
    const mainMatch = /<main\b[^>]*>([\s\S]*?)<\/main>/.exec(html);
    assert.ok(mainMatch, `${page.slug}: missing <main>`);
    const words = stripTagsToWords(mainMatch[1]);
    assert.ok(words.length >= 220 && words.length <= 650, `${page.slug}: word count ${words.length} out of bounds`);
    assert.ok(!/lorem ipsum/i.test(mainMatch[1]), `${page.slug}: must not contain lorem ipsum`);

    // Never emit ad slots or ad loader scripts on trust/benchmark pages
    assert.ok(!html.includes('ad-slot'), `${page.slug}: must never contain .ad-slot`);
    assert.ok(!html.includes('ads.js'), `${page.slug}: must never load ads.js`);
    assert.ok(!html.includes('adsbygoogle'), `${page.slug}: must never reference adsbygoogle`);

    // Preview build must emit noindex
    const previewHtml = renderSitePageHtml({ slug: page.slug, baseUrl: 'https://mmt.invalid', metaCsp });
    assert.ok(previewHtml.includes('<meta name="robots" content="noindex">'));
  }

  // XSS escaping test on sponsorUrl / ogImageUrl
  const xssHtml = renderSitePageHtml({
    slug: 'about',
    baseUrl,
    sponsorUrl: 'https://tools.example/"><script>alert(1)</script>',
    ogImageUrl: 'https://tools.example/og.png"><img src=x>',
    metaCsp
  });
  assert.ok(!xssHtml.includes('<script>alert(1)</script>'));
  assert.ok(!xssHtml.includes('<img src=x>'));

  // Dynamic /privacy/ disclosure: ad-free vs monetized
  const adFreePrivacy = renderSitePageHtml({ slug: 'privacy', baseUrl, metaCsp, monetization: null });
  assert.match(adFreePrivacy, /zero advertisements/i);
  assert.match(adFreePrivacy, /zero tracking cookies/i);
  assert.match(adFreePrivacy, /zero third-party network requests/i);
  assert.ok(!adFreePrivacy.includes('Google AdSense'));

  const monetizedPrivacy = renderSitePageHtml({
    slug: 'privacy',
    baseUrl,
    metaCsp,
    monetization: { pubId: 'ca-pub-1234567890123456', cmpScriptUrl: 'https://cmp.example/tcf.js' }
  });
  assert.match(monetizedPrivacy, /Google AdSense/);
  assert.match(monetizedPrivacy, /pub-1234567890123456/);
  assert.match(monetizedPrivacy, /Global Privacy Control/);
  assert.match(monetizedPrivacy, /Tool pages load neither advertising nor consent scripts/);
  assert.match(monetizedPrivacy, /locally in your browser/i);

  // /benchmarks/ renders exact provided stats without fabricating missing ones
  const benchWithStats = renderSitePageHtml({ slug: 'benchmarks', baseUrl, metaCsp, stats: sampleStats });
  assert.ok(benchWithStats.includes('1,151 tools across 9 categories'));
  assert.ok(benchWithStats.includes('40,819 B'));
  assert.ok(benchWithStats.includes('/tools/regex/'));
  assert.ok(benchWithStats.includes('100,973 B'));
  assert.ok(benchWithStats.includes('469,817 B'));
  assert.ok(benchWithStats.includes('2,134,855 B'));
  assert.ok(benchWithStats.includes('252'));
  assert.ok(benchWithStats.includes('../categories/calculators/'));

  const benchNoStats = renderSitePageHtml({ slug: 'benchmarks', baseUrl, metaCsp, stats: null });
  assert.ok(benchNoStats.includes('Verified via validate-catalog.mjs'));
  assert.ok(!benchNoStats.includes('40,819'));
  assert.ok(!benchNoStats.includes('469,817'));
  assert.ok(!benchNoStats.includes('2,134,855'));
});

test('notify-indexnow.mjs validates keys/hosts, chunks batches <= 10000, supports dry-run and CLI', async () => {
  const {
    MAX_URLS_PER_BATCH,
    normalizeIndexNowKey,
    chunkUrls,
    buildIndexNowPayload,
    submitIndexNow
  } = await import('../scripts/notify-indexnow.mjs');

  assert.equal(MAX_URLS_PER_BATCH, 10000);
  assert.equal(normalizeIndexNowKey('mmt-indexnow-key-2026'), 'mmt-indexnow-key-2026');
  assert.throws(() => normalizeIndexNowKey('short'), /8 to 128/);
  assert.throws(() => normalizeIndexNowKey('bad key with spaces'), /whitespace/);
  assert.throws(() => normalizeIndexNowKey('bad_key_underscore'), /ASCII letters, digits, or hyphens/);

  const bigList = Array.from({ length: 25001 }, (_, i) => `https://tools.example/tools/t-${i}/`);
  const chunks = chunkUrls(bigList);
  assert.equal(chunks.length, 3);
  assert.deepEqual(chunks.map(c => c.length), [10000, 10000, 5001]);
  assert.deepEqual(chunkUrls([]), []);
  assert.throws(() => chunkUrls(bigList, 0));
  assert.throws(() => chunkUrls(bigList, 10001));

  // Rejects .invalid preview host, http://, and mixed hosts
  assert.throws(
    () => buildIndexNowPayload({ key: 'abcdef123456', urlList: ['https://mmt.invalid/'] }),
    /reserved preview host/
  );
  assert.throws(
    () => buildIndexNowPayload({ key: 'abcdef123456', urlList: ['http://tools.example/'] }),
    /protocol must be https:/
  );
  assert.throws(
    () => buildIndexNowPayload({
      key: 'abcdef123456',
      urlList: ['https://tools.example/', 'https://other.example/tools/json/']
    }),
    /does not match expected host/
  );

  // Deduplicates URLs and sets default keyLocation
  const payload = buildIndexNowPayload({
    key: 'abcdef123456',
    urlList: ['https://tools.example/', 'https://tools.example/tools/json/', 'https://tools.example/']
  });
  assert.deepEqual(payload, {
    host: 'tools.example',
    key: 'abcdef123456',
    keyLocation: 'https://tools.example/abcdef123456.txt',
    urlList: ['https://tools.example/', 'https://tools.example/tools/json/']
  });

  // dryRun makes zero network calls
  let fetchCalled = 0;
  const dryResult = await submitIndexNow({
    key: 'abcdef123456',
    urlList: ['https://tools.example/', 'https://tools.example/about/', 'https://tools.example/privacy/'],
    maxPerBatch: 2,
    dryRun: true,
    fetchImpl: async () => { fetchCalled++; return { status: 200 }; }
  });
  assert.equal(fetchCalled, 0, 'dryRun must not call fetch');
  assert.equal(dryResult.dryRun, true);
  assert.equal(dryResult.totalUrls, 3);
  assert.equal(dryResult.batchCount, 2);
  assert.equal(dryResult.batches[0].urlList.length, 2);
  assert.equal(dryResult.batches[1].urlList.length, 1);

  // Live submit with mock fetch posts batched JSON payloads
  const posted = [];
  const liveResult = await submitIndexNow({
    key: 'abcdef123456',
    urlList: ['https://tools.example/', 'https://tools.example/about/', 'https://tools.example/privacy/'],
    maxPerBatch: 2,
    dryRun: false,
    fetchImpl: async (url, opts) => {
      posted.push({ url, method: opts.method, body: JSON.parse(opts.body) });
      return { status: 202, text: async () => '' };
    }
  });
  assert.equal(liveResult.dryRun, false);
  assert.equal(liveResult.batchCount, 2);
  assert.equal(posted.length, 2);
  assert.equal(posted[0].method, 'POST');
  assert.equal(posted[0].body.urlList.length, 2);
  assert.equal(posted[1].body.urlList.length, 1);

  // Rejects HTTP error from IndexNow endpoint
  await assert.rejects(
    () => submitIndexNow({
      key: 'abcdef123456',
      urlList: ['https://tools.example/'],
      dryRun: false,
      fetchImpl: async () => ({ status: 422, text: async () => 'Invalid key' })
    }),
    /HTTP 422/
  );

  // CLI --dry-run test with temp sitemap.txt (and rejection of .invalid sitemap)
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mmt-indexnow-'));
  try {
    const validSitemap = path.join(tmpDir, 'sitemap.txt');
    fs.writeFileSync(validSitemap, 'https://tools.example/\nhttps://tools.example/tools/json/\n', 'utf8');
    const okRun = spawnSync(
      process.execPath,
      [path.join(ROOT_DIR, 'scripts', 'notify-indexnow.mjs'), '--key', 'abcdef123456', '--sitemap', validSitemap, '--dry-run'],
      { encoding: 'utf8' }
    );
    assert.equal(okRun.status, 0, okRun.stderr);
    const parsedOut = JSON.parse(okRun.stdout);
    assert.equal(parsedOut.dryRun, true);
    assert.equal(parsedOut.host, 'tools.example');
    assert.equal(parsedOut.totalUrls, 2);
    assert.equal(parsedOut.batchCount, 1);

    const invalidSitemap = path.join(tmpDir, 'bad-sitemap.txt');
    fs.writeFileSync(invalidSitemap, 'https://mmt.invalid/\n', 'utf8');
    const badRun = spawnSync(
      process.execPath,
      [path.join(ROOT_DIR, 'scripts', 'notify-indexnow.mjs'), '--key', 'abcdef123456', '--sitemap', invalidSitemap, '--dry-run'],
      { encoding: 'utf8' }
    );
    assert.notEqual(badRun.status, 0);
    assert.match(badRun.stderr, /reserved preview host/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('og-card.png exists, has valid 1200x630 PNG headers/CRCs, and fits <= 16 KiB', () => {
  assert.ok(fs.existsSync(OG_CARD_PATH), 'og-card.png must exist at repository root');
  const buf = fs.readFileSync(OG_CARD_PATH);
  assert.ok(buf.length > 100 && buf.length <= 16384, `og-card.png size ${buf.length} B must be <= 16384 B`);
  assert.ok(buf.length <= 12288, `og-card.png size ${buf.length} B should stay <= 12288 B`);

  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.deepEqual(buf.subarray(0, 8), pngSig, 'Invalid PNG signature');

  // Parse all PNG chunks and verify CRCs, IHDR dimensions, and IEND terminator
  let offset = 8;
  const chunks = [];
  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buf.subarray(offset + 8, offset + 8 + length);
    const expectedCrc = buf.readUInt32BE(offset + 8 + length);
    const actualCrc = crc32(buf.subarray(offset + 4, offset + 8 + length));
    assert.equal(actualCrc, expectedCrc, `CRC mismatch in PNG chunk ${type}`);
    chunks.push({ type, data });
    offset += 12 + length;
  }
  assert.equal(offset, buf.length, 'Trailing bytes after PNG chunks');
  assert.equal(chunks[0].type, 'IHDR');
  assert.equal(chunks[0].data.readUInt32BE(0), 1200, 'og-card.png width must be 1200');
  assert.equal(chunks[0].data.readUInt32BE(4), 630, 'og-card.png height must be 630');
  assert.equal(chunks.at(-1).type, 'IEND');
});
