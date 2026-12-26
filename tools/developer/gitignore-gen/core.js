(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["gitignore-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const TEMPLATES = Object.assign(Object.create(null), {
    node: ['node_modules/','npm-debug.log*','yarn-error.log*','pnpm-debug.log*','.env','.env.local','dist/','coverage/','.next/'],
    python: ['__pycache__/','*.py[cod]','*.egg-info/','.venv/','venv/','.pytest_cache/','.mypy_cache/','.coverage','dist/','build/'],
    go: ['*.exe','*.exe~','*.dll','*.so','*.dylib','*.test','*.out','vendor/','bin/'],
    rust: ['target/','**/*.rs.bk','*.pdb'],
    java: ['*.class','*.jar','*.war','target/','build/','.gradle/'],
    c: ['*.o','*.obj','*.so','*.dll','*.dylib','*.exe','*.out','build/'],
    docker: ['.dockerignore','*.log','docker-compose.override.yml'],
    macos: ['.DS_Store','.AppleDouble','.LSOverride','._*','.Spotlight-V100','.Trashes'],
    windows: ['Thumbs.db','ehthumbs.db','Desktop.ini','$RECYCLE.BIN/','*.lnk'],
    linux: ['*~','.fuse_hidden*','.Trash-*'],
    vscode: ['.vscode/*','!.vscode/extensions.json','!.vscode/settings.json','*.code-workspace'],
    jetbrains: ['.idea/','*.iml','*.iws','out/']
  });
  function generateGitignore(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const names = input.trim().toLowerCase().split(/[\s,;+]+/).filter(Boolean);
    if (!names.length) throw new Error(`Enter one or more templates: ${Object.keys(TEMPLATES).join(', ')}.`);
    const seen = new Set(), lines = [];
    for (const name of names) {
      if (!Object.prototype.hasOwnProperty.call(TEMPLATES, name)) {
        throw new Error(`Unknown template "${name}". Available: ${Object.keys(TEMPLATES).join(', ')}.`);
      }
      lines.push(`# === ${name} ===`);
      for (const rule of TEMPLATES[name]) {
        if (!seen.has(rule)) { seen.add(rule); lines.push(rule); }
      }
      lines.push('');
    }
    return lines.join('\n').trimEnd() + '\n';
  }
  function run(input, mode = 'Generate') {
    if (mode === 'List templates') return 'Available templates:\n' + Object.keys(TEMPLATES).join(', ');
    return generateGitignore(input);
  }
  return { MAX_INPUT_BYTES, TEMPLATES, generateGitignore, run, panelConfig: {
    sample: 'node, macos, windows, vscode', modes: ['Generate', 'List templates'], code: true,
    placeholder: 'Templates: node, python, go, rust, java, macos, windows, vscode…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
