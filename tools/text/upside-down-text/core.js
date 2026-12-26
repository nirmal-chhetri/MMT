(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["upside-down-text"] = factory();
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

const FWD = {
    a:'ɐ',b:'q',c:'ɔ',d:'p',e:'ǝ',f:'ɟ',g:'ƃ',h:'ɥ',i:'ᴉ',j:'ɾ',k:'ʞ',l:'l',m:'ɯ',n:'u',o:'o',p:'d',q:'b',r:'ɹ',s:'s',t:'ʇ',u:'n',v:'ʌ',w:'ʍ',x:'x',y:'ʎ',z:'z',
    A:'∀',B:'𐐒',C:'Ɔ',D:'ᗡ',E:'Ǝ',F:'Ⅎ',G:'⅁',H:'H',I:'I',J:'ſ',K:'⋊',L:'˥',M:'W',N:'N',O:'O',P:'Ԁ',Q:'Ό',R:'ᴚ',S:'S',T:'⊥',U:'∩',V:'Λ',W:'M',X:'X',Y:'⅄',Z:'Z',
    '1':'Ɩ','2':'ᄅ','3':'Ɛ','4':'ㄣ','5':'ϛ','6':'9','7':'ㄥ','8':'8','9':'6','0':'0',
    '.':'˙',',':"'","'":',','"':'„','!':'¡','?':'¿','(':')',')':'(','[':']',']':'[','{':'}','}':'{','<':'>','>':'<','_':'‾'
  };
  const REV = Object.create(null);
  for (const [k, v] of Object.entries(FWD)) if (!REV[v]) REV[v] = k;
  function mapChars(str, table, rev) {
    const mapped = Array.from(str).map(c => table[c] || c);
    return (rev ? mapped.reverse() : mapped).join('');
  }
  function run(input, mode = 'Flip & reverse') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    if (mode === 'Flip in place') return lines.map(l => mapChars(l, FWD, false)).join(eol);
    if (mode === 'Restore flipped') return lines.map(l => mapChars(l, REV, true)).join(eol);
    return lines.map(l => mapChars(l, FWD, true)).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Hello MMT 2026!",
      modes: ["Flip & reverse","Flip in place","Restore flipped"],
      code: false,
      placeholder: "Type text to flip upside down…",
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
