(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["vcard-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 65,536 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function run(input, mode = 'vCard 4.0 (RFC 6350)') {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\r\n?/g, '\n').split('\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k && v && !['__proto__','constructor','prototype'].includes(k)) kv[k] = v;
    }
    if (!kv.name && !kv.fn) throw new Error('Include at least a "name: Full Name" line.');
    const full = kv.name || kv.fn;
    const parts = full.trim().split(/\s+/);
    const first = parts[0] || '', last = parts.length > 1 ? parts.slice(1).join(' ') : '';
    const v3 = mode.includes('3.0');
    const lines = ['BEGIN:VCARD', v3 ? 'VERSION:3.0' : 'VERSION:4.0', 'FN:' + esc(full), 'N:' + esc(last) + ';' + esc(first) + ';;;'];
    if (kv.org) lines.push('ORG:' + esc(kv.org));
    if (kv.title) lines.push('TITLE:' + esc(kv.title));
    if (kv.phone || kv.tel) lines.push((v3 ? 'TEL;TYPE=WORK,VOICE:' : 'TEL;TYPE=work,voice;VALUE=uri:tel:') + (v3 ? esc(kv.phone || kv.tel) : (kv.phone || kv.tel).replace(/[^+0-9-]/g, '')));
    if (kv.email) lines.push((v3 ? 'EMAIL;TYPE=INTERNET:' : 'EMAIL;TYPE=work:') + esc(kv.email));
    if (kv.url) lines.push('URL:' + kv.url.trim());
    if (kv.note) lines.push('NOTE:' + esc(kv.note));
    lines.push('END:VCARD');
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "name: Ada Lovelace\norg: Analytical Engine Labs\ntitle: Principal Engineer\nemail: ada@example.invalid\nphone: +1-555-014-8920\nurl: https://example.invalid",
      modes: ["vCard 4.0 (RFC 6350)","vCard 3.0 (widest compatibility)"],
      code: true,
      placeholder: "Enter key: value lines (name, org, title, email, phone, url, note)…",
      limitText: 'Up to 65,536 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
