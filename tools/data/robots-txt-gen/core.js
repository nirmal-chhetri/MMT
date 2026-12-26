(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["robots-txt-gen"] = factory();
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

const AI_BOTS = ['GPTBot', 'CCBot', 'Google-Extended', 'ClaudeBot', 'Bytespider'];
  function cleanToken(s) { return s.replace(/[\r\n]+/g, '').trim(); }
  function run(input, mode = 'Standard robots.txt') {
    assertInput(input);
    const allows = [], disallows = [], sitemaps = [];
    let agent = '*', delay = '';
    for (const line of input.replace(/\r\n?/g, '\n').split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const eq = t.indexOf('=');
      if (eq === -1) continue;
      const k = t.slice(0, eq).trim().toLowerCase();
      const v = cleanToken(t.slice(eq + 1));
      if (!v) continue;
      if (k === 'agent' || k === 'user-agent') agent = v;
      else if (k === 'allow') allows.push(v);
      else if (k === 'disallow') disallows.push(v);
      else if (k === 'sitemap') {
        if (!/^https?:\/\//i.test(v)) throw new Error('Sitemap must start with http:// or https://.');
        sitemaps.push(v);
      } else if (k === 'delay' || k === 'crawl-delay') {
        if (!/^\d+$/.test(v)) throw new Error('Crawl-delay must be a non-negative integer.');
        delay = v;
      }
    }
    const out = ['User-agent: ' + agent];
    if (mode === 'Disallow all crawlers') {
      out.push('Disallow: /');
    } else {
      for (const a of allows) out.push('Allow: ' + a);
      if (!allows.length && !disallows.length) out.push('Allow: /');
      for (const d of disallows) out.push('Disallow: ' + d);
      if (delay) out.push('Crawl-delay: ' + delay);
      if (mode === 'Block AI training bots') {
        for (const bot of AI_BOTS) out.push('', 'User-agent: ' + bot, 'Disallow: /');
      }
    }
    if (sitemaps.length) {
      out.push('');
      for (const sm of sitemaps) out.push('Sitemap: ' + sm);
    }
    return out.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "sitemap=https://example.invalid/sitemap.xml\ndisallow=/admin/\ndisallow=/drafts/\ndelay=5",
      modes: ["Standard robots.txt","Block AI training bots","Disallow all crawlers"],
      code: true,
      placeholder: "Optional key=value lines: sitemap=..., disallow=/path, allow=/path, agent=*, delay=N…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
