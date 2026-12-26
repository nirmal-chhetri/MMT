(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ascii-art-box"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 100,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const STYLES = {
    'Single Unicode (┌─┐)': ['┌','─','┐','│','└','┘'],
    'Double Unicode (╔═╗)': ['╔','═','╗','║','╚','╝'],
    'Rounded (╭─╮)': ['╭','─','╮','│','╰','╯'],
    'Classic ASCII (+-+)': ['+','-','+','|','+','+']
  };
  function run(input, mode = 'Single Unicode (┌─┐)') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    const w = Math.max(1, ...lines.map(l => Array.from(l).length));
    if (mode === 'Code banner (/* */)') {
      const bar = '*'.repeat(w + 4);
      return assertOutput(['/*' + bar, ...lines.map(l => ' * ' + l + ' '.repeat(w - Array.from(l).length) + ' *'), ' ' + bar + '*/'].join('\n'));
    }
    const [tl, h, tr, v, bl, br] = STYLES[mode] || STYLES['Single Unicode (┌─┐)'];
    const top = tl + h.repeat(w + 2) + tr;
    const bot = bl + h.repeat(w + 2) + br;
    const mid = lines.map(l => v + ' ' + l + ' '.repeat(w - Array.from(l).length) + ' ' + v);
    return assertOutput([top, ...mid, bot].join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "MMT Offline Tools\nZero network after load",
      modes: ["Single Unicode (┌─┐)","Double Unicode (╔═╗)","Rounded (╭─╮)","Classic ASCII (+-+)","Code banner (/* */)"],
      code: true,
      placeholder: "Type lines to frame inside a box…",
      limitText: 'Up to 100,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
