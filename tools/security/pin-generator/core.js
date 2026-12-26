(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pin-generator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function randomDigit() {
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable.');
    }
    const buf = new Uint8Array(1);
    while (true) {
      globalThis.crypto.getRandomValues(buf);
      if (buf[0] < 250) return buf[0] % 10; // Exact unbiased 250 = 25 * 10
    }
  }
  function isWeakPin(pin) {
    if (/^(\d)\1+$/.test(pin)) return true;
    let asc = true, desc = true;
    for (let i = 1; i < pin.length; i++) {
      const d = pin.charCodeAt(i) - pin.charCodeAt(i - 1);
      if (d !== 1) asc = false;
      if (d !== -1) desc = false;
    }
    return asc || desc;
  }
  function generatePins(input, mode = 'Standard PINs') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[\s,;x×]+/).filter(Boolean) : ['6', '5'];
    if (parts.length > 2) throw new Error('Enter digits (4–16) and optional count (1–50), e.g., "6, 5".');
    const digits = Number(parts[0]);
    const count = parts.length === 2 ? Number(parts[1]) : 5;
    if (!Number.isInteger(digits) || digits < 4 || digits > 16) throw new Error('PIN length must be an integer between 4 and 16 digits.');
    if (!Number.isInteger(count) || count < 1 || count > 50) throw new Error('Count must be an integer between 1 and 50.');
    const avoidWeak = mode === 'Avoid repeats/sequences';
    const out = [];
    for (let i = 0; i < count; i++) {
      let pin = '';
      for (let tries = 0; tries < 64; tries++) {
        pin = '';
        for (let d = 0; d < digits; d++) pin += String(randomDigit());
        if (!avoidWeak || !isWeakPin(pin)) break;
      }
      out.push(pin);
    }
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, isWeakPin, generatePins, panelConfig: {
    sample: '6, 5', modes: ['Standard PINs', 'Avoid repeats/sequences'], code: true,
    placeholder: 'Digits (4–16) and optional count (1–50), e.g., 6, 5…', limitText: '4–16 digits · 1–50 PINs · unbiased CSPRNG', maxInputBytes: MAX_INPUT_BYTES, run: generatePins
  } };
}));
