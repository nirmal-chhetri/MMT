(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["acronym-generator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 250000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 250,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

const STOP = new Set(['a','an','the','of','and','or','in','on','at','to','for','by','with']);
  function run(input, mode = 'Acronym (skip stop words)') {
    assertInput(input);
    const skip = mode.includes('skip stop');
    const dotted = mode.startsWith('Dotted');
    return input.replace(/\r\n?/g, '\n').split('\n').map(l => {
      const ws = l.match(/[\p{L}\p{N}]+/gu) || [];
      const kept = skip && ws.length > 2 ? ws.filter((w, i) => i === 0 || !STOP.has(w.toLowerCase())) : ws;
      const letters = kept.map(w => Array.from(w)[0].toUpperCase());
      return dotted ? (letters.length ? letters.join('.') + '.' : '') : letters.join('');
    }).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Micro Multi Tools\nHyper Text Transfer Protocol\nDo Not Repeat Yourself",
      modes: ["Acronym (skip stop words)","All-word initials","Dotted initials (A.B.C.)"],
      code: true,
      placeholder: "Paste one phrase per line…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
