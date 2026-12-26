import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CATEGORIES,
  ICONS,
  RESERVED_TOOL_IDS,
  TOOL_ID_RE,
  VALID_TEMPLATES,
  categoryToSlug,
  discoverTools,
  expectedTierForRank,
  isMainModule
} from './lib/manifest.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const DEFAULT_ICONS = {
  Text: 'type',
  Developer: 'code',
  Images: 'image',
  Converters: 'swap',
  Calculators: 'percent',
  'Security & Crypto': 'lock',
  'Time & Date': 'clock',
  'Data & Web': 'table'
};

const KNOWN_VALUE_FLAGS = new Set([
  'id',
  'name',
  'category',
  'rank',
  'template',
  'icon',
  'description',
  'tags',
  'max-input-bytes'
]);

export function parseScaffoldArgs(argv) {
  const opts = { force: false, worker: false };
  for (let i = 0; i < argv.length; i++) {
    const raw = argv[i];
    if (raw === '--help' || raw === '-h') {
      console.log(
        'Usage: node scripts/scaffold-tool.mjs --id <id> --name "<Name>" --category "<Category>" --rank <N> --template <text|numbers|color|image|file|custom> [--icon <icon>] [--description "<desc>"] [--tags "<tags>"] [--max-input-bytes <N>] [--worker] [--force]'
      );
      process.exit(0);
    }
    if (raw === '--force') {
      opts.force = true;
      continue;
    }
    if (raw === '--worker') {
      opts.worker = true;
      continue;
    }

    if (!raw.startsWith('--')) {
      throw new Error(`Unexpected positional argument: "${raw}"`);
    }

    let key;
    let value;
    const eqIdx = raw.indexOf('=');
    if (eqIdx !== -1) {
      key = raw.slice(2, eqIdx);
      value = raw.slice(eqIdx + 1);
    } else {
      key = raw.slice(2);
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) {
        throw new Error(`Missing value for --${key}`);
      }
      value = argv[++i];
    }

    if (!KNOWN_VALUE_FLAGS.has(key)) {
      throw new Error(`Unknown option: "--${key}"`);
    }
    opts[key] = value;
  }
  return opts;
}

function toPascalCase(id) {
  return id
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function buildCoreAndTest({ id, fnName, template, maxInputBytes }) {
  if (template === 'numbers') {
    const coreJs = `(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['${id}'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = ${maxInputBytes};

  function ${fnName}(first, second) {
    if (!Number.isFinite(first) || !Number.isFinite(second)) {
      throw new Error('Enter a valid finite number in each field.');
    }
    const result = first + second;
    if (!Number.isFinite(result)) {
      throw new Error('Try smaller numbers.');
    }
    return result;
  }

  const panelConfig = {
    kind: 'custom-pair',
    firstLabel: 'First number',
    secondLabel: 'Second number',
    defaultFirst: '10',
    defaultSecond: '25',
    maxInputBytes,
    run: ${fnName}
  };

  return { ${fnName}, maxInputBytes, panelConfig };
}));
`;
    const coreTestJs = `const test = require('node:test');
const assert = require('node:assert/strict');
const { ${fnName}, panelConfig } = require('./core.js');

test('${id}: computes valid numeric result', () => {
  assert.equal(${fnName}(10, 25), 35);
  assert.equal(panelConfig.run(1.5, 2.5), 4);
});

test('${id}: rejects non-finite numbers', () => {
  assert.throws(() => ${fnName}(NaN, 1), /valid finite number/);
  assert.throws(() => ${fnName}(Infinity, 1), /valid finite number/);
});
`;
    return { coreJs, coreTestJs };
  }

  if (template === 'color') {
    const coreJs = `(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['${id}'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = ${maxInputBytes};
  const encoder = new TextEncoder();

  function ${fnName}(input) {
    if (typeof input !== 'string') {
      throw new Error('Enter a hex color such as #315BEA.');
    }
    if (encoder.encode(input).length > maxInputBytes) {
      throw new Error(\`Input exceeds \${maxInputBytes.toLocaleString()} bytes.\`);
    }
    let hex = input.trim().replace(/^#/, '');
    if (hex.length === 3) hex = hex.replace(/./g, ch => ch + ch);
    if (!/^[0-9a-f]{6}$/i.test(hex)) {
      throw new Error('Use 3 or 6 hex digits, such as #315BEA.');
    }
    const [r, g, b] = hex.match(/../g).map(part => parseInt(part, 16));
    return {
      HEX: '#' + hex.toUpperCase(),
      RGB: \`rgb(\${r}, \${g}, \${b})\`
    };
  }

  const panelConfig = {
    sample: '#315bea',
    placeholder: '#315bea',
    maxInputBytes,
    run: ${fnName}
  };

  return { ${fnName}, maxInputBytes, panelConfig };
}));
`;
    const coreTestJs = `const test = require('node:test');
const assert = require('node:assert/strict');
const { ${fnName}, maxInputBytes, panelConfig } = require('./core.js');

test('${id}: parses valid 3- and 6-digit hex colors', () => {
  assert.deepEqual(${fnName}('#0f0'), { HEX: '#00FF00', RGB: 'rgb(0, 255, 0)' });
  assert.equal(panelConfig.run(panelConfig.sample).HEX, '#315BEA');
});

test('${id}: rejects malformed or oversized color input', () => {
  assert.throws(() => ${fnName}('not-a-color'), /hex digits/);
  assert.throws(() => ${fnName}('#'.repeat(maxInputBytes + 1)), /exceeds/);
});
`;
    return { coreJs, coreTestJs };
  }

  if (template === 'image') {
    const coreJs = `(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['${id}'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = ${maxInputBytes};
  const SUPPORTED_FORMATS = new Set(['image/jpeg', 'image/webp', 'image/png']);

  function ${fnName}({ width, height, format = 'image/webp', quality = 80 } = {}) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width * height > 16000000) {
      throw new Error('Choose valid image dimensions up to 16 megapixels.');
    }
    if (!SUPPORTED_FORMATS.has(format)) {
      throw new Error('Choose JPEG, WebP, or PNG output.');
    }
    const q = Math.min(100, Math.max(10, Math.round(Number(quality) || 80)));
    return { width, height, format, quality: q / 100 };
  }

  return { ${fnName}, maxInputBytes };
}));
`;
    const coreTestJs = `const test = require('node:test');
const assert = require('node:assert/strict');
const { ${fnName}, maxInputBytes } = require('./core.js');

test('${id}: validates image export options', () => {
  assert.deepEqual(${fnName}({ width: 800, height: 600, format: 'image/webp', quality: 85 }), {
    width: 800,
    height: 600,
    format: 'image/webp',
    quality: 0.85
  });
  assert.ok(maxInputBytes > 0);
});

test('${id}: rejects invalid dimensions and formats', () => {
  assert.throws(() => ${fnName}({ width: 0, height: 100 }), /dimensions/);
  assert.throws(() => ${fnName}({ width: 5000, height: 5000 }), /16 megapixels/);
  assert.throws(() => ${fnName}({ width: 100, height: 100, format: 'image/gif' }), /JPEG, WebP, or PNG/);
});
`;
    return { coreJs, coreTestJs };
  }

  if (template === 'file') {
    const coreJs = `(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['${id}'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = ${maxInputBytes};

  function ${fnName}(bytes) {
    if (!(bytes instanceof Uint8Array)) {
      throw new Error('Choose a local file to inspect.');
    }
    if (bytes.byteLength > maxInputBytes) {
      throw new Error(\`File exceeds \${maxInputBytes.toLocaleString()} bytes. Choose a smaller file.\`);
    }
    return { Bytes: bytes.byteLength.toLocaleString() };
  }

  return { ${fnName}, maxInputBytes };
}));
`;
    const coreTestJs = `const test = require('node:test');
const assert = require('node:assert/strict');
const { ${fnName}, maxInputBytes } = require('./core.js');

test('${id}: inspects valid byte payload', () => {
  assert.deepEqual(${fnName}(new Uint8Array([1, 2, 3, 4])), { Bytes: '4' });
});

test('${id}: rejects invalid type and oversized buffer', () => {
  assert.throws(() => ${fnName}('not-bytes'), /Choose a local file/);
  assert.throws(() => ${fnName}(new Uint8Array(maxInputBytes + 1)), /exceeds/);
});
`;
    return { coreJs, coreTestJs };
  }

  // Default: text & custom templates
  const coreJs = `(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['${id}'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = ${maxInputBytes};
  const encoder = new TextEncoder();

  function ${fnName}(input, mode = 'Default') {
    if (typeof input !== 'string') {
      throw new Error('Enter text to process.');
    }
    if (encoder.encode(input).length > maxInputBytes) {
      throw new Error(\`Input exceeds \${maxInputBytes.toLocaleString()} bytes. Shorten the input and try again.\`);
    }
    return mode === 'Default' ? input.trim() : input;
  }

  const panelConfig = {
    sample: 'Sample input',
    modes: ['Default'],
    isStats: false,
    code: false,
    placeholder: 'Type or paste input here…',
    limitText: \`Up to \${maxInputBytes.toLocaleString()} bytes\`,
    maxInputBytes,
    run: ${fnName}
  };

  return { ${fnName}, maxInputBytes, panelConfig };
}));
`;

  const coreTestJs = `const test = require('node:test');
const assert = require('node:assert/strict');
const { ${fnName}, maxInputBytes, panelConfig } = require('./core.js');

test('${id}: processes valid sample input', () => {
  assert.equal(${fnName}('  hello  '), 'hello');
  assert.equal(panelConfig.run(panelConfig.sample), 'Sample input');
});

test('${id}: enforces UTF-8 maxInputBytes and rejects non-string input', () => {
  assert.throws(() => ${fnName}('a'.repeat(maxInputBytes + 1)), /exceeds/);
  assert.throws(() => ${fnName}('😀'.repeat(Math.floor(maxInputBytes / 4) + 1)), /exceeds/);
  assert.throws(() => ${fnName}(null), /Enter text/);
});
`;
  return { coreJs, coreTestJs };
}

function buildPanelJs({ id, fnName, template, maxInputBytes, hasWorker }) {
  if (template === 'image') {
    return `(function (root) {
  root.MMT = root.MMT || {};
  root.MMT.panels = root.MMT.panels || {};

  root.MMT.panels['${id}'] = {
    template: 'image',
    mount(workspaceEl, ctx) {
      const controller = new AbortController();
      const { signal } = controller;
      const core = root.MMT?.cores?.['${id}'];
      const lib = root.MMT?.imageLib;
      const fileInput = workspaceEl.querySelector('#file');
      const stage = workspaceEl.querySelector('#stage');
      const preview = workspaceEl.querySelector('#preview');
      const options = workspaceEl.querySelector('#image-options');
      const formatSelect = workspaceEl.querySelector('#format');
      const qualityInput = workspaceEl.querySelector('#quality');
      const processBtn = workspaceEl.querySelector('#process');
      const downloadLink = workspaceEl.querySelector('#download');
      const removeBtn = workspaceEl.querySelector('#remove');
      let sourceUrl = '';
      let outputUrl = '';
      let sourceImg = null;
      let version = 0;

      if (processBtn) processBtn.textContent = 'Export image';

      function revokeOutput() {
        if (outputUrl) { URL.revokeObjectURL(outputUrl); outputUrl = ''; }
        if (downloadLink) { downloadLink.hidden = true; downloadLink.removeAttribute('href'); }
      }

      function clearAll() {
        version++;
        revokeOutput();
        if (sourceUrl) { URL.revokeObjectURL(sourceUrl); sourceUrl = ''; }
        sourceImg = null;
        if (preview) preview.removeAttribute('src');
        if (stage) stage.hidden = true;
        if (options) options.hidden = true;
        if (fileInput) fileInput.value = '';
        ctx.setNotice('');
      }

      fileInput?.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const tok = ++version;
        revokeOutput();
        ctx.setNotice('');
        try {
          if (file.size > ${maxInputBytes}) {
            throw new Error('Choose an image under ${(maxInputBytes / 1000000).toFixed(0)} MB.');
          }
          if (sourceUrl) URL.revokeObjectURL(sourceUrl);
          sourceUrl = URL.createObjectURL(file);
          const img = new Image();
          await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('Could not decode image.')); img.src = sourceUrl; });
          if (tok !== version || signal.aborted) return;
          sourceImg = img;
          if (preview) preview.src = sourceUrl;
          if (stage) stage.hidden = false;
          if (options) options.hidden = false;
        } catch (err) {
          if (tok === version) ctx.setNotice(err.message);
        }
      }, { signal });

      processBtn?.addEventListener('click', async () => {
        if (!sourceImg || !core) return;
        const tok = ++version;
        revokeOutput();
        ctx.setNotice('');
        const canvas = document.createElement('canvas');
        try {
          const cfg = core.${fnName}({
            width: sourceImg.naturalWidth,
            height: sourceImg.naturalHeight,
            format: formatSelect?.value || 'image/webp',
            quality: Number(qualityInput?.value || 80)
          });
          canvas.width = cfg.width;
          canvas.height = cfg.height;
          const ctx2d = canvas.getContext('2d');
          ctx2d.drawImage(sourceImg, 0, 0, cfg.width, cfg.height);
          const blob = await new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(new Error('Export failed.')), cfg.format, cfg.quality));
          if (tok !== version || signal.aborted) return;
          outputUrl = URL.createObjectURL(blob);
          if (downloadLink) {
            downloadLink.href = outputUrl;
            downloadLink.download = 'mmt-${id}.' + (cfg.format.split('/')[1] || 'png');
            downloadLink.textContent = 'Download image';
            downloadLink.hidden = false;
          }
        } catch (err) {
          if (tok === version) ctx.setNotice(err.message);
        } finally {
          canvas.width = 0;
          canvas.height = 0;
        }
      }, { signal });

      removeBtn?.addEventListener('click', clearAll, { signal });
      void lib;

      return function cleanup() {
        controller.abort();
        clearAll();
      };
    }
  };
}(typeof globalThis !== 'undefined' ? globalThis : this));
`;
  }

  if (template === 'file') {
    return `(function (root) {
  root.MMT = root.MMT || {};
  root.MMT.panels = root.MMT.panels || {};

  root.MMT.panels['${id}'] = {
    template: 'file',
    mount(workspaceEl, ctx) {
      const controller = new AbortController();
      const { signal } = controller;
      const core = root.MMT?.cores?.['${id}'];
      let version = 0;

      const wrap = document.createElement('div');
      wrap.className = 'box';
      const label = document.createElement('label');
      label.htmlFor = 'file-input';
      label.textContent = 'Choose a local file';

      const input = document.createElement('input');
      input.type = 'file';
      input.id = 'file-input';

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      input.addEventListener('change', async () => {
        const tok = ++version;
        ctx.setNotice('');
        ctx.showValues({});
        const file = input.files?.[0];
        if (!file) return;
        try {
          if (file.size > ${maxInputBytes}) {
            throw new Error('File exceeds ${(maxInputBytes).toLocaleString()} bytes.');
          }
          const bytes = new Uint8Array(await file.arrayBuffer());
          if (tok !== version || signal.aborted) return;
          const result = core ? core.${fnName}(bytes) : { Bytes: String(bytes.byteLength) };
          ctx.showValues(result, true);
        } catch (err) {
          if (tok === version) ctx.setNotice(err.message);
        }
      }, { signal });

      wrap.append(label, input, readings);
      workspaceEl.append(wrap);

      return function cleanup() {
        version++;
        controller.abort();
      };
    }
  };
}(typeof globalThis !== 'undefined' ? globalThis : this));
`;
  }

  // Custom panel (optionally worker-aware)
  const workerComment = hasWorker
    ? `\n      // Optional worker URL available on HTTP: ctx.workerPath (null or blocked on file://).`
    : '';
  return `(function (root) {
  root.MMT = root.MMT || {};
  root.MMT.panels = root.MMT.panels || {};

  root.MMT.panels['${id}'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const controller = new AbortController();
      const { signal } = controller;
      const core = root.MMT?.cores?.['${id}'];${workerComment}

      const wrap = document.createElement('div');
      wrap.className = 'box';

      const top = document.createElement('div');
      top.className = 'box-top';
      const label = document.createElement('label');
      label.htmlFor = 'input';
      label.textContent = 'Input';
      const clearBtn = document.createElement('button');
      clearBtn.className = 'link';
      clearBtn.textContent = 'Clear';
      top.append(label, clearBtn);

      const input = document.createElement('textarea');
      input.id = 'input';
      input.rows = 5;
      input.placeholder = core?.panelConfig?.placeholder || 'Enter input…';

      const output = document.createElement('pre');
      output.id = 'result';

      function update() {
        ctx.setNotice('');
        try {
          output.textContent = core ? core.${fnName}(input.value) : input.value;
        } catch (err) {
          output.textContent = '';
          ctx.setNotice(err.message);
        }
      }

      input.addEventListener('input', update, { signal });
      clearBtn.addEventListener('click', () => {
        input.value = '';
        update();
        input.focus();
      }, { signal });

      wrap.append(top, input, output);
      workspaceEl.append(wrap);
      update();

      return function cleanup() {
        controller.abort();
      };
    }
  };
}(typeof globalThis !== 'undefined' ? globalThis : this));
`;
}

export function scaffoldTool(rootDir, opts) {
  const id = opts.id;
  const name = opts.name;
  const category = opts.category;
  const rank = Number(opts.rank);
  const template = opts.template || 'text';

  if (!id || !TOOL_ID_RE.test(id) || id.length < 2 || id.length > 48) {
    throw new Error(`Invalid --id "${id}". Must match ^[a-z0-9-]{2,48}$.`);
  }
  if (RESERVED_TOOL_IDS.has(id)) {
    throw new Error(`Invalid --id "${id}". Collides with reserved category directory under dist/tools/.`);
  }
  if (!name || name.length < 2 || name.length > 80) {
    throw new Error(`Invalid --name "${name}". Must be 2..80 characters.`);
  }
  if (!CATEGORIES.includes(category)) {
    throw new Error(`Invalid --category "${category}". Valid: ${CATEGORIES.join(', ')}`);
  }
  if (!Number.isInteger(rank) || rank < 1 || rank > 1000) {
    throw new Error(`Invalid --rank "${opts.rank}". Must be an integer 1..1000.`);
  }
  if (!VALID_TEMPLATES.has(template)) {
    throw new Error(`Invalid --template "${template}". Valid: ${[...VALID_TEMPLATES].join(', ')}`);
  }

  const icon = opts.icon || DEFAULT_ICONS[category] || 'code';
  if (!ICONS.includes(icon)) {
    throw new Error(`Invalid --icon "${icon}". Valid: ${ICONS.join(', ')}`);
  }

  const maxInputBytes = opts['max-input-bytes'] !== undefined
    ? Number(opts['max-input-bytes'])
    : template === 'image'
      ? 12000000
      : template === 'numbers' || template === 'color'
        ? 1024
        : 200000;

  if (!Number.isInteger(maxInputBytes) || maxInputBytes < 64 || maxInputBytes > 104857600) {
    throw new Error(`Invalid --max-input-bytes ${maxInputBytes}`);
  }

  const description = opts.description !== undefined
    ? opts.description
    : `Process ${name.toLowerCase()} locally in your browser.`;
  if (typeof description !== 'string' || description.length < 4 || description.length > 160) {
    throw new Error(`Invalid --description length (${description.length}). Must be 4..160 characters.`);
  }

  const catDir = categoryToSlug(category);
  const tags = (opts.tags !== undefined ? opts.tags : `${id.replace(/-/g, ' ')} ${catDir}`).toLowerCase();
  if (typeof tags !== 'string' || tags.length < 1 || tags.length > 200) {
    throw new Error(`Invalid --tags length (${tags.length}). Must be 1..200 characters.`);
  }

  const existing = discoverTools(rootDir);
  const rankConflict = existing.find(r => r.meta.rank === rank && r.meta.id !== id);
  if (rankConflict) {
    const maxRank = existing.reduce((m, r) => Math.max(m, r.meta.rank || 0), 0);
    throw new Error(
      `Rank ${rank} is already used by "${rankConflict.meta.id}". Next available rank: ${maxRank + 1}.`
    );
  }
  const idConflict = existing.find(r => r.meta.id === id && r.catDir !== catDir);
  if (idConflict) {
    throw new Error(`Tool id "${id}" already exists under tools/${idConflict.catDir}/${id}.`);
  }

  const toolDir = path.join(rootDir, 'tools', catDir, id);
  if (fs.existsSync(toolDir) && !opts.force) {
    throw new Error(`Tool directory already exists: tools/${catDir}/${id} (pass --force to overwrite)`);
  }

  const needsPanel = template === 'custom' || template === 'file' || template === 'image';
  const modulePath = needsPanel ? `./tools/${catDir}/${id}/panel.js` : `./tools/${catDir}/${id}/core.js`;
  const workerPath = opts.worker ? `./tools/${catDir}/${id}/${id}.worker.js` : undefined;

  const meta = {
    id,
    name,
    category,
    icon,
    description,
    tags,
    rank,
    tier: expectedTierForRank(rank),
    template,
    module: modulePath,
    ...(workerPath ? { worker: workerPath } : {}),
    route: `/tools/${id}/`,
    maxInputBytes,
    offline: true
  };

  const fnName = `run${toPascalCase(id)}`;
  const { coreJs, coreTestJs } = buildCoreAndTest({ id, fnName, template, maxInputBytes });

  fs.mkdirSync(toolDir, { recursive: true });
  fs.writeFileSync(path.join(toolDir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(toolDir, 'core.js'), coreJs, 'utf8');
  fs.writeFileSync(path.join(toolDir, 'core.test.js'), coreTestJs, 'utf8');

  const created = ['meta.json', 'core.js', 'core.test.js'];

  if (needsPanel) {
    const panelJs = buildPanelJs({ id, fnName, template, maxInputBytes, hasWorker: Boolean(opts.worker) });
    fs.writeFileSync(path.join(toolDir, 'panel.js'), panelJs, 'utf8');
    created.push('panel.js');
  }

  if (opts.worker) {
    const workerJs = `self.onmessage = function (event) {
  const { id, input } = event.data || {};
  self.postMessage({ id, result: String(input ?? '') });
};
`;
    fs.writeFileSync(path.join(toolDir, `${id}.worker.js`), workerJs, 'utf8');
    created.push(`${id}.worker.js`);
  }

  return { toolDir: path.relative(rootDir, toolDir).replace(/\\/g, '/'), created };
}

if (isMainModule(import.meta.url)) {
  try {
    const opts = parseScaffoldArgs(process.argv.slice(2));
    const res = scaffoldTool(ROOT_DIR, opts);
    console.log(`Scaffolded ${res.toolDir}: ${res.created.join(', ')}`);
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}
