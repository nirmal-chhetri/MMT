import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startDistServer } from './lib/static-server.mjs';
import { categoryToSlug, isMainModule } from './lib/manifest.mjs';
import { escapeHtml } from './lib/html-templates.mjs';
import { ISO_DATE_RE } from './lib/lastmod.mjs';
import { SITE_PAGES } from './lib/site-pages.mjs';

const MAX_TITLE_CHARS = 60;
const MAX_DESCRIPTION_CHARS = 155;
const MIN_TOOL_INLINKS = 3;

function decodeHtmlEntities(value) {
  return String(value)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

async function checkSitemap(request, name, locations, index = false, { expectLastMod = false } = {}) {
  const response = await request('/' + name);
  assert.equal(response.status, 200, name);
  assert.match(response.headers.get('content-type'), /^application\/xml/, name);
  const root = index ? 'sitemapindex' : 'urlset';
  const xml = await response.text();
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<' + root +
    ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), name);
  assert.ok(xml.trimEnd().endsWith('</' + root + '>'), name);
  const entry = index
    ? /<sitemap><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/sitemap>/g
    : /<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g;
  assert.ok(locations.length > 0 && locations.length <= 50000, name);
  assert.equal(xml.match(/<loc>/g)?.length, locations.length, name);
  const matches = [...xml.matchAll(entry)];
  assert.deepEqual(matches.map(m => m[1]), locations, name);
  let lastModCount = 0;
  for (const m of matches) {
    if (m[2] !== undefined) {
      assert.match(m[2], ISO_DATE_RE, `${name} invalid <lastmod>: ${m[2]}`);
      lastModCount++;
    }
  }
  const rawLastModTags = xml.match(/<lastmod>/g)?.length || 0;
  assert.equal(rawLastModTags, lastModCount, `${name} contains unexpected <lastmod> syntax`);
  if (expectLastMod) {
    assert.ok(lastModCount > 0, `${name} expected git-derived <lastmod> dates`);
  }
}

// Read the generated HTML without running scripts or clicking buttons.
// Match the site's own templates and never fetch an externally supplied URL.
export async function verifySeo(root = process.cwd(), { publicUrl } = {}) {
  const distDir = path.join(root, 'dist');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'catalog/manifest.json'), 'utf8'));
  const hasGit = fs.existsSync(path.join(root, '.git'));
  const { server, baseUrl } = await startDistServer({ distDir });
  const request = route => fetch(baseUrl + route, { redirect: 'manual' });
  try {
    const robots = await request('/robots.txt');
    const sitemap = await request('/sitemap.xml');
    assert.equal(robots.status, 200);
    assert.equal(sitemap.status, 200);
    assert.match(robots.headers.get('content-type'), /^text\/plain/);
    assert.match(sitemap.headers.get('content-type'), /^application\/xml/);
    const sitemapXmlText = await sitemap.text();
    const urls = [...sitemapXmlText.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    const home = new URL(urls[0]);
    const preview = home.hostname.endsWith('.invalid');
    if (publicUrl) {
      assert.ok(!preview, 'Preview builds are not indexable. Set MMT_PUBLIC_URL before building.');
      assert.equal(home.href, new URL(publicUrl.replace(/\/+$/, '') + '/').href, 'Unexpected public URL');
    }
    assert.equal((await robots.text()).trim(),
      `User-agent: *\nAllow: /\nSitemap: ${home.href}sitemap.xml\nSitemap: ${home.href}sitemap-index.xml`);
    const llms = await request('/llms.txt');
    assert.equal(llms.status, 200, '/llms.txt');
    assert.match(llms.headers.get('content-type'), /^text\/plain/, '/llms.txt');
    const llmsText = await llms.text();
    assert.ok(llmsText.startsWith('# MMT Tools'), '/llms.txt must start with # MMT Tools');
    assert.ok(llmsText.includes(home.href), '/llms.txt must include site origin');
    for (const c of manifest.categories) {
      assert.ok(llmsText.includes(`${home.href}categories/${categoryToSlug(c)}/`), `/llms.txt missing category ${c}`);
    }
    for (const id of ['pdf-merge', 'compress', 'words', 'json']) {
      if (manifest.tools.some(t => t.id === id)) {
        assert.ok(llmsText.includes(`${home.href}tools/${id}/`), `/llms.txt missing flagship tool ${id}`);
      }
    }
    assert.equal((await request('/missing-mmt-tool/')).status, 404);
    assert.match(fs.readFileSync(path.join(distDir, '_redirects'), 'utf8'), /^\/favicon\.ico \/mark\.svg 301$/m);
    const icon = await request('/mark.svg');
    assert.equal(icon.status, 200);
    assert.match(icon.headers.get('content-type'), /^image\/svg\+xml/);
    const ogCard = await request('/og-card.png');
    assert.equal(ogCard.status, 200);
    assert.match(ogCard.headers.get('content-type'), /^image\/png/);
    assert.match(fs.readFileSync(path.join(distDir, '404.html'), 'utf8'), /content="noindex"/);

    const featured = new Set();
    const usagePages = new Map();
    const routes = new Map([['/', { kind: 'home' }]]);
    for (const c of manifest.categories) routes.set('/categories/' + categoryToSlug(c) + '/', { kind: 'category', category: c });
    for (const page of SITE_PAGES) routes.set(page.route, { kind: 'page', page });
    for (const tool of manifest.tools) routes.set(tool.route, { kind: 'tool', tool });
    const paths = new Map([...routes.keys()].map(route => [home.href + route.slice(1), route]));
    assert.deepEqual(urls, [...paths.keys()], 'Sitemap must list every canonical route exactly once');
    const textSitemap = await request('/sitemap.txt');
    assert.equal(textSitemap.status, 200);
    assert.match(textSitemap.headers.get('content-type'), /^text\/plain/);
    assert.equal(await textSitemap.text(), urls.join('\n') + '\n', 'Text sitemap must match the XML URLs');

    const maps = new Map([['sitemap-directory.xml', urls.slice(0, 1 + manifest.categories.length + SITE_PAGES.length)]]);
    for (const category of manifest.categories) {
      const members = manifest.tools.filter(tool => tool.category === category)
        .map(tool => home.href + tool.route.slice(1));
      if (members.length) maps.set('sitemap-' + categoryToSlug(category) + '.xml', members);
    }
    await checkSitemap(request, 'sitemap-index.xml', [...maps.keys()].map(name => home.href + name), true, { expectLastMod: hasGit });
    for (const [name, expected] of maps) await checkSitemap(request, name, expected, false, { expectLastMod: hasGit });
    await checkSitemap(request, 'sitemap.xml', urls, false, { expectLastMod: hasGit });

    const expectedOgImage = `${home.href}og-card.png`;
    const titles = new Map(), descriptions = new Map(), links = new Map();
    const queue = [...routes];
    async function inspect() {
      while (queue.length) {
        const [route, metaEntry] = queue.shift();
        const tool = metaEntry.kind === 'tool' ? metaEntry.tool : null;
        const sitePage = metaEntry.kind === 'page' ? metaEntry.page : null;
        const url = home.href + route.slice(1);
        const page = await request(route);
        assert.equal(page.status, 200, route);
        assert.match(page.headers.get('content-type'), /^text\/html/);
        assert.ok(!page.headers.get('x-robots-tag'), 'Unexpected X-Robots-Tag on ' + route);
        const html = await page.text();
        const one = pattern => {
          const matches = [...html.matchAll(pattern)];
          assert.equal(matches.length, 1, route + ' expected one ' + pattern);
          return matches[0][1];
        };
        const title = one(/<title>([^<]+)<\/title>/g);
        const description = one(/<meta name="description" content="([^"]+)">/g);
        const heading = one(/<h1\b[^>]*>([^<]+)<\/h1>/g);
        const decodedTitle = decodeHtmlEntities(title);
        const decodedDesc = decodeHtmlEntities(description);
        assert.ok(
          decodedTitle.length <= MAX_TITLE_CHARS,
          `${route} title exceeds ${MAX_TITLE_CHARS} chars (${decodedTitle.length}): ${decodedTitle}`
        );
        assert.ok(
          decodedDesc.length <= MAX_DESCRIPTION_CHARS,
          `${route} description exceeds ${MAX_DESCRIPTION_CHARS} chars (${decodedDesc.length}): ${decodedDesc}`
        );
        for (const [map, value] of [[titles, title], [descriptions, description]]) {
          assert.ok(value.trim() && !map.has(value), route + ' duplicates ' + map.get(value) + ' · ' + value);
          map.set(value, route);
        }
        assert.equal(one(/<link rel="canonical" href="([^"]+)">/g), url, route);
        assert.equal(one(/<meta property="og:url" content="([^"]+)">/g), url, route);
        assert.equal(one(/<meta property="og:title" content="([^"]+)">/g), title, route);
        assert.equal(one(/<meta property="og:description" content="([^"]+)">/g), description, route);
        assert.equal(one(/<meta property="og:image" content="([^"]+)">/g), expectedOgImage, route);
        assert.equal(one(/<meta name="twitter:card" content="([^"]+)">/g), 'summary_large_image', route);
        assert.equal(one(/<meta name="twitter:image" content="([^"]+)">/g), expectedOgImage, route);
        assert.equal(/<meta name="robots" content="[^"]*noindex/i.test(html), preview, route);
        const data = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
          .map(m => JSON.parse(m[1]));
        assert.equal(data[0].url, url);
        const expectedType = tool
          ? 'WebApplication'
          : sitePage
            ? sitePage.schemaType
            : route === '/'
              ? 'WebSite'
              : 'CollectionPage';
        assert.equal(data[0]['@type'], expectedType, route);
        if (tool) {
          assert.equal(heading, escapeHtml(tool.name));
          assert.ok(html.includes('<p class="intro">' + escapeHtml(tool.description) + '</p>'), route);
          const usage = one(/<section class="usage">([\s\S]*?)<\/section>/g);
          assert.ok(usage.includes('<h2>') && usage.includes('<p>'), 'Missing instructions on ' + route);
          assert.ok(!usagePages.has(usage), route + ' repeats the example on ' + usagePages.get(usage));
          usagePages.set(usage, route);
        } else if (route === '/') {
          const org = data.find(block => block['@type'] === 'Organization');
          assert.ok(org, 'Homepage missing Organization JSON-LD');
          assert.equal(org.url, home.href);
          assert.ok(Array.isArray(org.sameAs) && org.sameAs.includes('https://github.com/nirmal-chhetri/MMT'), 'Homepage Organization JSON-LD missing GitHub sameAs');
          for (const category of manifest.categories) {
            const count = manifest.tools.filter(t => t.category === category).length;
            const slug = categoryToSlug(category);
            assert.ok(html.includes(`href="./categories/${slug}/"><i`), 'Missing category link for ' + category);
            assert.ok(html.includes(`<span>${escapeHtml(category)}</span><small>${count} tools</small>`), category);
          }
          const picks = html.split('<div class="picks">')[1]?.split('</div>')[0] || '';
          const ids = [...picks.matchAll(/href="\.\/tools\/([a-z0-9-]+)\/"/g)].map(m => m[1]);
          ids.forEach(id => featured.add(id));
          assert.equal(ids.length, 8);
          assert.equal(featured.size, 8, 'Expected eight distinct popular tools');
        }
        if (route !== '/') {
          const trail = data.find(block => block['@type'] === 'BreadcrumbList')?.itemListElement;
          assert.deepEqual(trail?.map(item => item.item), [
            home.href, ...(tool ? [home.href + 'categories/' + categoryToSlug(tool.category) + '/'] : []), url
          ], route);
          assert.ok(trail.every((item, i) => item.position === i + 1 && item.name));
        }
        const targets = [];
        for (const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
          if (/^(https?:|#)/i.test(m[1])) continue;
          const target = new URL(m[1], url).href;
          assert.ok(paths.has(target), route + ' links to unknown page ' + target);
          targets.push(paths.get(target));
        }
        links.set(route, targets);
      }
    }

    await Promise.all(Array.from({ length: 6 }, inspect));
    // Every landing page must expose the full directory in at most two
    // HTML links, even if a crawler has not yet fetched any sitemap.
    const hubs = manifest.categories.map(c => '/categories/' + categoryToSlug(c) + '/');
    for (const [route, info] of routes) {
      if (info.kind === 'page') continue;
      const targets = new Set(links.get(route));
      for (const hub of hubs) {
        if (route !== hub) assert.ok(targets.has(hub), `${route} missing link to ${hub}`);
      }
      if (info.kind === 'category') {
        for (const tool of manifest.tools.filter(t => t.category === info.category)) {
          assert.ok(targets.has(tool.route), `${route} missing link to ${tool.route}`);
        }
      }
    }
    const crossSources = new Set();
    const crossTargets = new Set();
    let crossLinks = 0;
    const toolInlinks = new Map(manifest.tools.map(tool => [tool.route, 0]));
    for (const tool of manifest.tools) {
      const related = links.get(tool.route).filter(target => routes.get(target)?.kind === 'tool');
      assert.ok(!related.includes(tool.route), 'Self link on ' + tool.route);
      assert.equal(related.length, new Set(related).size, 'Duplicate related link on ' + tool.route);
      for (const target of related) {
        const category = routes.get(target).tool.category;
        if (category !== tool.category) {
          crossSources.add(tool.category);
          crossTargets.add(category);
          crossLinks++;
        }
        toolInlinks.set(target, (toolInlinks.get(target) || 0) + 1);
      }
    }
    for (const category of manifest.categories) {
      assert.ok(crossSources.has(category), 'No links to other categories from ' + category);
      assert.ok(crossTargets.has(category), 'No links from other categories to ' + category);
    }
    const underlinked = manifest.tools.filter(tool => (toolInlinks.get(tool.route) || 0) < MIN_TOOL_INLINKS);
    assert.equal(
      underlinked.length,
      0,
      `Tools with fewer than ${MIN_TOOL_INLINKS} tool-to-tool inlinks: ` +
        underlinked.slice(0, 20).map(t => `${t.id}(${toolInlinks.get(t.route)})`).join(', ')
    );
    const minInlinks = Math.min(...toolInlinks.values());

    const distance = new Map([['/', 0]]);
    for (const [route, depth] of distance) {
      for (const next of links.get(route)) {
        if (!distance.has(next)) distance.set(next, depth + 1);
      }
    }
    for (const route of routes.keys()) {
      assert.ok(distance.get(route) <= 2, 'Unreachable within two links of the homepage: ' + route);
    }
    return { count: distance.size, depth: Math.max(...distance.values()), minInlinks, crossLinks, preview, url: home.href };
  } finally {
    server.close();
    server.closeAllConnections();
  }
}

if (isMainModule(import.meta.url)) {
  const result = await verifySeo(process.cwd(), { publicUrl: process.argv[2] || process.env.MMT_PUBLIC_URL });
  console.log('SEO checks passed for ' + result.count + ' pages, max depth ' + result.depth +
    ', min tool inlinks ' + result.minInlinks + ', cross-category links ' + result.crossLinks + ' at ' + result.url + (result.preview ? ' (noindex preview)' : ''));
}
