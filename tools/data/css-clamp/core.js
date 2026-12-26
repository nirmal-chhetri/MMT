(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-clamp"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 2,048 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function n4(x) { const v = Number(x.toFixed(4)); return Object.is(v, -0) ? 0 : v; }
  function run(input, mode = 'REM output (16px root)') {
    assertInput(input);
    const nums = input.split(/[\s,;]+/).filter(Boolean).map(Number);
    if (nums.length < 4 || nums.slice(0, 4).some(n => !Number.isFinite(n))) {
      throw new Error('Enter 4 numbers: minPx, maxPx, minViewportPx, maxViewportPx (e.g. 16, 32, 360, 1280).');
    }
    const [minPx, maxPx, minVw, maxVw] = nums;
    if (minVw <= 0 || maxVw <= minVw) throw new Error('maxViewportPx must be greater than minViewportPx (> 0).');
    if (minPx < 0 || maxPx < 0 || minPx === maxPx) throw new Error('minPx and maxPx must be non-negative and distinct.');
    const rootPx = nums[4] && Number.isFinite(nums[4]) && nums[4] > 0 ? nums[4] : 16;
    const slope = (maxPx - minPx) / (maxVw - minVw);
    const yIntPx = minPx - slope * minVw;
    const vwPart = n4(slope * 100) + 'vw';
    const lo = Math.min(minPx, maxPx), hi = Math.max(minPx, maxPx);
    let expr;
    if (mode === 'PX output') {
      const sign = yIntPx >= 0 ? ' + ' : ' - ';
      expr = 'clamp(' + n4(lo) + 'px, ' + n4(Math.abs(yIntPx)) + 'px' + (slope >= 0 ? ' + ' : ' - ') + n4(Math.abs(slope * 100)) + 'vw, ' + n4(hi) + 'px)';
      if (yIntPx < 0) expr = 'clamp(' + n4(lo) + 'px, ' + vwPart + sign + n4(Math.abs(yIntPx)) + 'px, ' + n4(hi) + 'px)';
    } else {
      const yRem = yIntPx / rootPx;
      const mid = yRem >= 0 ? n4(yRem) + 'rem + ' + vwPart : vwPart + ' - ' + n4(Math.abs(yRem)) + 'rem';
      expr = 'clamp(' + n4(lo / rootPx) + 'rem, ' + mid + ', ' + n4(hi / rootPx) + 'rem)';
    }
    if (mode === 'CSS variable snippet') {
      return ':root {\n  --fluid-size: ' + expr + ';\n}';
    }
    return 'font-size: ' + expr + ';\n/* Viewport: ' + minVw + 'px (' + minPx + 'px) -> ' + maxVw + 'px (' + maxPx + 'px) */';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "16, 32, 360, 1280",
      modes: ["REM output (16px root)","PX output","CSS variable snippet"],
      code: true,
      placeholder: "minPx, maxPx, minViewportPx, maxViewportPx (e.g. 16, 32, 360, 1280)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
