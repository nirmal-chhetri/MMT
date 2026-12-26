(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["utm-stripper"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 200,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

const TRACKERS = /^(?:utm_[a-z0-9_]+|fbclid|gclid|dclid|msclkid|yclid|twclid|igshid|mc_cid|mc_eid|ref_src|ref_url|_hsenc|_hsmi|vero_id|oly_anon_id|oly_enc_id|mkt_tok|si)$/i;
  function cleanOne(raw, stripAll) {
    let u;
    try { u = new URL(raw.trim()); } catch { throw new Error('Invalid URL: "' + raw.trim() + '".'); }
    if (!/^https?:$/i.test(u.protocol)) throw new Error('URL must use http:// or https://.');
    const removed = [];
    for (const k of [...u.searchParams.keys()]) {
      if (stripAll || TRACKERS.test(k)) { removed.push(k); u.searchParams.delete(k); }
    }
    return { clean: u.toString(), removed };
  }
  function run(input, mode = 'Strip known trackers (keep app params)') {
    assertInput(input);
    const urls = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    if (!urls.length) return '';
    const all = mode.includes('ALL');
    const results = urls.map(u => cleanOne(u, all));
    if (mode.startsWith('Report')) {
      return results.map(r => r.clean + '  [removed: ' + (r.removed.length ? r.removed.join(', ') : 'none') + ']').join('\n');
    }
    return results.map(r => r.clean).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "https://example.invalid/guide?id=42&utm_source=newsletter&utm_medium=email&fbclid=abc123\nhttps://example.invalid/docs?gclid=xyz&page=2",
      modes: ["Strip known trackers (keep app params)","Strip ALL query parameters","Report removed trackers"],
      code: true,
      placeholder: "Paste one or more URLs with tracking parameters…",
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
