import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startDistServer } from './lib/static-server.mjs';
import { categoryToSlug, isMainModule } from './lib/manifest.mjs';
import { escapeHtml } from './lib/html-templates.mjs';

async function checkSitemap(request, name, locations, index = false) {
  const response = await request('/' + name);
  assert.equal(response.status, 200, name);
  assert.match(response.headers.get('content-type'), /^application\/xml/, name);
  const root = index ? 'sitemapindex' : 'urlset';
  const xml = await response.text();
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<' + root +
    ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), name);
  assert.ok(xml.trimEnd().endsWith('</' + root + '>'), name);
  const entry = index ? /<sitemap><loc>([^<]+)<\/loc><\/sitemap>/g : /<url><loc>([^<]+)<\/loc><\/url>/g;
  assert.ok(locations.length > 0 && locations.length <= 50000, name);
  assert.equal(xml.match(/<loc>/g)?.length, locations.length, name);
  assert.deepEqual([...xml.matchAll(entry)].map(m => m[1]), locations, name);
}

// Read the generated HTML without running scripts or clicking buttons.
// Match the site's own templates and never fetch an externally supplied URL.
export async function verifySeo(root = process.cwd(), { publicUrl } = {}) {
  const distDir = path.join(root, 'dist');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'catalog/manifest.json'), 'utf8'));
  const { server, baseUrl } = await startDistServer({ distDir });
  const request = route => fetch(baseUrl + route, { redirect: 'manual' });
  try {
    const robots = await request('/robots.txt');
    const sitemap = await request('/sitemap.xml');
    assert.equal(robots.status, 200);
    assert.equal(sitemap.status, 200);
    assert.match(robots.headers.get('content-type'), /^text\/plain/);
    assert.match(sitemap.headers.get('content-type'), /^application\/xml/);
    const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    const home = new URL(urls[0]);
    const preview = home.hostname.endsWith('.invalid');
    if (publicUrl) {
      assert.ok(!preview, 'Preview builds are not indexable. Set MMT_PUBLIC_URL before building.');
      assert.equal(home.href, new URL(publicUrl.replace(/\/+$/, '') + '/').href, 'Unexpected public URL');
    }
    assert.equal((await robots.text()).trim(), 'User-agent: *\nAllow: /\nSitemap: ' + home.href + 'sitemap-index.xml');
    assert.equal((await request('/missing-mmt-tool/')).status, 404);
    assert.match(fs.readFileSync(path.join(distDir, '_redirects'), 'utf8'), /^\/favicon\.ico \/mark\.svg 301$/m);
    const icon = await request('/mark.svg');
    assert.equal(icon.status, 200);
    assert.match(icon.headers.get('content-type'), /^image\/svg\+xml/);
    assert.match(fs.readFileSync(path.join(distDir, '404.html'), 'utf8'), /content="noindex"/);

    const featured = new Set();
    const usagePages = new Map();
    const routes = new Map([['/', null]]);
    for (const c of manifest.categories) routes.set('/categories/' + categoryToSlug(c) + '/', null);
    for (const tool of manifest.tools) routes.set(tool.route, tool);
    const paths = new Map([...routes.keys()].map(route => [home.href + route.slice(1), route]));
    assert.deepEqual(urls, [...paths.keys()], 'Sitemap must list every canonical route exactly once');
    const textSitemap = await request('/sitemap.txt');
    assert.equal(textSitemap.status, 200);
    assert.match(textSitemap.headers.get('content-type'), /^text\/plain/);
    assert.equal(await textSitemap.text(), urls.join('\n') + '\n', 'Text sitemap must match the XML URLs');

    const maps = new Map([['sitemap-directory.xml', urls.slice(0, 1 + manifest.categories.length)]]);
    for (const category of manifest.categories) {
      const members = manifest.tools.filter(tool => tool.category === category)
        .map(tool => home.href + tool.route.slice(1));
      if (members.length) maps.set('sitemap-' + categoryToSlug(category) + '.xml', members);
    }
    await checkSitemap(request, 'sitemap-index.xml', [...maps.keys()].map(name => home.href + name), true);
    for (const [name, expected] of maps) await checkSitemap(request, name, expected);

    const titles = new Map(), descriptions = new Map(), links = new Map();
    const queue = [...routes];
    async function inspect() {
      while (queue.length) {
        const [route, tool] = queue.shift();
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
        for (const [map, value] of [[titles, title], [descriptions, description]]) {
          assert.ok(value.trim() && !map.has(value), route + ' duplicates ' + map.get(value) + ' · ' + value);
          map.set(value, route);
        }
        assert.equal(one(/<link rel="canonical" href="([^"]+)">/g), url, route);
        assert.equal(one(/<meta property="og:url" content="([^"]+)">/g), url, route);
        assert.equal(one(/<meta property="og:title" content="([^"]+)">/g), title, route);
        assert.equal(one(/<meta property="og:description" content="([^"]+)">/g), description, route);
        assert.equal(/<meta name="robots" content="[^"]*noindex/i.test(html), preview, route);
        const data = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
          .map(m => JSON.parse(m[1]));
        assert.equal(data[0].url, url);
        assert.equal(data[0]['@type'], tool ? 'WebApplication' : route === '/' ? 'WebSite' : 'CollectionPage');
        if (tool) {
          assert.equal(heading, escapeHtml(tool.name));
          assert.ok(html.includes('<p class="intro">' + escapeHtml(tool.description) + '</p>'), route);
          const usage = one(/<section class="usage">([\s\S]*?)<\/section>/g);
          assert.ok(usage.includes('<h2>') && usage.includes('<p>'), 'Missing instructions on ' + route);
          assert.ok(!usagePages.has(usage), route + ' repeats the example on ' + usagePages.get(usage));
          usagePages.set(usage, route);
        } else if (route === '/') {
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
    const linkedByTools = new Set();
    for (const tool of manifest.tools) {
      const related = links.get(tool.route).filter(target => routes.get(target));
      assert.ok(!related.includes(tool.route), 'Self link on ' + tool.route);
      assert.equal(related.length, new Set(related).size, 'Duplicate related link on ' + tool.route);
      for (const target of related) linkedByTools.add(target);
    }
    const missing = manifest.tools.filter(tool => !linkedByTools.has(tool.route));
    assert.equal(missing.length, 0, 'Missing links from other tools: ' + missing.map(t => t.id).join(', '));

    const distance = new Map([['/', 0]]);
    for (const [route, depth] of distance) {
      for (const next of links.get(route)) {
        if (!distance.has(next)) distance.set(next, depth + 1);
      }
    }
    for (const route of routes.keys()) {
      assert.ok(distance.get(route) <= 2, 'Unreachable within two links of the homepage: ' + route);
    }
    return { count: distance.size, depth: Math.max(...distance.values()), preview, url: home.href };
  } finally {
    server.close();
    server.closeAllConnections();
  }
}

if (isMainModule(import.meta.url)) {
  const result = await verifySeo(process.cwd(), { publicUrl: process.argv[2] || process.env.MMT_PUBLIC_URL });
  console.log('SEO checks passed for ' + result.count + ' pages, max depth ' + result.depth +
    ' at ' + result.url + (result.preview ? ' (noindex preview)' : ''));
}
