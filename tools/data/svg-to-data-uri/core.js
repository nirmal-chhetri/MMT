(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["svg-to-data-uri"] = factory();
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

function encodeMiniSvg(svg) {
    return svg
      .replace(/\s+/g, ' ')
      .replace(/> </g, '><')
      .trim()
      .replace(/"/g, "'")
      .replace(/%/g, '%25')
      .replace(/#/g, '%23')
      .replace(/</g, '%3C')
      .replace(/>/g, '%3E')
      .replace(/\{/g, '%7B')
      .replace(/\}/g, '%7D');
  }
  function run(input, mode = 'CSS url() (URL-encoded)') {
    assertInput(input);
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Paste <svg> markup or an SVG Data URI.');
    if (mode === 'Decode Data URI') {
      const m = /^(?:url\(\s*["']?)?data:image\/svg\+xml(?:;charset=[^;,]+)?(;base64)?,([^"')]+)(?:["']?\s*\))?$/i.exec(trimmed);
      if (!m) throw new Error('Enter a valid data:image/svg+xml Data URI.');
      if (m[1]) {
        try {
          const bytes = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
          return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        } catch { throw new Error('Invalid Base64 in SVG Data URI.'); }
      }
      try { return decodeURIComponent(m[2]); } catch { throw new Error('Malformed percent-encoding in SVG Data URI.'); }
    }
    if (!/<svg\b/i.test(trimmed)) throw new Error('Input must contain an <svg> root element.');
    if (/<script\b|\bon[a-z]+\s*=|javascript:/i.test(trimmed)) {
      throw new Error('Remove <script>, inline event handlers, and javascript: links before encoding (try MMT SVG Sanitizer first).');
    }
    if (mode === 'Base64 Data URI') {
      const bytes = enc.encode(trimmed);
      const b64 = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
      return assertOutput('data:image/svg+xml;base64,' + b64);
    }
    const uri = 'data:image/svg+xml,' + encodeMiniSvg(trimmed);
    return assertOutput(mode === 'Raw Data URI' ? uri : 'background-image: url("' + uri + '");');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"#2557DB\"/></svg>",
      modes: ["CSS url() (URL-encoded)","Raw Data URI","Base64 Data URI","Decode Data URI"],
      code: true,
      placeholder: "Paste safe <svg> markup or a data:image/svg+xml URI…",
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
