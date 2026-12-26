(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["morse-timing-wpm"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 32768;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 32,768 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

const LEN = {A:5,B:9,C:11,D:7,E:1,F:9,G:9,H:7,I:3,J:13,K:9,L:9,M:7,N:5,O:11,P:11,Q:13,R:7,S:5,T:3,U:7,V:9,W:9,X:11,Y:13,Z:11,'0':19,'1':17,'2':15,'3':13,'4':11,'5':9,'6':11,'7':13,'8':15,'9':17};
  function run(input, mode = 'PARIS timing + message duration') {
    assertInput(input);
    if (mode.startsWith('WPM reference')) {
      return [5,10,15,20,25,30,35,40].map(w => {
        const dit = 1200 / w;
        return String(w).padStart(2) + ' WPM  |  dit ' + dit.toFixed(1).padStart(5) + ' ms  |  dah ' + (dit*3).toFixed(1).padStart(5) + ' ms  |  word gap ' + (dit*7).toFixed(0).padStart(4) + ' ms';
      }).join('\n');
    }
    const norm = input.replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    const wpm = Number(sep !== -1 ? norm.slice(0, sep).trim() : (norm.match(/^\d+(?:\.\d+)?/)?.[0] || '20'));
    const msg = sep !== -1 ? norm.slice(sep + 5).trim() : 'PARIS';
    if (!Number.isFinite(wpm) || wpm < 1 || wpm > 200) throw new Error('WPM must be between 1 and 200.');
    const ditMs = 1200 / wpm;
    let units = 0;
    const words = msg.toUpperCase().split(/\s+/).filter(Boolean);
    words.forEach((w, wi) => {
      if (wi > 0) units += 7;
      let first = true;
      for (const ch of w) {
        if (LEN[ch]) { if (!first) units += 3; units += LEN[ch]; first = false; }
      }
    });
    const sec = (units * ditMs) / 1000;
    return [
      'Speed:             ' + wpm + ' WPM (PARIS standard)',
      'Dit (1 unit):      ' + ditMs.toFixed(1) + ' ms',
      'Dah (3 units):     ' + (ditMs * 3).toFixed(1) + ' ms',
      'Char gap (3u):     ' + (ditMs * 3).toFixed(1) + ' ms',
      'Word gap (7u):     ' + (ditMs * 7).toFixed(1) + ' ms',
      'Message units:     ' + units + ' dits',
      'Transmission time: ' + sec.toFixed(2) + ' sec'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "20\n---\nCQ CQ DE MMT K",
      modes: ["PARIS timing + message duration","WPM reference table (5–40 WPM)"],
      code: true,
      placeholder: "Line 1: WPM speed (e.g. 20), Line 2: ---, Line 3: message…",
      limitText: 'Up to 32,768 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
