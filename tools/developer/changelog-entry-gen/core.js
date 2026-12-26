(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["changelog-entry-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const MAP = { feat:'Added', fix:'Fixed', perf:'Changed', refactor:'Changed', docs:'Changed', security:'Security', revert:'Removed' };
  const enc = new TextEncoder();
  function buildChangelog(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 65,536 byte limit.');
    const lines = input.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Paste version header (optional) and Conventional Commit lines.');
    let version = 'Unreleased', date = 'YYYY-MM-DD', startIdx = 0;
    const vm = /^v?(\d+\.\d+\.\d+(?:-[\w.-]+)?)(?:\s*,\s*(\d{4}-\d{2}-\d{2}))?$/.exec(lines[0]);
    if (vm) { version = vm[1]; if (vm[2]) date = vm[2]; startIdx = 1; }
    const buckets = { Added: [], Changed: [], Fixed: [], Security: [], Removed: [] };
    for (const ln of lines.slice(startIdx)) {
      const m = /^([a-z]+)(?:\(([^)]+)\))?!?\s*:\s*(.+)$/i.exec(ln);
      if (m) {
        const sec = MAP[m[1].toLowerCase()] || 'Changed';
        buckets[sec].push(m[2] ? `**${m[2]}**: ${m[3]}` : m[3]);
      } else {
        buckets.Changed.push(ln.replace(/^[-*]\s*/, ''));
      }
    }
    const out = [`## [${version}] - ${date}`];
    for (const [sec, items] of Object.entries(buckets)) {
      if (!items.length) continue;
      out.push('', `### ${sec}`, ...items.map(x => '- ' + x));
    }
    return out.join('\n') + '\n';
  }
  return { MAX_INPUT_BYTES, buildChangelog, panelConfig: { sample: '1.2.0, 2026-06-15\nfeat(search): add partitioned search index\nfix(time): clamp leap-year month ends\nsecurity(csp): tighten frame-ancestors', modes: ['Markdown'], code: true, placeholder: 'Optional line 1: 1.2.0, 2026-06-15\nLines 2+: feat/fix/security commits…', limitText: 'Up to 65,536 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildChangelog } };
}));
