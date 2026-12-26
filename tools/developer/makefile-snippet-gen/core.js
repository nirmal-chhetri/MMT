(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["makefile-snippet-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  function buildMakefile(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const lines = input.trim() ? input.trim().split(/\r?\n/).filter(Boolean) : ['build: node scripts/build.mjs', 'test: node --test', 'clean: rm -rf dist'];
    const targets = [];
    for (const ln of lines) {
      const idx = ln.indexOf(':');
      if (idx === -1) throw new Error(`Use "target: command" format (got "${ln}").`);
      const name = ln.slice(0, idx).trim(), cmd = ln.slice(idx + 1).trim();
      if (!/^[a-zA-Z0-9._-]+$/.test(name) || !cmd) throw new Error(`Invalid target/command on "${ln}".`);
      targets.push({ name, cmd });
    }
    const phony = ['help', ...targets.map(t => t.name)].join(' ');
    const out = ['SHELL := /usr/bin/env bash', '.SHELLFLAGS := -euo pipefail -c', '.DEFAULT_GOAL := help', `.PHONY: ${phony}`, '', 'help: ## Show available targets', "\t@awk -F ':.*?## ' '/^[a-zA-Z0-9._-]+:.*## /{printf \"  %-14s %s\\n\", $$1, $$2}' $(MAKEFILE_LIST)"];
    for (const t of targets) out.push('', `${t.name}: ## Run ${t.name}`, `\t${t.cmd}`);
    return out.join('\n') + '\n';
  }
  return { MAX_INPUT_BYTES, buildMakefile, panelConfig: { sample: 'build: node scripts/build.mjs\ntest: node --test\nlint: node scripts/validate-catalog.mjs', modes: ['Makefile'], code: true, placeholder: 'One "target: command" per line…', limitText: 'Up to 2,048 bytes · tab-indented', maxInputBytes: MAX_INPUT_BYTES, run: buildMakefile } };
}));
