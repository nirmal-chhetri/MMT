(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dockerfile-lint"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function lintDockerfile(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    const lines = input.split(/\r?\n/);
    const findings = [];
    let hasFrom = false, hasUser = false, lastUserRoot = false;
    for (let i = 0; i < lines.length; i++) {
      const ln = i + 1, t = lines[i].trim();
      if (!t || t.startsWith('#')) continue;
      if (/^FROM\s+/i.test(t)) {
        hasFrom = true;
        if (/:latest\b/i.test(t) || !/[:@]/.test(t.split(/\s+/)[1] || '')) findings.push({ line: ln, level: 'WARN', msg: 'Pin base image to an explicit version tag or @sha256 digest (avoid :latest).' });
      }
      if (/^USER\s+/i.test(t)) { hasUser = true; lastUserRoot = /^USER\s+(?:root|0)\b/i.test(t); }
      if (/^ADD\s+/i.test(t) && !/\.(?:tar|tgz|gz|bz2|xz)\b/i.test(t)) findings.push({ line: ln, level: 'WARN', msg: 'Prefer COPY over ADD unless auto-extracting a local tar archive.' });
      if (/^RUN\s+.*apt-get\s+install/i.test(t) && !/--no-install-recommends/.test(t)) findings.push({ line: ln, level: 'INFO', msg: 'Add --no-install-recommends and remove /var/lib/apt/lists/* to keep layers small.' });
      if (/^(?:ENV|ARG)\s+\S*(?:SECRET|PASSWORD|TOKEN|API_KEY)\s*=/i.test(t)) findings.push({ line: ln, level: 'HIGH', msg: 'Avoid baking secrets into ENV/ARG image layers (use BuildKit --mount=type=secret).' });
      if (/^RUN\s+.*\bsudo\b/i.test(t)) findings.push({ line: ln, level: 'WARN', msg: 'Avoid sudo inside Dockerfiles.' });
    }
    if (!hasFrom) findings.push({ line: 1, level: 'HIGH', msg: 'Missing required FROM instruction.' });
    if (!hasUser || lastUserRoot) findings.push({ line: lines.length, level: 'WARN', msg: 'Container runs as root — add a non-root USER instruction.' });
    return { ok: findings.every(f => f.level !== 'HIGH'), findings };
  }
  function run(input, mode = 'Report') {
    const r = lintDockerfile(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.findings.length) return 'PASS: No common Dockerfile security or size issues detected.';
    return [`Findings: ${r.findings.length}`, '', ...r.findings.map(f => `[${f.level}] Line ${f.line}: ${f.msg}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, lintDockerfile, run, panelConfig: { sample: 'FROM node:latest\nWORKDIR /app\nADD . .\nRUN apt-get update && apt-get install -y curl\nCMD ["node", "server.js"]', modes: ['Report', 'JSON'], code: true, placeholder: 'Paste Dockerfile contents to lint offline…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
