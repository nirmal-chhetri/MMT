(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['wifi-qr'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const VALID_ENC = new Set(['WPA', 'WEP', 'nopass']);
  const encoder = new TextEncoder();

  function escapeXml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function escapeWifiField(value) {
    return String(value).replace(/([\\;,:"])/g, '\\$1');
  }

  function buildWifiPayload({ ssid, password = '', encryption = 'WPA', hidden = false } = {}) {
    if (typeof ssid !== 'string' || ssid.trim().length < 1) {
      throw new Error('Enter a Wi-Fi network name (SSID).');
    }
    if (ssid.length > 64) {
      throw new Error('Network name (SSID) must be 64 characters or fewer.');
    }
    if (!VALID_ENC.has(encryption)) {
      throw new Error('Choose WPA, WEP or nopass security.');
    }
    if (encryption !== 'nopass' && (!password || password.length < 1)) {
      throw new Error('Enter the Wi-Fi password, or choose Open (no password).');
    }
    const encPass = encryption === 'nopass' ? '' : escapeWifiField(password);
    const payload = 'WIFI:T:' + encryption + ';S:' + escapeWifiField(ssid) + ';P:' + encPass + ';H:' + (hidden ? 'true' : 'false') + ';;';
    if (encoder.encode(payload).length > 512) {
      throw new Error('Wi-Fi QR payload exceeds 512 bytes. Shorten the network name or password.');
    }
    return payload;
  }

  function wifiCardSvg(matrix, opts = {}) {
    if (!Array.isArray(matrix) || matrix.length === 0) {
      throw new Error('Generate a valid QR matrix first.');
    }
    const n = matrix.length;
    const mod = 6;
    const qrSize = n * mod;
    const cardW = Math.max(360, qrSize + 96);
    const heading = opts.heading || 'Scan to join Wi-Fi';
    const ssid = String(opts.ssid || '');
    const showPassword = Boolean(opts.showPassword) && Boolean(opts.password);
    const qrX = Math.round((cardW - qrSize) / 2);
    const qrY = 76;
    const footerH = showPassword ? 96 : 68;
    const cardH = qrY + qrSize + footerH;
    const rects = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (matrix[y][x]) {
          rects.push('  <rect x="' + (qrX + x * mod) + '" y="' + (qrY + y * mod) + '" width="' + mod + '" height="' + mod + '" fill="#111827"/>');
        }
      }
    }
    const lines = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + cardW + ' ' + cardH + '" width="' + cardW + '" height="' + cardH + '">',
      '  <rect width="' + cardW + '" height="' + cardH + '" rx="16" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>',
      '  <text x="' + Math.round(cardW / 2) + '" y="46" text-anchor="middle" fill="#111827" font-family="system-ui, sans-serif" font-size="22" font-weight="700">' + escapeXml(heading) + '</text>',
      ...rects,
      '  <text x="' + Math.round(cardW / 2) + '" y="' + (qrY + qrSize + 34) + '" text-anchor="middle" fill="#111827" font-family="system-ui, sans-serif" font-size="16" font-weight="600">Network: ' + escapeXml(ssid) + '</text>'
    ];
    if (showPassword) {
      lines.push('  <text x="' + Math.round(cardW / 2) + '" y="' + (qrY + qrSize + 62) + '" text-anchor="middle" fill="#334155" font-family="ui-monospace, monospace" font-size="14">Password: ' + escapeXml(opts.password) + '</text>');
    }
    lines.push('</svg>\n');
    return lines.join('\n');
  }

  return {
    escapeWifiField,
    buildWifiPayload,
    wifiCardSvg
  };
}));
