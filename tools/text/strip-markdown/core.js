(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["strip-markdown"] = factory();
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

function run(input, mode = 'Clean plain text') {
    assertInput(input);
    const keepUrl = mode === 'Keep link URLs in parens';
    let s = input.replace(/\r\n?/g, '\n');
    s = s.replace(/^```[^\n]*\n([\s\S]*?)^```[ \t]*$/gm, '$1');
    s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, keepUrl ? '$1 ($2)' : '$1');
    s = s.replace(/^#{1,6}\s+/gm, '');
    s = s.replace(/^>\s?/gm, '');
    s = s.replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '');
    s = s.replace(/^\s*(?:[-*_]){3,}\s*$/gm, '');
    s = s.replace(/`([^`]+)`/g, '$1');
    s = s.replace(/(\*\*|__)(.*?)\1/g, '$2');
    s = s.replace(/(\*|_)(.*?)\1/g, '$2');
    s = s.replace(/~~(.*?)~~/g, '$1');
    return s.replace(/\n{3,}/g, '\n\n').trim();
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "# Welcome to **MMT**\n\n> Built for *offline* speed with [zero network](https://example.invalid).\n\n- Item `one`\n- Item ~~two~~",
      modes: ["Clean plain text","Keep link URLs in parens"],
      code: false,
      placeholder: "Paste Markdown text to convert to plain text…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
