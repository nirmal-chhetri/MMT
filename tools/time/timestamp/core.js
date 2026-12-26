(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['timestamp'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 4096;
  const MAX_DATE_MS = 8.64e15;
  const encoder = new TextEncoder();

  const ISO_DATE_RE = /^([+-]\d{6}|\d{4})-(\d{2})(?:-(\d{2}))?(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/i;
  const RFC_DATE_RE = /^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\s+)?(?:\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4})(?:\s+\d{2}:\d{2}(?::\d{2})?(?:\s*(?:GMT|UTC|[+-]\d{4}))?)?$/i;

  function parseStrictDateString(raw) {
    const iso = ISO_DATE_RE.exec(raw);
    if (iso) {
      const y = Number(iso[1]);
      const m = Number(iso[2]);
      const d = iso[3] !== undefined ? Number(iso[3]) : 1;
      if (m < 1 || m > 12 || d < 1 || d > 31) return NaN;
      const check = new Date(0);
      check.setUTCFullYear(y, m - 1, d);
      if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
        return NaN;
      }
      return Date.parse(raw);
    }
    if (RFC_DATE_RE.test(raw)) {
      return Date.parse(raw);
    }
    return NaN;
  }

  function parseTimestamp(input, unitMode = 'auto') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 4,096 byte limit.');
    }
    const raw = input.trim();
    if (!raw) throw new Error('Enter a Unix timestamp or ISO 8601 date.');

    let ms;
    let detectedUnit = unitMode;

    if (/^[+-]?\d+(?:\.\d+)?$/.test(raw) && unitMode !== 'iso') {
      const num = Number(raw);
      if (!Number.isFinite(num)) throw new Error('Timestamp number is out of range.');
      if (unitMode === 'seconds') {
        ms = Math.round(num * 1000);
        detectedUnit = 'seconds';
      } else if (unitMode === 'milliseconds') {
        ms = Math.round(num);
        detectedUnit = 'milliseconds';
      } else {
        if (Math.abs(num) >= 1e11) {
          ms = Math.round(num);
          detectedUnit = 'milliseconds (auto)';
        } else {
          ms = Math.round(num * 1000);
          detectedUnit = 'seconds (auto)';
        }
      }
    } else {
      const parsed = parseStrictDateString(raw);
      if (!Number.isFinite(parsed)) {
        throw new Error('Enter a valid Unix timestamp or ISO 8601 date (e.g., 2026-01-15T12:00:00Z).');
      }
      ms = parsed;
      detectedUnit = 'date string';
    }

    if (Math.abs(ms) > MAX_DATE_MS) {
      throw new Error('Timestamp is outside the valid JavaScript Date range.');
    }

    const cleanMs = ms === 0 ? 0 : ms;
    const cleanSec = Math.floor(cleanMs / 1000);
    const date = new Date(cleanMs);
    return {
      epochSeconds: cleanSec === 0 ? 0 : cleanSec,
      epochMs: cleanMs,
      isoUtc: date.toISOString(),
      utcString: date.toUTCString(),
      detectedUnit
    };
  }

  return {
    MAX_INPUT_BYTES,
    parseTimestamp
  };
}));
