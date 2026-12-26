(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["canonical-tag-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 32768;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 32,768 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

  const escHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function normUrl(raw, keepQuery) {
    let u;
    try { u = new URL(raw.trim()); } catch { throw new Error('Invalid URL: "' + raw.trim() + '".'); }
    if (!/^https?:$/i.test(u.protocol)) throw new Error('Canonical URL must use http:// or https://.');
    u.hash = '';
    if (!keepQuery) u.search = '';
    return u.toString();
  }
  function run(input, mode = 'HTML <link rel="canonical"> (strip query & hash)') {
    assertInput(input);
    const urls = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    if (!urls.length) throw new Error('Enter at least one http(s):// URL.');
    const keepQ = mode === 'Keep query params';
    const hdr = mode === 'HTTP Link header';
    return urls.map(raw => {
      const c = normUrl(raw, keepQ);
      return hdr ? 'Link: <' + c + '>; rel="canonical"' : '<link rel="canonical" href="' + escHtml(c) + '">';
    }).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "https://Example.INVALID/tools/json/?utm_source=demo#top",
      modes: ["HTML <link rel=\"canonical\"> (strip query & hash)","Keep query params","HTTP Link header"],
      code: true,
      placeholder: "Paste one or more http(s):// URLs…",
      limitText: 'Up to 32,768 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
