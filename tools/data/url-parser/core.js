(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["url-parser"] = factory();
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

function run(input, mode = 'Readable breakdown') {
    assertInput(input);
    const raw = input.trim();
    if (!raw) throw new Error('Enter a URL to inspect.');
    let u;
    try { u = new URL(raw); } catch { throw new Error('Enter a valid absolute URL including scheme (e.g. https://example.invalid/path).'); }
    const params = [];
    for (const [k, v] of u.searchParams.entries()) params.push([k, v]);
    if (mode === 'JSON output') {
      return JSON.stringify({
        href: u.href, protocol: u.protocol, origin: u.origin,
        username: u.username, hostname: u.hostname, port: u.port,
        pathname: u.pathname, search: u.search, hash: u.hash,
        params
      }, null, 2);
    }
    const lines = [
      'Protocol: ' + u.protocol,
      'Origin:   ' + u.origin,
      'Hostname: ' + u.hostname,
      'Port:     ' + (u.port || '(default)'),
      'Pathname: ' + u.pathname,
      'Query:    ' + (u.search || '(none)'),
      'Hash:     ' + (u.hash || '(none)')
    ];
    if (params.length) {
      lines.push('', 'Query parameters (' + params.length + '):');
      for (const [k, v] of params) lines.push('  ' + k + ' = ' + v);
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "https://mmt.pages.dev:443/tools/url-parser/?ref=local&tag=web#section",
      modes: ["Readable breakdown","JSON output"],
      code: true,
      placeholder: "Paste a full URL (https://…)…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
