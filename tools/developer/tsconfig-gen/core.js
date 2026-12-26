(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["tsconfig-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const PRESETS = {
    'Node 24 ESM': { compilerOptions: { target: 'ES2024', module: 'NodeNext', moduleResolution: 'NodeNext', strict: true, noUncheckedIndexedAccess: true, verbatimModuleSyntax: true, skipLibCheck: true, outDir: 'dist', rootDir: 'src' }, include: ['src'] },
    'TS Library': { compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', declaration: true, declarationMap: true, sourceMap: true, strict: true, isolatedModules: true, skipLibCheck: true, outDir: 'dist', rootDir: 'src' }, include: ['src'] },
    'Browser App': { compilerOptions: { target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], module: 'ESNext', moduleResolution: 'Bundler', noEmit: true, strict: true, noUnusedLocals: true, skipLibCheck: true }, include: ['src'] }
  };
  function generateTsconfig(input, mode = 'Node 24 ESM') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const base = JSON.parse(JSON.stringify(PRESETS[mode] || PRESETS['Node 24 ESM']));
    for (const ln of input.trim().split(/\r?\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      const k = ln.slice(0, idx).trim(), v = ln.slice(idx + 1).trim();
      if (k === 'target' || k === 'outDir' || k === 'rootDir') base.compilerOptions[k] = v;
      else if (k === 'sourceMap' || k === 'declaration' || k === 'noEmit') base.compilerOptions[k] = v === 'true';
    }
    return JSON.stringify(base, null, 2) + '\n';
  }
  return { MAX_INPUT_BYTES, PRESETS, generateTsconfig, panelConfig: {
    sample: 'rootDir=src\noutDir=dist\nsourceMap=true', modes: Object.keys(PRESETS), code: true,
    placeholder: 'Optional key=value overrides (rootDir=src, outDir=dist, target=ES2024)…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run: generateTsconfig
  } };
}));
