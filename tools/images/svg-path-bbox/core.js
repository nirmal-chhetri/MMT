(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["svg-path-bbox"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  const r4 = n => norm0(Number(n.toFixed(4)));
  function cubicExtrema(p0, p1, p2, p3, add) {
    add(p0); add(p3);
    const a = -p0 + 3*p1 - 3*p2 + p3, b = 3*p0 - 6*p1 + 3*p2, c = -3*p0 + 3*p1, d = p0;
    const evalT = t => { if (t > 0 && t < 1) add(((a*t + b)*t + c)*t + d); };
    if (Math.abs(3*a) < 1e-12) { if (Math.abs(2*b) > 1e-12) evalT(-c / (2*b)); return; }
    const disc = 4*b*b - 12*a*c;
    if (disc >= 0) { const sq = Math.sqrt(disc); evalT((-2*b + sq) / (6*a)); evalT((-2*b - sq) / (6*a)); }
  }
  function quadExtrema(p0, p1, p2, add) {
    add(p0); add(p2);
    const denom = p0 - 2*p1 + p2;
    if (Math.abs(denom) > 1e-12) { const t = (p0 - p1) / denom; if (t > 0 && t < 1) add((1-t)*(1-t)*p0 + 2*(1-t)*t*p1 + t*t*p2); }
  }
  function calcPathBbox(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 65,536 byte limit.');
    const src = input.trim().replace(/^d\s*=\s*["']?|["']$/gi, '');
    if (!src) throw new Error('Paste an SVG path data string (e.g., M10 20 L50 80 Q90 20 120 60 Z).');
    const tokens = src.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi);
    if (!tokens || !/^[Mm]$/.test(tokens[0])) throw new Error('SVG path must start with a MoveTo command (M or m).');
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const addX = v => { if (v < minX) minX = v; if (v > maxX) maxX = v; };
    const addY = v => { if (v < minY) minY = v; if (v > maxY) maxY = v; };
    const addPt = (x, y) => { addX(x); addY(y); };
    let cx = 0, cy = 0, sx = 0, sy = 0, lcx = 0, lcy = 0, prevCmd = '', cmd = '', i = 0;
    const num = () => { if (i >= tokens.length || /^[a-zA-Z]$/.test(tokens[i])) throw new Error(`Missing numeric coordinate for "${cmd}".`); return Number(tokens[i++]); };
    while (i < tokens.length) {
      if (/^[a-zA-Z]$/.test(tokens[i])) cmd = tokens[i++];
      else if (!cmd) throw new Error('Unexpected number without path command.');
      const rel = cmd === cmd.toLowerCase(), u = cmd.toUpperCase();
      if (u === 'M') {
        const x = num() + (rel ? cx : 0), y = num() + (rel ? cy : 0);
        cx = sx = x; cy = sy = y; addPt(cx, cy);
        cmd = rel ? 'l' : 'L';
      } else if (u === 'L') {
        cx = num() + (rel ? cx : 0); cy = num() + (rel ? cy : 0); addPt(cx, cy);
      } else if (u === 'H') {
        cx = num() + (rel ? cx : 0); addPt(cx, cy);
      } else if (u === 'V') {
        cy = num() + (rel ? cy : 0); addPt(cx, cy);
      } else if (u === 'C') {
        const x1 = num()+(rel?cx:0), y1 = num()+(rel?cy:0), x2 = num()+(rel?cx:0), y2 = num()+(rel?cy:0), x = num()+(rel?cx:0), y = num()+(rel?cy:0);
        cubicExtrema(cx, x1, x2, x, addX); cubicExtrema(cy, y1, y2, y, addY);
        lcx = x2; lcy = y2; cx = x; cy = y;
      } else if (u === 'S') {
        const x1 = /[CcSs]/.test(prevCmd) ? 2*cx - lcx : cx, y1 = /[CcSs]/.test(prevCmd) ? 2*cy - lcy : cy;
        const x2 = num()+(rel?cx:0), y2 = num()+(rel?cy:0), x = num()+(rel?cx:0), y = num()+(rel?cy:0);
        cubicExtrema(cx, x1, x2, x, addX); cubicExtrema(cy, y1, y2, y, addY);
        lcx = x2; lcy = y2; cx = x; cy = y;
      } else if (u === 'Q') {
        const x1 = num()+(rel?cx:0), y1 = num()+(rel?cy:0), x = num()+(rel?cx:0), y = num()+(rel?cy:0);
        quadExtrema(cx, x1, x, addX); quadExtrema(cy, y1, y, addY);
        lcx = x1; lcy = y1; cx = x; cy = y;
      } else if (u === 'T') {
        const x1 = /[QqTt]/.test(prevCmd) ? 2*cx - lcx : cx, y1 = /[QqTt]/.test(prevCmd) ? 2*cy - lcy : cy;
        const x = num()+(rel?cx:0), y = num()+(rel?cy:0);
        quadExtrema(cx, x1, x, addX); quadExtrema(cy, y1, y, addY);
        lcx = x1; lcy = y1; cx = x; cy = y;
      } else if (u === 'A') {
        const rx = Math.abs(num()), ry = Math.abs(num()); num(); num(); num();
        const x = num() + (rel ? cx : 0), y = num() + (rel ? cy : 0);
        addPt(cx, cy); addPt(x, y);
        if (rx > 0 && ry > 0) { addPt((cx+x)/2 - rx, (cy+y)/2 - ry); addPt((cx+x)/2 + rx, (cy+y)/2 + ry); }
        cx = x; cy = y;
      } else if (u === 'Z') {
        cx = sx; cy = sy; addPt(cx, cy); cmd = '';
      } else {
        throw new Error(`Unsupported SVG path command "${cmd}".`);
      }
      prevCmd = u;
    }
    const width = maxX - minX, height = maxY - minY;
    const vb = `${r4(minX)} ${r4(minY)} ${r4(width)} ${r4(height)}`;
    return { minX: r4(minX), minY: r4(minY), maxX: r4(maxX), maxY: r4(maxY), width: r4(width), height: r4(height), viewBox: vb };
  }
  function run(input, mode = 'Summary') {
    const r = calcPathBbox(input);
    if (mode === 'viewBox only') return `viewBox="${r.viewBox}"`;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `X range : ${r.minX} to ${r.maxX} (width: ${r.width})`,
      `Y range : ${r.minY} to ${r.maxY} (height: ${r.height})`,
      `viewBox : viewBox="${r.viewBox}"`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, calcPathBbox, run, panelConfig: {
    sample: 'M 10 50 Q 60 0 110 50 L 110 90 H 10 Z', modes: ['Summary', 'viewBox only', 'JSON'], code: true,
    placeholder: 'Paste SVG path d attribute (M, L, H, V, C, Q, S, T, A, Z)…', limitText: 'Up to 65,536 bytes · exact Bezier extrema', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
