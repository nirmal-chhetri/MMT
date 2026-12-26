(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hsts-header-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const PRELOAD_MIN = 31536000;
  const enc = new TextEncoder();
  function buildHsts(input, mode = 'Preload Ready (2 yr)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const raw = input.trim();
    let maxAge = mode === 'Rollout Test (5 min)' ? 300 : mode === 'Standard (1 yr)' ? 31536000 : 63072000;
    let sub = mode !== 'Rollout Test (5 min)';
    let preload = mode === 'Preload Ready (2 yr)';
    if (raw) {
      const mAge = /(?:^|[,\s;]|max-age=)(\d+)/i.exec(raw);
      if (mAge) maxAge = Number(mAge[1]);
      if (/includeSubDomains/i.test(raw)) sub = true;
      if (/noSubDomains/i.test(raw)) sub = false;
      if (/preload/i.test(raw)) preload = true;
      if (/noPreload/i.test(raw)) preload = false;
    }
    if (!Number.isInteger(maxAge) || maxAge < 0 || maxAge > 315360000) throw new Error('max-age must be an integer between 0 and 315,360,000 seconds.');
    const parts = [`max-age=${maxAge}`];
    if (sub) parts.push('includeSubDomains');
    if (preload) parts.push('preload');
    const eligible = maxAge >= PRELOAD_MIN && sub && preload;
    const header = `Strict-Transport-Security: ${parts.join('; ')}`;
    const days = Number((maxAge / 86400).toFixed(1));
    return { header, maxAge, days, includeSubDomains: sub, preload, preloadEligible: eligible };
  }
  function run(input, mode = 'Preload Ready (2 yr)') {
    const r = buildHsts(input, mode);
    return [
      r.header,
      '',
      `Duration        : ${r.days} days (${r.maxAge}s)`,
      `Preload eligible: ${r.preloadEligible ? 'YES (meets >= 31,536,000s + includeSubDomains + preload)' : 'NO (requires >= 1 year, includeSubDomains, and preload)'}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, buildHsts, run, panelConfig: {
    sample: '63072000, includeSubDomains, preload', modes: ['Preload Ready (2 yr)', 'Standard (1 yr)', 'Rollout Test (5 min)'], code: true,
    placeholder: 'Optional custom max-age seconds (e.g., 63072000, includeSubDomains)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
