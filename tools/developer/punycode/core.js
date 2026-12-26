(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["punycode"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const BASE = 36, TMIN = 1, TMAX = 26, SKEW = 38, DAMP = 700, MAX_INT = 0x7fffffff;
  const enc = new TextEncoder();

  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
  }
  function adapt(delta, numPoints, firstTime) {
    delta = firstTime ? Math.floor(delta / DAMP) : (delta >> 1);
    delta += Math.floor(delta / numPoints);
    let k = 0;
    while (delta > (((BASE - TMIN) * TMAX) >> 1)) { delta = Math.floor(delta / (BASE - TMIN)); k += BASE; }
    return k + Math.floor(((BASE - TMIN + 1) * delta) / (delta + SKEW));
  }
  const digitToBasic = d => d + 22 + 75 * (d < 26 ? 1 : 0);
  function basicToDigit(cp) {
    if (cp >= 48 && cp <= 57) return cp - 22;
    if (cp >= 65 && cp <= 90) return cp - 65;
    if (cp >= 97 && cp <= 122) return cp - 97;
    return BASE;
  }
  function encodeLabel(str) {
    const cps = Array.from(str, c => c.codePointAt(0));
    const out = [];
    for (const cp of cps) if (cp < 0x80) out.push(String.fromCharCode(cp));
    const basicLen = out.length;
    let handled = basicLen;
    if (basicLen > 0) out.push('-');
    let n = 128, delta = 0, bias = 72;
    while (handled < cps.length) {
      let m = MAX_INT;
      for (const cp of cps) if (cp >= n && cp < m) m = cp;
      if (m - n > Math.floor((MAX_INT - delta) / (handled + 1))) throw new Error('Punycode overflow.');
      delta += (m - n) * (handled + 1);
      n = m;
      for (const cp of cps) {
        if (cp < n && ++delta > MAX_INT) throw new Error('Punycode overflow.');
        if (cp === n) {
          let q = delta;
          for (let k = BASE; ; k += BASE) {
            const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
            if (q < t) break;
            out.push(String.fromCharCode(digitToBasic(t + ((q - t) % (BASE - t)))));
            q = Math.floor((q - t) / (BASE - t));
          }
          out.push(String.fromCharCode(digitToBasic(q)));
          bias = adapt(delta, handled + 1, handled === basicLen);
          delta = 0;
          handled++;
        }
      }
      delta++; n++;
    }
    return out.join('');
  }
  function decodeLabel(input) {
    const out = [];
    const basic = input.lastIndexOf('-');
    let idx = 0;
    if (basic > 0) {
      for (let j = 0; j < basic; j++) {
        const cp = input.charCodeAt(j);
        if (cp >= 0x80) throw new Error('Invalid non-ASCII character in Punycode input.');
        out.push(cp);
      }
      idx = basic + 1;
    }
    let n = 128, i = 0, bias = 72;
    while (idx < input.length) {
      const oldi = i;
      let w = 1;
      for (let k = BASE; ; k += BASE) {
        if (idx >= input.length) throw new Error('Truncated Punycode sequence.');
        const digit = basicToDigit(input.charCodeAt(idx++));
        if (digit >= BASE) throw new Error('Invalid Punycode character.');
        if (digit > Math.floor((MAX_INT - i) / w)) throw new Error('Punycode integer overflow.');
        i += digit * w;
        const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
        if (digit < t) break;
        if (w > Math.floor(MAX_INT / (BASE - t))) throw new Error('Punycode weight overflow.');
        w *= (BASE - t);
      }
      const nextLen = out.length + 1;
      bias = adapt(i - oldi, nextLen, oldi === 0);
      if (Math.floor(i / nextLen) > MAX_INT - n) throw new Error('Punycode code point overflow.');
      n += Math.floor(i / nextLen);
      i %= nextLen;
      if (n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) throw new Error('Decoded Punycode code point is invalid.');
      out.splice(i++, 0, n);
    }
    return String.fromCodePoint(...out);
  }
  function toAsciiDomain(domain) {
    assertSize(domain);
    const trimmed = domain.trim();
    if (!trimmed) throw new Error('Enter a domain name (e.g., münchen.de).');
    return trimmed.split('.').map(lbl => (/[^\x00-\x7f]/.test(lbl) ? 'xn--' + encodeLabel(lbl.toLowerCase()) : lbl)).join('.');
  }
  function toUnicodeDomain(domain) {
    assertSize(domain);
    const trimmed = domain.trim();
    if (!trimmed) throw new Error('Enter an ASCII/Punycode domain (e.g., xn--mnchen-3ya.de).');
    return trimmed.split('.').map(lbl => (/^xn--/i.test(lbl) ? decodeLabel(lbl.slice(4).toLowerCase()) : lbl)).join('.');
  }
  function run(input, mode = 'Encode') { return mode === 'Decode' ? toUnicodeDomain(input) : toAsciiDomain(input); }
  return { MAX_INPUT_BYTES, encodeLabel, decodeLabel, toAsciiDomain, toUnicodeDomain, run, panelConfig: {
    sample: 'münchen.de', modes: ['Encode', 'Decode'], code: true,
    placeholder: 'Enter IDN domain (münchen.de) or xn--…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
