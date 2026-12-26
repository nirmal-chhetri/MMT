(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["prefix-suffix-lines"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function run(input, mode = 'Custom (prefix | suffix\n---\ntext)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const norm = input.replace(/\r\n?/g, '\n');
    let pre = '', suf = '', body = norm;
    if (mode === 'Bullet list (- )') pre = '- ';
    else if (mode === 'Markdown quote (> )') pre = '> ';
    else if (mode === 'Checklist (- [ ] )') pre = '- [ ] ';
    else {
      const sep = norm.indexOf('\n---\n');
      if (sep === -1) throw new Error('Enter "prefix | suffix" on line 1, then "---", then your lines below.');
      const header = norm.slice(0, sep);
      const bar = header.indexOf('|');
      pre = bar === -1 ? header : header.slice(0, bar);
      suf = bar === -1 ? '' : header.slice(bar + 1);
      body = norm.slice(sep + 5);
    }
    return assertOutput(body.split('\n').map(l => pre + l + suf).join(eol));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "- [ ]  |  (todo)\n---\nAudit CSP\nVerify offline mode\nCheck mobile layout",
      modes: ["Custom (prefix | suffix\\n---\\ntext)","Bullet list (- )","Markdown quote (> )","Checklist (- [ ] )"],
      code: true,
      placeholder: "For custom mode: prefix | suffix, then ---, then lines…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
