(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["html-ol-list-gen"] = factory();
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
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

  const escHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function run(input, mode = 'Pretty <ol> list') {
    assertInput(input);
    const items = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim().replace(/^\d+[.)]\s+/, '')).filter(Boolean);
    const open = mode.startsWith('Reversed') ? '<ol reversed>' : '<ol>';
    if (!items.length) return open + '</ol>';
    if (mode.startsWith('Compact')) return open + items.map(i => '<li>' + escHtml(i) + '</li>').join('') + '</ol>';
    return open + '\n' + items.map(i => '  <li>' + escHtml(i) + '</li>').join('\n') + '\n</ol>';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Install Node\nRun build\nVerify browser",
      modes: ["Pretty <ol> list","Compact single-line <ol>","Reversed <ol reversed>"],
      code: true,
      placeholder: "Paste one step per line…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
