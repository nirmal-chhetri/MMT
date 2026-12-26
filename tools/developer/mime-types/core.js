(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['mime-types'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const encoder = new TextEncoder();

  const ENTRIES = [
    ['html, htm', 'text/html', 'Web', true],
    ['css', 'text/css', 'Web', true],
    ['js, mjs, cjs', 'text/javascript', 'Web', true],
    ['json', 'application/json', 'Data', true],
    ['jsonld', 'application/ld+json', 'Data', true],
    ['xml', 'application/xml', 'Data', true],
    ['yaml, yml', 'application/yaml', 'Data', true],
    ['toml', 'application/toml', 'Data', true],
    ['csv', 'text/csv', 'Data', true],
    ['tsv', 'text/tab-separated-values', 'Data', true],
    ['txt, log', 'text/plain', 'Text', true],
    ['md, markdown', 'text/markdown', 'Text', true],
    ['ics', 'text/calendar', 'Text', true],
    ['vcf', 'text/vcard', 'Text', true],
    ['wasm', 'application/wasm', 'Web', true],
    ['webmanifest', 'application/manifest+json', 'Web', true],
    ['png', 'image/png', 'Image', false],
    ['jpg, jpeg', 'image/jpeg', 'Image', false],
    ['webp', 'image/webp', 'Image', false],
    ['avif', 'image/avif', 'Image', false],
    ['gif', 'image/gif', 'Image', false],
    ['svg', 'image/svg+xml', 'Image', true],
    ['ico', 'image/vnd.microsoft.icon', 'Image', false],
    ['bmp', 'image/bmp', 'Image', true],
    ['tif, tiff', 'image/tiff', 'Image', false],
    ['heic', 'image/heic', 'Image', false],
    ['woff2', 'font/woff2', 'Font', false],
    ['woff', 'font/woff', 'Font', false],
    ['ttf', 'font/ttf', 'Font', true],
    ['otf', 'font/otf', 'Font', true],
    ['mp3', 'audio/mpeg', 'Audio', false],
    ['wav', 'audio/wav', 'Audio', true],
    ['ogg, oga', 'audio/ogg', 'Audio', false],
    ['opus', 'audio/opus', 'Audio', false],
    ['flac', 'audio/flac', 'Audio', false],
    ['m4a', 'audio/mp4', 'Audio', false],
    ['aac', 'audio/aac', 'Audio', false],
    ['mp4', 'video/mp4', 'Video', false],
    ['webm', 'video/webm', 'Video', false],
    ['mov', 'video/quicktime', 'Video', false],
    ['mkv', 'video/x-matroska', 'Video', false],
    ['avi', 'video/x-msvideo', 'Video', false],
    ['pdf', 'application/pdf', 'Document', false],
    ['doc', 'application/msword', 'Document', false],
    ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Document', false],
    ['xls', 'application/vnd.ms-excel', 'Document', false],
    ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Document', false],
    ['ppt', 'application/vnd.ms-powerpoint', 'Document', false],
    ['pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'Document', false],
    ['odt', 'application/vnd.oasis.opendocument.text', 'Document', false],
    ['epub', 'application/epub+zip', 'Document', false],
    ['rtf', 'application/rtf', 'Document', true],
    ['zip', 'application/zip', 'Archive', false],
    ['gz', 'application/gzip', 'Archive', false],
    ['tar', 'application/x-tar', 'Archive', true],
    ['7z', 'application/x-7z-compressed', 'Archive', false],
    ['rar', 'application/vnd.rar', 'Archive', false],
    ['zst', 'application/zstd', 'Archive', false],
    ['bin, exe, dmg', 'application/octet-stream', 'Binary', false],
    ['pem, crt, cer', 'application/x-pem-file', 'Security', true],
    ['p12, pfx', 'application/x-pkcs12', 'Security', false],
    ['sql', 'application/sql', 'Developer', true],
    ['sh', 'application/x-sh', 'Developer', true],
    ['graphql, gql', 'application/graphql', 'Developer', true]
  ].map(([exts, mime, category, compressible]) => ({
    extensions: exts.split(', '),
    mime,
    category,
    compressible
  }));

  function lookupMime(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (encoder.encode(query).length > MAX_INPUT_BYTES) {
      throw new Error('Query exceeds the 1,024 byte limit.');
    }
    const raw = query.trim().toLowerCase();
    if (!raw) return ENTRIES;

    // Exact extension match (supports "json", ".json", or "archive.tar.gz" -> "gz")
    if (!raw.includes('/')) {
      const ext = raw.includes('.') ? raw.split('.').pop() : raw;
      const exactExt = ENTRIES.filter(e => e.extensions.includes(ext));
      if (exactExt.length) return exactExt;
    }

    // Wildcard MIME type (e.g., "image/*")
    const wild = /^([a-z0-9.+-]+)\/\*$/.exec(raw);
    if (wild) {
      const prefix = wild[1] + '/';
      const hits = ENTRIES.filter(e => e.mime.startsWith(prefix));
      if (hits.length) return hits;
    }

    // Exact MIME match
    const exactMime = ENTRIES.filter(e => e.mime === raw);
    if (exactMime.length) return exactMime;

    // Keyword search across extensions, MIME, and category
    const terms = raw.split(/\s+/);
    const fuzzy = ENTRIES.filter(e => {
      const hay = `${e.extensions.join(' ')} ${e.mime} ${e.category}`.toLowerCase();
      return terms.every(t => hay.includes(t));
    });
    if (!fuzzy.length) throw new Error(`No MIME type matches "${query.trim()}".`);
    return fuzzy;
  }

  function formatMimeLookup(input, mode = 'Lookup') {
    const items = mode === 'All types' ? ENTRIES : lookupMime(input);
    if (mode === 'JSON') return JSON.stringify(items, null, 2);
    return items
      .map(e => `${e.extensions.map(x => '.' + x).join(', ').padEnd(16)} -> ${e.mime}  [${e.category}${e.compressible ? ', compressible' : ''}]`)
      .join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    ENTRIES,
    lookupMime,
    formatMimeLookup,
    panelConfig: {
      sample: '.woff2',
      modes: ['Lookup', 'All types', 'JSON'],
      code: true,
      placeholder: 'Enter extension (.json, png), MIME (image/*), or keyword (font)…',
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatMimeLookup
    }
  };
}));
