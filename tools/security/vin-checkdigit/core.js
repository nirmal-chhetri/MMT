(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["vin-checkdigit"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const TRANS = { A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9 };
  const WEIGHTS = [8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];
  function validateVin(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const vin = input.trim().replace(/[\s-]+/g, '').toUpperCase();
    if (vin.length !== 17) throw new Error(`VIN must be exactly 17 characters (got ${vin.length}).`);
    if (/[IOQ]/.test(vin)) throw new Error('VIN cannot contain the letters I, O, or Q.');
    if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) throw new Error('VIN must contain only A–Z (excluding I, O, Q) and 0–9.');
    let sum = 0;
    for (let i = 0; i < 17; i++) {
      const ch = vin[i];
      const val = ch >= '0' && ch <= '9' ? Number(ch) : TRANS[ch];
      sum += val * WEIGHTS[i];
    }
    const rem = sum % 11;
    const expected = rem === 10 ? 'X' : String(rem);
    const actual = vin[8];
    return {
      vin, validCheckDigit: actual === expected, actualCheckDigit: actual, expectedCheckDigit: expected,
      wmi: vin.slice(0, 3), vds: vin.slice(3, 9), vis: vin.slice(9, 17), modelYearCode: vin[9], plantCode: vin[10]
    };
  }
  function run(input, mode = 'Validate') {
    const r = validateVin(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `VIN        : ${r.vin}`,
      `Check digit: ${r.validCheckDigit ? 'VALID' : 'INVALID'} (pos 9 = ${r.actualCheckDigit}, expected ${r.expectedCheckDigit})`,
      `Segments   : WMI ${r.wmi} · VDS ${r.vds} · VIS ${r.vis}`,
      `Year/Plant : code ${r.modelYearCode} / plant ${r.plantCode}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, validateVin, run, panelConfig: {
    sample: '11111111111111111', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'Enter 17-character VIN (e.g., 1M8GDM9AXKP042788)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
