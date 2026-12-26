(function () {
  const MAX_INPUT_BYTES = 100000;
  const MAX_PATTERN_BYTES = 2048;
  const MAX_MATCHES = 250;
  const VALID_FLAGS = new Set(['g', 'i', 'm', 's', 'u', 'v', 'y']);
  const encoder = new TextEncoder();

  function runRegexInWorker(pattern, flags, text, maxMatches) {
    if (typeof text !== 'string' || encoder.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error('Test text exceeds the 100,000 byte limit.');
    }
    if (typeof pattern !== 'string' || !pattern) throw new Error('Enter a regular expression pattern.');
    if (encoder.encode(pattern).length > MAX_PATTERN_BYTES) {
      throw new Error('Pattern exceeds the 2,048 byte limit.');
    }

    let cleanFlags = '';
    const seen = new Set();
    for (const ch of String(flags || '')) {
      if (!VALID_FLAGS.has(ch)) throw new Error(`Unsupported regex flag "${ch}".`);
      if (!seen.has(ch)) {
        seen.add(ch);
        cleanFlags += ch;
      }
    }

    const re = new RegExp(pattern, cleanFlags);
    const limit = Math.min(Math.max(1, Number(maxMatches) || MAX_MATCHES), MAX_MATCHES);
    const matches = [];
    let truncated = false;

    if (!re.global && !re.sticky) {
      const m = re.exec(text);
      if (m) {
        matches.push({ index: m.index, end: m.index + m[0].length, match: m[0], groups: m.slice(1) });
      }
    } else {
      let m;
      while ((m = re.exec(text)) !== null) {
        if (matches.length >= limit) {
          truncated = true;
          break;
        }
        matches.push({ index: m.index, end: m.index + m[0].length, match: m[0], groups: m.slice(1) });
        if (m[0].length === 0) {
          if (re.lastIndex >= text.length) break;
          const cp = (re.unicode || re.unicodeSets) ? text.codePointAt(re.lastIndex) : 0;
          re.lastIndex += cp > 0xffff ? 2 : 1;
        }
      }
    }

    return { pattern, flags: cleanFlags, matches, count: matches.length, truncated };
  }

  self.onmessage = function (event) {
    const { id, pattern, flags, text, maxMatches } = event.data || {};
    try {
      const result = runRegexInWorker(pattern, flags, text, maxMatches);
      self.postMessage({ id, ok: true, result });
    } catch (error) {
      self.postMessage({ id, ok: false, error: error && error.message ? error.message : 'Regex error.' });
    }
  };
}());
