(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['aes-encrypt'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const ENVELOPE_PREFIX = 'MMT1:';
  const PBKDF2_ITERATIONS = 200000;
  const SALT_BYTES = 16;
  const IV_BYTES = 12;

  function bytesToBase64(u8) {
    const arr = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8);
    let bin = '';
    for (let i = 0; i < arr.length; i++) {
      bin += String.fromCharCode(arr[i]);
    }
    if (typeof btoa === 'function') return btoa(bin);
    return Buffer.from(arr).toString('base64');
  }

  function base64ToBytes(str) {
    if (typeof str !== 'string' || !str.length) throw new Error('Invalid Base64 data.');
    const clean = str.trim();
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) throw new Error('Invalid Base64 characters.');
    if (typeof atob === 'function') {
      const bin = atob(clean);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(clean, 'base64'));
  }

  function packEnvelope(salt, iv, ciphertext) {
    const s = salt instanceof Uint8Array ? salt : new Uint8Array(salt);
    const v = iv instanceof Uint8Array ? iv : new Uint8Array(iv);
    const c = ciphertext instanceof Uint8Array ? ciphertext : new Uint8Array(ciphertext);
    if (s.length !== SALT_BYTES) throw new Error('Salt must be 16 bytes.');
    if (v.length !== IV_BYTES) throw new Error('IV must be 12 bytes.');
    if (!c.length) throw new Error('Ciphertext cannot be empty.');
    return ENVELOPE_PREFIX + bytesToBase64(s) + ':' + bytesToBase64(v) + ':' + bytesToBase64(c);
  }

  function unpackEnvelope(text) {
    if (typeof text !== 'string') throw new Error('Enter an encrypted MMT1: envelope.');
    const clean = text.trim();
    if (!clean.startsWith(ENVELOPE_PREFIX)) {
      throw new Error('Encrypted text must start with MMT1:.');
    }
    const parts = clean.slice(ENVELOPE_PREFIX.length).split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid MMT1 envelope format.');
    }
    const salt = base64ToBytes(parts[0]);
    const iv = base64ToBytes(parts[1]);
    const ciphertext = base64ToBytes(parts[2]);
    if (salt.length !== SALT_BYTES) throw new Error('Envelope salt must be 16 bytes.');
    if (iv.length !== IV_BYTES) throw new Error('Envelope IV must be 12 bytes.');
    if (!ciphertext.length) throw new Error('Envelope ciphertext is empty.');
    return { salt, iv, ciphertext };
  }

  async function deriveAesKey(passphrase, salt, subtle) {
    const enc = new TextEncoder();
    const baseKey = await subtle.importKey(
      'raw',
      enc.encode(passphrase),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptText(plaintext, passphrase, subtle) {
    const api = subtle || (typeof globalThis !== 'undefined' && globalThis.crypto ? globalThis.crypto.subtle : null);
    if (!api) throw new Error('Web Crypto AES-GCM requires HTTPS or localhost.');
    if (typeof plaintext !== 'string' || !plaintext.length) throw new Error('Enter text to encrypt.');
    if (typeof passphrase !== 'string' || !passphrase.length) throw new Error('Enter a passphrase.');
    const salt = new Uint8Array(SALT_BYTES);
    const iv = new Uint8Array(IV_BYTES);
    globalThis.crypto.getRandomValues(salt);
    globalThis.crypto.getRandomValues(iv);
    const key = await deriveAesKey(passphrase, salt, api);
    const ctBuf = await api.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext));
    return packEnvelope(salt, iv, new Uint8Array(ctBuf));
  }

  async function decryptText(envelope, passphrase, subtle) {
    const api = subtle || (typeof globalThis !== 'undefined' && globalThis.crypto ? globalThis.crypto.subtle : null);
    if (!api) throw new Error('Web Crypto AES-GCM requires HTTPS or localhost.');
    if (typeof passphrase !== 'string' || !passphrase.length) throw new Error('Enter the passphrase.');
    const { salt, iv, ciphertext } = unpackEnvelope(envelope);
    const key = await deriveAesKey(passphrase, salt, api);
    let plainBuf;
    try {
      plainBuf = await api.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    } catch {
      throw new Error('Decryption failed. Check the passphrase or envelope text.');
    }
    return new TextDecoder().decode(plainBuf);
  }

  return {
    ENVELOPE_PREFIX,
    PBKDF2_ITERATIONS,
    bytesToBase64,
    base64ToBytes,
    packEnvelope,
    unpackEnvelope,
    encryptText,
    decryptText
  };
}));
