(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["svg-badge-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const escXml = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  function buildSvgBadge(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const parts = input.trim().split(/[,|\r\n]+/).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) throw new Error('Enter "label, message[, #hexColor]" (e.g., build, passing, #16a34a).');
    const [label, msg] = parts, color = parts[2] || '#16a34a';
    if (!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(color)) throw new Error('Color must be #RGB or #RRGGBB.');
    const lw = Math.max(32, label.length * 7 + 14), rw = Math.max(32, msg.length * 7 + 14), tw = lw + rw;
    const lx = Math.round(lw / 2), rx = Math.round(lw + rw / 2);
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${tw}" height="20" role="img" aria-label="${escXml(label)}: ${escXml(msg)}">`,
      `  <rect width="${lw}" height="20" rx="3" fill="#475569"/>`,
      `  <rect x="${lw - 3}" width="${rw + 3}" height="20" rx="3" fill="${color}"/>`,
      `  <rect x="${lw - 3}" width="3" height="20" fill="${color}"/>`,
      '  <g fill="#fff" text-anchor="middle" font-family="Verdana,sans-serif" font-size="11">',
      `    <text x="${lx}" y="14">${escXml(label)}</text>`,
      `    <text x="${rx}" y="14">${escXml(msg)}</text>`,
      '  </g>',
      '</svg>'
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, buildSvgBadge, panelConfig: { sample: 'tools, 1000 offline, #16a34a', modes: ['SVG badge'], code: true, placeholder: 'label, message[, #hexColor]…', limitText: 'Up to 512 bytes · XML-escaped', maxInputBytes: MAX_INPUT_BYTES, run: buildSvgBadge } };
}));
