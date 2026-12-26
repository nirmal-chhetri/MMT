(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["punycode-inspect"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  function scriptOf(cp) {
    if (cp < 0x80) return 'ASCII';
    if (cp <= 0x024f) return 'Latin-Ext';
    if (cp >= 0x0370 && cp <= 0x03ff) return 'Greek';
    if (cp >= 0x0400 && cp <= 0x04ff) return 'Cyrillic';
    if (cp >= 0x0590 && cp <= 0x05ff) return 'Hebrew';
    if (cp >= 0x0600 && cp <= 0x06ff) return 'Arabic';
    if (cp >= 0x4e00 && cp <= 0x9fff) return 'Han';
    return 'Other-Unicode';
  }
  function inspectDomain(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const host = input.trim().replace(/^https?:\/\//i, '').split(/[/?#]/)[0];
    if (!host) throw new Error('Enter a hostname or domain to inspect.');
    const labels = host.split('.').map(lbl => {
      const scripts = Array.from(new Set(Array.from(lbl, c => scriptOf(c.codePointAt(0)))));
      const isPuny = /^xn--/i.test(lbl);
      const mixedRisk = scripts.length > 1 && scripts.includes('ASCII') && (scripts.includes('Cyrillic') || scripts.includes('Greek'));
      return { label: lbl, length: lbl.length, isPunycode: isPuny, nonAscii: /[^\x00-\x7f]/.test(lbl), scripts, mixedScriptRisk: mixedRisk };
    });
    const alerts = labels.filter(l => l.mixedScriptRisk || l.isPunycode).map(l => l.mixedScriptRisk ? `HIGH: Mixed-script label "${l.label}" (${l.scripts.join('+')}) — homograph risk.` : `INFO: Punycode ACE label "${l.label}".`);
    return { host, labelCount: labels.length, alerts, labels };
  }
  function run(input, mode = 'Inspect') {
    const r = inspectDomain(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Host: ${r.host} (${r.labelCount} labels)`, ...(r.alerts.length ? r.alerts : ['No mixed-script homograph or xn-- labels detected.']), '', ...r.labels.map(l => `  ${l.label.padEnd(22)} scripts=[${l.scripts.join(',')}] len=${l.length}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, inspectDomain, run, panelConfig: { sample: 'pаypal.example', modes: ['Inspect', 'JSON'], code: true, placeholder: 'Enter domain (e.g., xn--mnchen-3ya.de or mixed-script host)…', limitText: 'Up to 2,048 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
