(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["utc-offset-table"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = [["UTC-10:00","HST","Honolulu, Tahiti"],["UTC-08:00","PST / AKDT","Los Angeles, Vancouver, Tijuana"],["UTC-07:00","MST / PDT","Denver, Phoenix, Calgary"],["UTC-06:00","CST / MDT","Chicago, Mexico City, Dallas"],["UTC-05:00","EST / CDT","New York, Toronto, Lima, Bogota"],["UTC-04:00","AST / EDT","Santiago, Halifax, Caracas"],["UTC-03:30","NST","St. John's (Newfoundland)"],["UTC-03:00","BRT / ART","Sao Paulo, Buenos Aires"],["UTC+00:00","UTC / GMT","London (winter), Reykjavik, Accra"],["UTC+01:00","CET / BST","Berlin, Paris, Lagos, London (summer)"],["UTC+02:00","EET / CEST","Cairo, Johannesburg, Athens, Kyiv"],["UTC+03:00","MSK / EAT","Istanbul, Riyadh, Nairobi, Moscow"],["UTC+03:30","IRST","Tehran"],["UTC+04:00","GST","Dubai, Baku, Tbilisi"],["UTC+04:30","AFT","Kabul"],["UTC+05:00","PKT / UZT","Karachi, Tashkent"],["UTC+05:30","IST","Mumbai, Bengaluru, New Delhi, Colombo"],["UTC+05:45","NPT","Kathmandu (quarter-hour offset)"],["UTC+06:00","BST / ALMT","Dhaka, Almaty"],["UTC+06:30","MMT","Yangon"],["UTC+07:00","ICT / WIB","Bangkok, Jakarta, Ho Chi Minh City"],["UTC+08:00","CST / SGT / AWST","Singapore, Beijing, Taipei, Perth"],["UTC+09:00","JST / KST","Tokyo, Seoul"],["UTC+09:30","ACST","Adelaide, Darwin"],["UTC+10:00","AEST","Sydney (winter), Brisbane, Guam"],["UTC+12:00","NZST","Auckland (winter), Fiji"],["UTC+13:00","NZDT / TOT","Auckland (summer), Tonga"],["UTC+14:00","LINT","Kiritimati (Line Islands)"]];
  function lookup(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase().replace(/×/g, 'x');
    if (!q) return ROWS;
    const hits = ROWS.filter(r => r.join(' ').toLowerCase().replace(/×/g, 'x').includes(q));
    if (!hits.length) throw new Error(`No entry matches "${query.trim()}".`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const list = mode === 'Show all' ? ROWS : lookup(input);
    if (mode === 'JSON') return JSON.stringify(list, null, 2);
    return ["UTC OFFSET        REPRESENTATIVE      MAJOR REGIONS / CITIES", ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: "+05:30", modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: "Search offset (+05:30, -08:00) or city (Tokyo, London, New York)…", limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
