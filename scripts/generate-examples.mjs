// Maintainer command only. The static site build reads JSON and never runs a tool.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { discoverTools, isMainModule } from './lib/manifest.mjs';
import { usageTip } from './lib/tool-examples.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const file = new URL('./lib/worked-examples.json', import.meta.url);

// Skip workers, security tools and results that could vary by device or date.
const varies = /random|Date\.now|new Date\(\)|getTimezoneOffset|localeCompare|toLocale|subtle|\bcrypto\b/i;
const unsafe = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/;

export function collectExamples() {
  const examples = {};
  for (const record of discoverTools(root)) {
    const { id, template } = record.meta;
    if (template !== 'text' || !record.hasCore || usageTip(id)) continue;
    const core = path.join(path.dirname(record.metaPath), 'core.js');
    const { sample, modes, run, placeholder } = require(core).panelConfig;
    const mode = modes[0];
    if (!sample.trim() || !mode || sample.length > 600 || unsafe.test(sample)) {
      throw Error('Write an example for ' + id);
    }
    const example = { mode, sample };
    const format = placeholder?.trim().replace(/…$/, '');
    if (format && !unsafe.test(format) && format !== sample) example.format = format;
    if (record.catDir !== 'security' && !record.workerPath && !varies.test(fs.readFileSync(core,'utf8'))) {
      const result = run(sample, mode);
      if (typeof result === 'string' && result.trim() && result !== sample &&
          result.length <= 380 && !unsafe.test(result) && !/NaN|Infinity|undefined|\[object Object\]/.test(result)) {
        example.result = result;
      }
    }
    if (!example.result && modes.length > 1) example.alternatives = modes.slice(1, 4);
    examples[id] = example;
  }
  return examples;
}

if (isMainModule(import.meta.url)) {
  const examples = collectExamples();
  fs.writeFileSync(file, JSON.stringify(examples, null, 2) + '\n');
  console.log(Object.keys(examples).length, 'examples,', Object.values(examples).filter(e => e.result).length, 'with results');
}
