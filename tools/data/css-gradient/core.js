(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-gradient"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 8192;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 8,192 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const COLOR_RE = /^(?:#[0-9a-f]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)|[a-z]+)(?:\s+\d+(?:\.\d+)?(?:%|px|deg))?$/i;
  function run(input, mode = 'Linear gradient') {
    assertInput(input);
    const parts = input.split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) throw new Error('Enter at least two color stops separated by commas (e.g. 135deg, #2557DB, #176B50).');
    let angle = '135deg';
    let stops = parts;
    if (/^(?:-?\d+(?:\.\d+)?(?:deg|turn|rad)|to\s+(?:top|bottom|left|right)(?:\s+(?:top|bottom|left|right))?)$/i.test(parts[0])) {
      angle = parts[0];
      stops = parts.slice(1);
    }
    if (stops.length < 2) throw new Error('Provide at least two color stops after the angle.');
    for (const s of stops) {
      if (!COLOR_RE.test(s)) throw new Error('Invalid color stop "' + s + '". Use hex, rgb(), hsl(), or named colors.');
    }
    const stopStr = stops.join(', ');
    let fn;
    if (mode === 'Radial gradient') fn = 'radial-gradient(circle, ' + stopStr + ')';
    else if (mode === 'Conic gradient') fn = 'conic-gradient(from ' + (/deg|turn|rad/i.test(angle) ? angle : '0deg') + ', ' + stopStr + ')';
    else if (mode === 'Repeating linear') fn = 'repeating-linear-gradient(' + angle + ', ' + stopStr + ')';
    else fn = 'linear-gradient(' + angle + ', ' + stopStr + ')';
    return 'background-color: ' + stops[0].split(/\s+/)[0] + ';\nbackground-image: ' + fn + ';';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "135deg, #2557DB 0%, #6B4CE6 50%, #176B50 100%",
      modes: ["Linear gradient","Radial gradient","Conic gradient","Repeating linear"],
      code: true,
      placeholder: "angle (optional), color stops separated by commas (e.g. 90deg, #2557DB, #176B50)…",
      limitText: 'Up to 8,192 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
