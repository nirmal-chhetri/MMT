(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['basic-auth'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

  function assertSize(text) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 16,384 byte limit.');
    }
  }

  function encodeBasicAuth(input) {
    assertSize(input);
    if (!input) throw new Error('Enter credentials as username:password.');
    if (/[\r\n]/.test(input)) {
      throw new Error('Credentials must not contain CR/LF newline characters.');
    }
    const colon = input.indexOf(':');
    if (colon === -1) {
      throw new Error('Use username:password format separated by a colon (:).');
    }
    const bytes = encoder.encode(input);
    const b64 = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
    return `Authorization: Basic ${b64}`;
  }

  function decodeBasicAuth(input) {
    assertSize(input);
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Paste an "Authorization: Basic …" header or Base64 token.');
    const token = trimmed
      .replace(/^Authorization\s*:\s*/i, '')
      .replace(/^Basic\s+/i, '')
      .trim();
    if (!token || !/^[A-Za-z0-9+/]+={0,2}$/.test(token)) {
      throw new Error('Invalid Base64 Basic Auth token.');
    }
    let decoded;
    try {
      const bin = atob(token);
      decoded = decoder.decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
    } catch {
      throw new Error('Basic Auth token is not valid UTF-8 Base64.');
    }
    const colon = decoded.indexOf(':');
    if (colon === -1) {
      throw new Error('Decoded Basic Auth string is missing the ":" separator (RFC 7617).');
    }
    const username = decoded.slice(0, colon);
    const password = decoded.slice(colon + 1);
    return { username, password, credentials: decoded };
  }

  function transformBasicAuth(input, mode = 'Encode') {
    if (mode === 'Decode') {
      const res = decodeBasicAuth(input);
      return `Username   : ${res.username}\nPassword   : ${res.password}\nCredentials: ${res.credentials}`;
    }
    return encodeBasicAuth(input);
  }

  return {
    MAX_INPUT_BYTES,
    encodeBasicAuth,
    decodeBasicAuth,
    transformBasicAuth,
    panelConfig: {
      sample: 'aladdin:open:sesame',
      modes: ['Encode', 'Decode'],
      code: true,
      placeholder: 'Enter username:password or paste "Authorization: Basic …"…',
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: transformBasicAuth
    }
  };
}));
