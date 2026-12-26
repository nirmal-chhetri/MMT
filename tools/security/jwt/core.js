(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['jwt'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const VERIFICATION_NOTICE = 'Offline inspection only: decoding does NOT verify the cryptographic signature or trust of this token.';
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

  function decodeBase64Url(segment, label) {
    if (!segment) {
      throw new Error(`JWT ${label} segment is empty.`);
    }
    if (!/^[A-Za-z0-9_-]+={0,2}$/.test(segment)) {
      throw new Error(`JWT ${label} contains invalid Base64URL characters.`);
    }
    let b64 = segment.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    try {
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
      return decoder.decode(bytes);
    } catch {
      throw new Error(`JWT ${label} is not valid UTF-8 Base64URL.`);
    }
  }

  function parseJsonObject(jsonText, label) {
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new Error(`JWT ${label} is not valid JSON.`);
    }
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error(`JWT ${label} must be a JSON object.`);
    }
    return parsed;
  }

  function formatEpochClaim(seconds) {
    if (typeof seconds !== 'number' || !Number.isFinite(seconds)) return null;
    const ms = seconds * 1000;
    if (Math.abs(ms) > 8.64e15) return null;
    return new Date(ms).toISOString();
  }

  function decodeJwt(token, nowMs = Date.now()) {
    if (typeof token !== 'string') throw new TypeError('Token must be a string.');
    if (encoder.encode(token).length > MAX_INPUT_BYTES) {
      throw new Error('Token exceeds the 65,536 byte limit.');
    }

    const stripped = token.trim().replace(/^Bearer\s+/i, '');
    if (!stripped) {
      throw new Error('Paste a 3-part JWT (header.payload.signature).');
    }

    const parts = stripped.split('.');
    if (parts.length !== 3) {
      throw new Error('A JWT must have exactly 3 dot-separated segments (header.payload.signature).');
    }

    const [rawHeader, rawPayload, rawSignature] = parts;
    if (rawSignature && !/^[A-Za-z0-9_-]+={0,2}$/.test(rawSignature)) {
      throw new Error('JWT signature contains invalid Base64URL characters.');
    }
    const header = parseJsonObject(decodeBase64Url(rawHeader, 'header'), 'header');
    const payload = parseJsonObject(decodeBase64Url(rawPayload, 'payload'), 'payload');

    const iatIso = formatEpochClaim(payload.iat);
    const nbfIso = formatEpochClaim(payload.nbf);
    const expIso = formatEpochClaim(payload.exp);

    const hasExp = typeof payload.exp === 'number' && Number.isFinite(payload.exp);
    const hasNbf = typeof payload.nbf === 'number' && Number.isFinite(payload.nbf);
    let expiryStatus = 'No exp claim';
    if (hasExp && !expIso) {
      expiryStatus = 'Invalid exp timestamp';
    } else if (hasExp && payload.exp * 1000 <= nowMs) {
      expiryStatus = 'Expired';
    } else if (hasNbf && !nbfIso) {
      expiryStatus = 'Invalid nbf timestamp';
    } else if (hasNbf && payload.nbf * 1000 > nowMs) {
      expiryStatus = 'Not yet valid (unverified)';
    } else if (hasExp) {
      expiryStatus = 'Not expired (unverified)';
    }

    return {
      header,
      payload,
      signature: rawSignature,
      verified: false,
      verificationNotice: VERIFICATION_NOTICE,
      claims: {
        Algorithm: typeof header.alg === 'string' ? header.alg : 'Unknown',
        Type: typeof header.typ === 'string' ? header.typ : 'JWT',
        'Issued at (iat)': iatIso || '—',
        'Not before (nbf)': nbfIso || '—',
        'Expires (exp)': expIso || '—',
        Status: expiryStatus,
        Signature: rawSignature ? `${rawSignature.length} Base64URL chars (unverified)` : 'None (unsigned)'
      }
    };
  }

  return {
    MAX_INPUT_BYTES,
    VERIFICATION_NOTICE,
    decodeBase64Url,
    decodeJwt
  };
}));
