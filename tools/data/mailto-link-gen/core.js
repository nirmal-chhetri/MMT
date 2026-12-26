(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["mailto-link-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 65,536 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const escHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function run(input, mode = 'Mailto URI + HTML snippet') {
    assertInput(input);
    const kv = { to: '', cc: '', bcc: '', subject: '', body: '' };
    let curKey = null;
    for (const l of input.replace(/\r\n?/g, '\n').split('\n')) {
      const m = /^(to|cc|bcc|subject|body)\s*:\s*(.*)$/i.exec(l);
      if (m) { curKey = m[1].toLowerCase(); kv[curKey] = m[2].trim(); }
      else if (curKey === 'body') { kv.body += (kv.body ? '\n' : '') + l; }
    }
    if (!kv.to) throw new Error('Include a "to: address@example.invalid" line.');
    const cleanTo = kv.to.split(',').map(s => s.trim()).filter(Boolean).join(',');
    const params = [];
    for (const k of ['cc', 'bcc', 'subject', 'body']) {
      if (kv[k]) params.push(k + '=' + encodeURIComponent(kv[k]));
    }
    const uri = 'mailto:' + cleanTo + (params.length ? '?' + params.join('&') : '');
    if (mode === 'Mailto URI only') return uri;
    const html = '<a href="' + escHtml(uri) + '">Email ' + escHtml(cleanTo) + '</a>';
    return 'URI:\n' + uri + '\n\nHTML:\n' + html;
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "to: support@example.invalid\ncc: team@example.invalid\nsubject: Bug report: offline mode\nbody: Steps to reproduce:\n1. Open tool",
      modes: ["Mailto URI + HTML snippet","Mailto URI only"],
      code: true,
      placeholder: "Enter to:, cc:, bcc:, subject:, body: lines…",
      limitText: 'Up to 65,536 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
