(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['extract-emails-urls'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_MATCHES = 5000;
  const encoder = new TextEncoder();

  const LOCAL_CH = /[A-Za-z0-9._%+-]/;
  const DOMAIN_CH = /[A-Za-z0-9.-]/;

  function extractEmails(text) {
    const out = [];
    const seen = new Set();
    let idx = text.indexOf('@');
    while (idx !== -1 && out.length < MAX_MATCHES) {
      let left = idx - 1;
      while (left >= 0 && idx - left <= 64 && LOCAL_CH.test(text[left])) left--;
      left++;
      let right = idx + 1;
      while (right < text.length && right - idx <= 254 && DOMAIN_CH.test(text[right])) right++;

      const local = text.slice(left, idx).replace(/^\.+|\.+$/g, '');
      const domain = text.slice(idx + 1, right).replace(/^\.+|\.+$/g, '');

      if (local.length >= 1 && local.length <= 64 && !local.includes('..') && domain.includes('.')) {
        const labels = domain.split('.');
        const tld = labels[labels.length - 1];
        const validDomain = labels.length >= 2
          && /^[A-Za-z]{2,63}$/.test(tld)
          && labels.every(l => l.length >= 1 && l.length <= 63 && !l.startsWith('-') && !l.endsWith('-'));
        if (validDomain) {
          const email = `${local}@${domain}`;
          const key = `${local}@${domain.toLowerCase()}`;
          if (!seen.has(key)) {
            seen.add(key);
            out.push(email);
          }
        }
      }
      idx = text.indexOf('@', idx + 1);
    }
    return out;
  }

  function trimTrailingUrlPunct(raw) {
    let s = raw.replace(/[.,;:!?]+$/, '');
    const pairs = [['(', ')'], ['[', ']'], ['{', '}']];
    let changed = true;
    while (changed && s.length) {
      changed = false;
      for (const [open, close] of pairs) {
        if (s.endsWith(close)) {
          let opens = 0;
          let closes = 0;
          for (let i = 0; i < s.length; i++) {
            if (s[i] === open) opens++;
            else if (s[i] === close) closes++;
          }
          if (closes > opens) {
            s = s.slice(0, -1).replace(/[.,;:!?]+$/, '');
            changed = true;
          }
        }
      }
    }
    return s;
  }

  function extractUrls(text) {
    const out = [];
    const seen = new Set();
    const re = /https?:\/\/[^\s<>"'`]+/gi;
    let m;
    while ((m = re.exec(text)) !== null && out.length < MAX_MATCHES) {
      const candidate = trimTrailingUrlPunct(m[0]);
      const hostPart = candidate.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];
      if (!hostPart || !/[A-Za-z0-9]/.test(hostPart)) continue;
      if (!seen.has(candidate)) {
        seen.add(candidate);
        out.push(candidate);
      }
    }
    return out;
  }

  function extractIpv4(text) {
    const out = [];
    const seen = new Set();
    const re = /(?<![0-9.])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?![0-9.])/g;
    let m;
    while ((m = re.exec(text)) !== null && out.length < MAX_MATCHES) {
      let valid = true;
      for (let i = 1; i <= 4; i++) {
        const seg = m[i];
        if ((seg.length > 1 && seg[0] === '0') || Number(seg) > 255) {
          valid = false;
          break;
        }
      }
      if (!valid) continue;
      const ip = m[0];
      if (!seen.has(ip)) {
        seen.add(ip);
        out.push(ip);
      }
    }
    return out;
  }

  function extractEntities(input, mode = 'Extract all') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }

    if (mode === 'Extract emails') {
      const items = extractEmails(input);
      return items.length ? items.join('\n') : 'No emails found.';
    }
    if (mode === 'Extract URLs') {
      const items = extractUrls(input);
      return items.length ? items.join('\n') : 'No URLs found.';
    }
    if (mode === 'Extract IPv4') {
      const items = extractIpv4(input);
      return items.length ? items.join('\n') : 'No IPv4 addresses found.';
    }

    const emails = extractEmails(input);
    const urls = extractUrls(input);
    const ips = extractIpv4(input);
    const sections = [];
    if (emails.length) sections.push(`Emails (${emails.length}):\n${emails.join('\n')}`);
    if (urls.length) sections.push(`URLs (${urls.length}):\n${urls.join('\n')}`);
    if (ips.length) sections.push(`IPv4 (${ips.length}):\n${ips.join('\n')}`);
    return sections.length ? sections.join('\n\n') : 'No matches found.';
  }

  return {
    MAX_INPUT_BYTES,
    MAX_MATCHES,
    extractEmails,
    extractUrls,
    extractIpv4,
    extractEntities,
    panelConfig: {
      sample: 'Contact ops@example.invalid or Ada.Lovelace@EXAMPLE.INVALID.\nDocs: (https://mmt.invalid/docs?v=2) and http://127.0.0.1:8788/tools/.\nHosts: 10.0.0.1, 192.168.1.25, 999.1.1.1 (invalid).',
      modes: ['Extract all', 'Extract emails', 'Extract URLs', 'Extract IPv4'],
      code: true,
      placeholder: 'Paste logs, notes, or text to extract emails, URLs, and IPv4s…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: extractEntities
    }
  };
}));
