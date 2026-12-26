(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["homoglyph-detector"] = factory();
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

const MAP = {
    0x0430:['a','Cyrillic small a'],0x0435:['e','Cyrillic small ie'],0x043E:['o','Cyrillic small o'],
    0x0440:['p','Cyrillic small er'],0x0441:['c','Cyrillic small es'],0x0443:['y','Cyrillic small u'],
    0x0445:['x','Cyrillic small ha'],0x0456:['i','Cyrillic small byelorussian-ukrainian i'],0x0458:['j','Cyrillic small je'],
    0x0455:['s','Cyrillic small dze'],0x0410:['A','Cyrillic capital A'],0x0412:['B','Cyrillic capital Ve'],
    0x0415:['E','Cyrillic capital Ie'],0x041A:['K','Cyrillic capital Ka'],0x041C:['M','Cyrillic capital Em'],
    0x041D:['H','Cyrillic capital En'],0x041E:['O','Cyrillic capital O'],0x0420:['P','Cyrillic capital Er'],
    0x0421:['C','Cyrillic capital Es'],0x0422:['T','Cyrillic capital Te'],0x0425:['X','Cyrillic capital Ha'],
    0x03B1:['a','Greek small alpha'],0x03BF:['o','Greek small omicron'],0x03C1:['p','Greek small rho'],
    0x03BD:['v','Greek small nu'],0x0391:['A','Greek capital Alpha'],0x0392:['B','Greek capital Beta'],
    0x0395:['E','Greek capital Epsilon'],0x0397:['H','Greek capital Eta'],0x0399:['I','Greek capital Iota'],
    0x039A:['K','Greek capital Kappa'],0x039C:['M','Greek capital Mu'],0x039D:['N','Greek capital Nu'],
    0x039F:['O','Greek capital Omicron'],0x03A1:['P','Greek capital Rho'],0x03A4:['T','Greek capital Tau'],
    0x03A7:['X','Greek capital Chi'],0x2010:['-','Unicode hyphen'],0x2011:['-','Non-breaking hyphen'],
    0x2212:['-','Minus sign']
  };
  function lookalike(cp) {
    if (MAP[cp]) return MAP[cp];
    if (cp >= 0xFF01 && cp <= 0xFF5E) return [String.fromCharCode(cp - 0xFEE0), 'Fullwidth ASCII'];
    return null;
  }
  function run(input, mode = 'Audit & highlight confusables') {
    assertInput(input);
    const chars = Array.from(input);
    if (mode.startsWith('Skeleton')) {
      return chars.map(ch => {
        const hit = lookalike(ch.codePointAt(0));
        return hit ? hit[0] : ch;
      }).join('');
    }
    const findings = [];
    let vis = '';
    chars.forEach((ch, idx) => {
      const cp = ch.codePointAt(0);
      const hit = lookalike(cp);
      if (hit) {
        const hex = 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
        findings.push('Pos ' + (idx + 1) + ': ' + hex + ' (' + hit[1] + ') looks like ASCII "' + hit[0] + '"');
        vis += '[' + ch + '=' + hex + '->' + hit[0] + ']';
      } else {
        vis += ch;
      }
    });
    if (!findings.length) return 'No known homoglyphs or confusables detected.';
    return assertOutput('ALERT: ' + findings.length + ' confusable character(s) detected:\n' + findings.join('\n') + '\n\nHighlighted:\n' + vis);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "https://pаypal.example.invalid  (Cyrillic а U+0430) and οk (Greek ο)",
      modes: ["Audit & highlight confusables","Skeleton (ASCII confusables replaced)"],
      code: true,
      placeholder: "Paste domains, usernames, or code to scan for lookalike spoofing…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
