(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['semver'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
  const encoder = new TextEncoder();

  // Official SemVer 2.0.0 grammar (optional leading 'v' allowed in parser)
  const SEMVER_RE = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

  function assertSize(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 2,048 byte limit.');
    }
  }

  function parseSemver(input) {
    assertSize(input);
    const trimmed = input.trim();
    const m = SEMVER_RE.exec(trimmed);
    if (!m) {
      throw new Error(`Invalid SemVer 2.0.0 version "${trimmed}" (expected e.g. 1.2.3-beta.1+build.4).`);
    }
    const major = Number(m[1]);
    const minor = Number(m[2]);
    const patch = Number(m[3]);
    if (!Number.isSafeInteger(major) || !Number.isSafeInteger(minor) || !Number.isSafeInteger(patch)) {
      throw new Error('Version numbers exceed safe integer bounds.');
    }
    const prerelease = m[4] ? m[4].split('.').map(id => (/^\d+$/.test(id) ? Number(id) : id)) : [];
    const build = m[5] ? m[5].split('.') : [];
    const normalized = `${major}.${minor}.${patch}`
      + (prerelease.length ? '-' + prerelease.join('.') : '')
      + (build.length ? '+' + build.join('.') : '');
    return { major, minor, patch, prerelease, build, normalized };
  }

  function compareSemver(aInput, bInput) {
    const a = typeof aInput === 'string' ? parseSemver(aInput) : aInput;
    const b = typeof bInput === 'string' ? parseSemver(bInput) : bInput;
    if (a.major !== b.major) return a.major < b.major ? -1 : 1;
    if (a.minor !== b.minor) return a.minor < b.minor ? -1 : 1;
    if (a.patch !== b.patch) return a.patch < b.patch ? -1 : 1;

    const ap = a.prerelease, bp = b.prerelease;
    if (!ap.length && !bp.length) return 0;
    if (!ap.length) return 1;
    if (!bp.length) return -1;

    const len = Math.max(ap.length, bp.length);
    for (let i = 0; i < len; i++) {
      if (i >= ap.length) return -1;
      if (i >= bp.length) return 1;
      const ai = ap[i], bi = bp[i];
      if (ai === bi) continue;
      const aNum = typeof ai === 'number', bNum = typeof bi === 'number';
      if (aNum && bNum) return ai < bi ? -1 : 1;
      if (aNum) return -1;
      if (bNum) return 1;
      return ai < bi ? -1 : 1;
    }
    return 0;
  }

  function bumpSemver(input) {
    const v = typeof input === 'string' ? parseSemver(input) : input;
    return {
      major: `${v.major + 1}.0.0`,
      minor: `${v.major}.${v.minor + 1}.0`,
      patch: v.prerelease.length ? `${v.major}.${v.minor}.${v.patch}` : `${v.major}.${v.minor}.${v.patch + 1}`
    };
  }

  function matchSingleComparator(ver, token) {
    if (token === '*' || token === 'x' || token === 'X') return ver.prerelease.length === 0;

    if (token.startsWith('^')) {
      const base = parseSemver(token.slice(1));
      if (compareSemver(ver, base) < 0) return false;
      const upper = base.major > 0
        ? { major: base.major + 1, minor: 0, patch: 0, prerelease: [] }
        : base.minor > 0
          ? { major: 0, minor: base.minor + 1, patch: 0, prerelease: [] }
          : { major: 0, minor: 0, patch: base.patch + 1, prerelease: [] };
      return compareSemver(ver, upper) < 0;
    }

    if (token.startsWith('~')) {
      const base = parseSemver(token.slice(1));
      if (compareSemver(ver, base) < 0) return false;
      const upper = { major: base.major, minor: base.minor + 1, patch: 0, prerelease: [] };
      return compareSemver(ver, upper) < 0;
    }

    const opMatch = /^(>=|<=|>|<|=)?(.+)$/.exec(token);
    if (!opMatch) throw new Error(`Invalid range comparator "${token}".`);
    const op = opMatch[1] || '=';
    const target = parseSemver(opMatch[2]);
    const cmp = compareSemver(ver, target);
    if (op === '=') return cmp === 0;
    if (op === '>') return cmp > 0;
    if (op === '>=') return cmp >= 0;
    if (op === '<') return cmp < 0;
    return cmp <= 0;
  }

  function satisfiesRange(versionStr, rangeStr) {
    assertSize(versionStr);
    assertSize(rangeStr);
    const ver = parseSemver(versionStr);
    const orBranches = rangeStr.trim().split(/\s*\|\|\s*/).filter(Boolean);
    if (!orBranches.length) throw new Error('Enter a SemVer range (e.g., ^1.2.0 or >=1.0.0 <2.0.0).');
    return orBranches.some(branch => {
      const tokens = branch.trim().split(/\s+/).filter(Boolean);
      return tokens.every(tok => matchSingleComparator(ver, tok));
    });
  }

  function runSemver(input, mode = 'Parse & Bump') {
    assertSize(input);
    const raw = input.trim();
    if (!raw) throw new Error('Enter a SemVer version (e.g., 1.4.2-beta.1).');

    if (mode === 'Compare (v1 vs v2)') {
      const parts = raw.split(/\s+vs\s+|[\r\n,]+/i).map(s => s.trim()).filter(Boolean);
      if (parts.length !== 2) throw new Error('Enter two versions separated by "vs", comma, or newline (e.g., 1.2.0-alpha.1 vs 1.2.0).');
      const a = parseSemver(parts[0]);
      const b = parseSemver(parts[1]);
      const cmp = compareSemver(a, b);
      const sym = cmp < 0 ? '<' : cmp > 0 ? '>' : '=';
      const relation = cmp < 0 ? 'older than' : cmp > 0 ? 'newer than' : 'equal in precedence to';
      return [
        `Comparison : ${a.normalized} ${sym} ${b.normalized}`,
        `Result     : ${a.normalized} is ${relation} ${b.normalized}`,
        `Note       : Build metadata (+…) is ignored for precedence per SemVer 2.0.0.`
      ].join('\n');
    }

    if (mode === 'Check Range (version, range)') {
      const parts = raw.split(/[\r\n,]+/).map(s => s.trim()).filter(Boolean);
      if (parts.length !== 2) throw new Error('Enter version and range separated by comma or newline (e.g., 1.4.2, ^1.2.0).');
      const ver = parseSemver(parts[0]);
      const ok = satisfiesRange(parts[0], parts[1]);
      return [
        `Version  : ${ver.normalized}`,
        `Range    : ${parts[1]}`,
        `Satisfies: ${ok ? 'YES (matches range)' : 'NO (does not match)'}`
      ].join('\n');
    }

    const v = parseSemver(raw);
    const bumps = bumpSemver(v);
    return [
      `Normalized : ${v.normalized}`,
      `Major      : ${v.major}`,
      `Minor      : ${v.minor}`,
      `Patch      : ${v.patch}`,
      `Prerelease : ${v.prerelease.length ? v.prerelease.join('.') : '—'}`,
      `Build meta : ${v.build.length ? v.build.join('.') : '—'}`,
      `Next patch : ${bumps.patch}`,
      `Next minor : ${bumps.minor}`,
      `Next major : ${bumps.major}`
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    parseSemver,
    compareSemver,
    bumpSemver,
    satisfiesRange,
    runSemver,
    panelConfig: {
      sample: '2.4.1-beta.2+exp.sha.5114f85',
      modes: ['Parse & Bump', 'Compare (v1 vs v2)', 'Check Range (version, range)'],
      code: true,
      placeholder: 'Enter 1.2.3, "1.2.0-rc.1 vs 1.2.0", or "1.4.2, ^1.2.0"…',
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: runSemver
    }
  };
}));
