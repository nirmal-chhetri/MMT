(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['query-string'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const MAX_OUTPUT_CHARS = 1000000;
  const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const encoder = new TextEncoder();

  function assertInput(text) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 200,000 byte limit.');
    }
  }

  function assertSafeKey(key) {
    if (BLOCKED_KEYS.has(key)) {
      throw new Error(`Unsafe parameter name "${key}" is not permitted.`);
    }
  }

  function decodePart(str) {
    try {
      return decodeURIComponent(str.replace(/\+/g, ' '));
    } catch {
      throw new Error('Malformed percent-encoding in query string.');
    }
  }

  function parseQueryString(input) {
    assertInput(input);
    let raw = input.trim();
    if (!raw) return '{}';
    const hashIdx = raw.indexOf('#');
    if (hashIdx !== -1) raw = raw.slice(0, hashIdx);
    const qIdx = raw.indexOf('?');
    if (qIdx !== -1) {
      raw = raw.slice(qIdx + 1);
    } else if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw)) {
      return '{}';
    }
    if (!raw) return '{}';

    const result = Object.create(null);
    for (const part of raw.split('&')) {
      if (!part) continue;
      const eq = part.indexOf('=');
      const key = decodePart(eq === -1 ? part : part.slice(0, eq));
      const val = eq === -1 ? '' : decodePart(part.slice(eq + 1));
      assertSafeKey(key);
      if (Object.prototype.hasOwnProperty.call(result, key)) {
        const prev = result[key];
        if (Array.isArray(prev)) prev.push(val);
        else Object.defineProperty(result, key, { value: [prev, val], enumerable: true, writable: true, configurable: true });
      } else {
        Object.defineProperty(result, key, { value: val, enumerable: true, writable: true, configurable: true });
      }
    }
    const out = JSON.stringify(result, null, 2);
    if (out.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return out;
  }

  function encodeScalar(key, val) {
    if (val !== null && typeof val === 'object') {
      throw new Error(`Query parameter "${key}" must be a primitive or flat array.`);
    }
    const str = val === null || val === undefined ? '' : String(val);
    return `${encodeURIComponent(key)}=${encodeURIComponent(str)}`;
  }

  function buildQueryString(input) {
    assertInput(input);
    let data;
    try {
      data = JSON.parse(input);
    } catch {
      throw new Error('Invalid JSON. Provide a JSON object of query parameters.');
    }
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('JSON root must be an object of key-value pairs.');
    }
    const pairs = [];
    for (const key of Object.keys(data)) {
      assertSafeKey(key);
      const val = data[key];
      if (Array.isArray(val)) {
        for (const item of val) {
          pairs.push(encodeScalar(key, item));
        }
      } else {
        pairs.push(encodeScalar(key, val));
      }
    }
    const out = pairs.join('&');
    if (out.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return out;
  }

  function transformQueryString(input, mode = 'Parse to JSON') {
    return mode === 'Build query string' ? buildQueryString(input) : parseQueryString(input);
  }

  return {
    MAX_INPUT_BYTES,
    MAX_OUTPUT_CHARS,
    parseQueryString,
    buildQueryString,
    transformQueryString,
    panelConfig: {
      sample: 'https://mmt.invalid/search?q=tea+%26+coffee&tag=offline&tag=fast&emoji=%F0%9F%9A%80#results',
      modes: ['Parse to JSON', 'Build query string'],
      code: true,
      placeholder: 'Paste a URL, query string, or JSON object…',
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: transformQueryString
    }
  };
}));
