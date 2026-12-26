(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["chmod-symbolic-table"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const PRESETS = [
    ['0600','-rw-------','Private files, SSH private keys (~/.ssh/id_ed25519)'],
    ['0640','-rw-r-----','Group-readable config/log files'],
    ['0644','-rw-r--r--','Standard static web files & source code'],
    ['0700','drwx------','Private user directory (~/.ssh)'],
    ['0750','drwxr-x---','Group-shared service directory'],
    ['0755','drwxr-xr-x','Standard executable scripts & public directories'],
    ['0775','drwxrwxr-x','Team-writable shared project directories'],
    ['1777','drwxrwxrwt','Sticky-bit world-writable temp dir (/tmp)'],
    ['2755','drwxr-sr-x','SGID directory (new files inherit group)'],
    ['4755','-rwsr-xr-x','SUID executable (runs with owner EUID — audit carefully)']
  ].map(([octal, symbolic, useCase]) => ({ octal, symbolic, useCase }));
  const tri = (d, sp, ch) => ((d&4)?'r':'-') + ((d&2)?'w':'-') + (sp ? ((d&1)?ch:ch.toUpperCase()) : ((d&1)?'x':'-'));
  function decodeChmod(query) {
    if (typeof query !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const q = query.trim();
    if (!q) return { kind: 'table', rows: PRESETS };
    if (/^[0-7]{3,4}$/.test(q)) {
      const p = q.padStart(4, '0');
      const [s, u, g, o] = Array.from(p, Number);
      const sym = tri(u, s & 4, 's') + tri(g, s & 2, 's') + tri(o, s & 1, 't');
      return { kind: 'mode', octal: p, symbolic: sym, special: [(s&4)&&'SUID',(s&2)&&'SGID',(s&1)&&'Sticky'].filter(Boolean) };
    }
    const low = q.toLowerCase();
    const hits = PRESETS.filter(r => `${r.octal} ${r.symbolic} ${r.useCase}`.toLowerCase().includes(low));
    if (!hits.length) throw new Error(`No chmod preset or valid octal mode matches "${q}".`);
    return { kind: 'table', rows: hits };
  }
  function run(input, mode = 'Lookup / Decode') {
    const r = mode === 'Common table' ? { kind: 'table', rows: PRESETS } : decodeChmod(input);
    if (r.kind === 'mode') {
      return `Octal   : ${r.octal}\nSymbolic: ${r.symbolic}\nSpecial : ${r.special.length ? r.special.join(', ') : 'None'}\nCommand : chmod ${r.octal} <path>`;
    }
    return ['OCTAL  SYMBOLIC    COMMON USE CASE', ...r.rows.map(x => `${x.octal}   ${x.symbolic}  ${x.useCase}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, PRESETS, decodeChmod, run, panelConfig: {
    sample: '4755', modes: ['Lookup / Decode', 'Common table'], code: true,
    placeholder: 'Octal mode (644, 755, 1777, 4755) or keyword (ssh, sticky)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
