(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["mac-oui-format"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const KNOWN = Object.assign(Object.create(null), {
    '00005E': 'IANA / VRRP / HSRP reserved',
    '01005E': 'IPv4 Multicast (RFC 1112)',
    '005056': 'VMware ESXi / Workstation',
    '000C29': 'VMware auto-generated',
    '080027': 'Oracle VirtualBox',
    '525400': 'QEMU / KVM / libvirt',
    '00155D': 'Microsoft Hyper-V',
    '001C42': 'Parallels Desktop',
    '0242AC': 'Docker bridge container (LAA)',
    'B827EB': 'Raspberry Pi Foundation',
    'DCA632': 'Raspberry Pi Trading',
    'E45F01': 'Raspberry Pi Trading',
    'ACDE48': 'IEEE Private / Documentation'
  });
  function inspectOui(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const hex = input.trim().replace(/[:.\-\s]/g, '').toUpperCase();
    if (!/^[0-9A-F]{6}$|^[0-9A-F]{12}$/.test(hex)) throw new Error('Enter a 6-hex OUI prefix (00:50:56) or full 12-hex MAC address.');
    const oui = hex.slice(0, 6);
    const b0 = parseInt(oui.slice(0, 2), 16);
    let note = KNOWN[oui] || (oui.startsWith('3333') ? 'IPv6 Multicast (RFC 2464 33:33:xx)' : null);
    if (!note) note = (b0 & 2) ? 'Locally Administered (LAA — no IEEE OUI assignment)' : 'Unlisted IEEE OUI (offline subset)';
    return {
      ouiColon: `${oui.slice(0,2)}:${oui.slice(2,4)}:${oui.slice(4,6)}`,
      ouiHyphen: `${oui.slice(0,2)}-${oui.slice(2,4)}-${oui.slice(4,6)}`,
      ouiBare: oui,
      multicast: Boolean(b0 & 1),
      locallyAdministered: Boolean(b0 & 2),
      assignment: note
    };
  }
  function run(input, mode = 'Inspect') {
    const r = inspectOui(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `OUI (colon)  : ${r.ouiColon}`,
      `OUI (hyphen) : ${r.ouiHyphen}`,
      `OUI (bare)   : ${r.ouiBare}`,
      `Flags        : ${r.multicast ? 'Multicast' : 'Unicast'} · ${r.locallyAdministered ? 'LAA (local)' : 'UAA (universal)'}`,
      `Assignment   : ${r.assignment}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, inspectOui, run, panelConfig: {
    sample: '52:54:00:12:34:56', modes: ['Inspect', 'JSON'], code: true,
    placeholder: 'Full MAC (52:54:00:12:34:56) or 24-bit OUI (00-50-56)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
