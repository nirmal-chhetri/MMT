(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["permissions-policy-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const FEATURES = ['accelerometer','autoplay','camera','display-capture','encrypted-media','fullscreen','geolocation','gyroscope','magnetometer','microphone','midi','payment','picture-in-picture','publickey-credentials-get','screen-wake-lock','usb','xr-spatial-tracking'];
  const enc = new TextEncoder();
  function buildPermissionsPolicy(input, mode = 'Strict Lockdown') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const allowSelf = new Set(mode === 'Allow Self Fullscreen' ? ['fullscreen'] : []);
    for (const tok of input.trim().split(/[\s,;]+/).filter(Boolean)) {
      const low = tok.toLowerCase();
      if (!FEATURES.includes(low)) throw new Error(`Unknown feature "${tok}". Allowed: ${FEATURES.join(', ')}.`);
      allowSelf.add(low);
    }
    const directives = FEATURES.map(f => allowSelf.has(f) ? `${f}=(self)` : `${f}=()`);
    return 'Permissions-Policy: ' + directives.join(', ');
  }
  return { MAX_INPUT_BYTES, FEATURES, buildPermissionsPolicy, panelConfig: {
    sample: 'fullscreen', modes: ['Strict Lockdown', 'Allow Self Fullscreen'], code: true,
    placeholder: 'Optional feature names to allow for (self), e.g., fullscreen, camera…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildPermissionsPolicy
  } };
}));
