(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["braille-unicode-map"] = factory();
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
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

const ENC = {a:'⠁',b:'⠃',c:'⠉',d:'⠙',e:'⠑',f:'⠋',g:'⠛',h:'⠓',i:'⠊',j:'⠚',k:'⠅',l:'⠇',m:'⠍',n:'⠝',o:'⠕',p:'⠏',q:'⠟',r:'⠗',s:'⠎',t:'⠞',u:'⠥',v:'⠧',w:'⠺',x:'⠭',y:'⠽',z:'⠵',' ':'⠀',',':'⠂',';':'⠆',':':'⠒','.':'⠲','!':'⠖','?':'⠦','-':'⠤'};
  const DIG = {'1':'⠁','2':'⠃','3':'⠉','4':'⠙','5':'⠑','6':'⠋','7':'⠛','8':'⠓','9':'⠊','0':'⠚'};
  const DEC = Object.fromEntries(Object.entries(ENC).map(([k, v]) => [v, k]));
  const DDEC = Object.fromEntries(Object.entries(DIG).map(([k, v]) => [v, k]));
  function run(input, mode = 'Text to Grade-1 Braille') {
    assertInput(input);
    if (mode.startsWith('Braille')) {
      let out = '', num = false;
      for (const ch of Array.from(input)) {
        if (ch === '⠼') { num = true; continue; }
        if (ch === '⠀' || ch === ' ' || ch === '\n') { num = false; out += ch === '⠀' ? ' ' : ch; continue; }
        out += num && DDEC[ch] ? DDEC[ch] : (DEC[ch] ?? ch);
      }
      return out;
    }
    let out = '', inNum = false;
    for (const ch of Array.from(input.toLowerCase())) {
      if (DIG[ch]) { if (!inNum) { out += '⠼'; inNum = true; } out += DIG[ch]; }
      else { inNum = false; out += ENC[ch] ?? ch; }
    }
    return out;
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "hello world 2026",
      modes: ["Text to Grade-1 Braille","Braille to ASCII text"],
      code: false,
      placeholder: "Type text or paste Unicode Braille patterns…",
      limitText: 'Up to 100,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
