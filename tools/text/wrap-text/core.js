(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["wrap-text"] = factory();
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

function wrapPara(para, width) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    const lines = [];
    let cur = '';
    for (const w of words) {
      if (!cur) { cur = w; continue; }
      if (Array.from(cur).length + 1 + Array.from(w).length <= width) {
        cur += ' ' + w;
      } else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines.join('\n');
  }
  function run(input, mode = 'Wrap at 80 chars') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n');
    const paras = norm.split(/\n\s*\n/);
    if (mode === 'Unwrap paragraphs') {
      return paras.map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n\n');
    }
    const width = Number(mode.match(/\d+/)?.[0]) || 80;
    return assertOutput(paras.map(p => wrapPara(p, width)).join('\n\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Client-side microtools keep your private documents on your own device and stay responsive even when completely offline on a phone or laptop.",
      modes: ["Wrap at 80 chars","Wrap at 72 chars","Wrap at 60 chars","Wrap at 40 chars","Unwrap paragraphs"],
      code: true,
      placeholder: "Paste text to wrap or unwrap…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
