const assert = require('node:assert/strict');
const test = require('node:test');
const { tools, categories } = require('../catalog/manifest.json');
const byId = new Map(tools.map(tool => [tool.id, tool]));

test('each category has two distinct guides with working links and a keyboard target', async () => {
  const { directoryGuides } = await import('../scripts/lib/directory-guides.mjs');
  const { renderCategoryHtml } = await import('../scripts/lib/html-templates.mjs');
  const { categoryToSlug } = await import('../scripts/lib/manifest.mjs');
  const titles = new Set();
  for (const category of categories) {
    const slug = categoryToSlug(category);
    const html = renderCategoryHtml({
      category, slug, tools: tools.filter(t => t.category === category),
      sponsorUrl: '#', baseUrl: 'https://mmt.example', metaCsp: ''
    });
    assert.ok(html.includes('href="#guides"'));
    const section = html.split('id="guides" tabindex="-1"')[1].split('</section>')[0];
    assert.equal(directoryGuides[slug].length, 2);
    assert.equal(section.match(/<h2>/g).length, 2);
    for (const [title, ...steps] of directoryGuides[slug]) {
      assert.ok(!titles.has(title));
      titles.add(title);
      assert.equal(steps.length, 2);
      const links = [...steps.join(' ').matchAll(/\]\(([a-z0-9-]+)\)/g)];
      assert.ok(links.length, title);
      for (const [, id] of links) {
        assert.ok(byId.has(id), id);
        assert.ok(section.includes('href="../../tools/' + id + '/"'), title);
      }
    }
    assert.doesNotMatch(section, /\]\(/);
  }
});

test('worked category examples reproduce in the actual default modes', () => {
  function run(id, input) {
    const { panelConfig } = require('../' + byId.get(id).module);
    return panelConfig.run(input, panelConfig.modes[0]);
  }
  assert.throws(() => run('json', '{"items":[1,2,]}'), /Invalid JSON/);
  assert.deepEqual(JSON.parse(run('json', '{"items":[1,2]}')), { items: [1, 2] });
  assert.match(run('json-diff', '{"count":2}\n---\n{"count":"2"}'), /~1 changed/);
  assert.match(run('work-hours-calc', 'Night: 22:00 - 06:00, 45m'), /07:15 \(7\.25h\)/);
  assert.match(run('kg-to-grams', '1.25'), /1250 g/);
  assert.match(run('grams-to-kg', '750'), /0\.75 kg/);
  assert.match(run('celsius-to-fahrenheit', '20'), /68 °F/);
  assert.match(run('celsius-to-fahrenheit', '25'), /77 °F/);
  assert.match(run('percentage-change', '80, 100'), /\+25%/);
  assert.match(run('percentage-change', '100, 80'), /-20%/);
  assert.equal(run('sort-lines-unique', 'Ada\nLin\nada'), 'Ada\nLin');
  assert.match(run('unix-to-utc', '1704067200'), /2024-01-01T00:00:00/);
  assert.deepEqual(JSON.parse(run('csv-json', 'city,country\nPokhara,Nepal')), [{ city: 'Pokhara', country: 'Nepal' }]);
});

test('editorial checks are unique and every tool has a usable example', async () => {
  const { toolNotes, cautionFor } = await import('../scripts/lib/tool-notes.mjs');
  const { toolGuide } = await import('../scripts/lib/tool-guides.mjs');
  const { toolExample } = await import('../scripts/lib/tool-examples.mjs');
  assert.equal(new Set(Object.values(toolNotes)).size, Object.keys(toolNotes).length);
  for (const [id, note] of Object.entries(toolNotes)) {
    assert.ok(byId.has(id), id);
    assert.equal(toolGuide(byId.get(id)).sections[0].answer, note);
  }
  for (const meta of tools) {
    const sample = toolExample({ meta });
    assert.ok(sample?.tip || (sample?.mode && sample?.sample), meta.id);
    if (meta.category === 'Security & Crypto') assert.ok(cautionFor(meta));
  }
  for (const id of ['bmi', 'blood-pressure-map', 'mortgage', 'bac-estimator', 'pdf-sign', 'pdf-redact']) {
    assert.ok(toolGuide(byId.get(id)).sections.some(s => s.answer === cautionFor(byId.get(id))), id);
  }
});
