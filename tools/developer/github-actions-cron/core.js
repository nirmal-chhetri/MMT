(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["github-actions-cron"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const PRESETS = { 'Nightly 02:00 UTC': '0 2 * * *', 'Every 6 hours': '0 */6 * * *', 'Weekdays 09:00 UTC': '0 9 * * 1-5', 'Weekly Mon 03:00 UTC': '0 3 * * 1' };
  function buildGhaCron(input, mode = 'Nightly 02:00 UTC') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const expr = input.trim() || PRESETS[mode] || '0 2 * * *';
    const parts = expr.split(/\s+/);
    if (parts.length !== 5 || parts.some(p => !/^[0-9*,/-]+$/.test(p))) throw new Error('GitHub Actions cron must be a 5-field POSIX UTC expression (min hr dom mon dow).');
    return ['name: Scheduled Check', '', 'on:', '  schedule:', `    - cron: '${parts.join(' ')}' # UTC`, '  workflow_dispatch:', '', 'permissions:', '  contents: read', '', 'jobs:', '  run:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: npm test', ''].join('\n');
  }
  return { MAX_INPUT_BYTES, PRESETS, buildGhaCron, panelConfig: { sample: '0 2 * * *', modes: Object.keys(PRESETS), code: true, placeholder: '5-field UTC cron (leave blank for preset)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildGhaCron } };
}));
