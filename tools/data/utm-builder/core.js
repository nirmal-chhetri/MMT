(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["utm-builder"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 16,384 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const UTM_KEYS = ['source', 'medium', 'campaign', 'term', 'content', 'id'];
  function run(input, mode = 'Build UTM URL') {
    assertInput(input);
    const raw = input.trim();
    if (!raw) throw new Error('Enter URL and UTM fields.');
    if (mode === 'Inspect UTM parameters') {
      let u;
      try { u = new URL(raw); } catch { throw new Error('Enter a valid URL to inspect UTM parameters.'); }
      const lines = ['Base URL: ' + u.origin + u.pathname];
      let found = 0;
      for (const k of UTM_KEYS) {
        const v = u.searchParams.get('utm_' + k);
        if (v !== null) { lines.push(('utm_' + k + ':').padEnd(14) + v); found++; }
      }
      if (!found) lines.push('No UTM parameters found.');
      return lines.join('\n');
    }
    const map = new Map();
    for (const line of raw.replace(/\r\n?/g, '\n').split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const eq = t.indexOf('=');
      if (eq === -1) throw new Error('Use "key=value" lines (e.g. url=https://example.invalid/).');
      map.set(t.slice(0, eq).trim().toLowerCase().replace(/^utm_/, ''), t.slice(eq + 1).trim());
    }
    const base = map.get('url');
    if (!base) throw new Error('Include a "url=https://..." line.');
    let u;
    try { u = new URL(base); } catch { throw new Error('Invalid base URL.'); }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('Base URL must use http:// or https://.');
    for (const k of UTM_KEYS) {
      const v = map.get(k);
      if (v) u.searchParams.set('utm_' + k, v);
    }
    return u.toString();
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "url=https://mmt.pages.dev/\nsource=newsletter\nmedium=email\ncampaign=wave4_launch\ncontent=hero_link",
      modes: ["Build UTM URL","Inspect UTM parameters"],
      code: true,
      placeholder: "key=value lines (url, source, medium, campaign, term, content) or full URL…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
