(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['favicon-maker'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function buildIco(frames) {
    if (!Array.isArray(frames) || frames.length === 0) {
      throw new Error('Provide at least one PNG frame for favicon.ico.');
    }
    const count = frames.length;
    const headerSize = 6 + count * 16;
    let total = headerSize;
    for (const f of frames) total += f.pngBytes.length;
    const out = new Uint8Array(total);
    const dv = new DataView(out.buffer);
    dv.setUint16(0, 0, true); // reserved
    dv.setUint16(2, 1, true); // icon type
    dv.setUint16(4, count, true);
    let offset = headerSize;
    for (let i = 0; i < count; i++) {
      const f = frames[i];
      const base = 6 + i * 16;
      out[base] = f.width >= 256 ? 0 : f.width;
      out[base + 1] = f.height >= 256 ? 0 : f.height;
      out[base + 2] = 0; // palette count
      out[base + 3] = 0; // reserved
      dv.setUint16(base + 4, 1, true); // color planes
      dv.setUint16(base + 6, 32, true); // bits per pixel
      dv.setUint32(base + 8, f.pngBytes.length, true);
      dv.setUint32(base + 12, offset, true);
      out.set(f.pngBytes, offset);
      offset += f.pngBytes.length;
    }
    return out;
  }

  let crcTable;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        crcTable[i] = c >>> 0;
      }
    }
    let sum = -1;
    for (let i = 0; i < bytes.length; i++) sum = crcTable[(sum ^ bytes[i]) & 255] ^ (sum >>> 8);
    return (sum ^ -1) >>> 0;
  }

  function buildStoreZip(entries) {
    const enc = new TextEncoder();
    const locals = [];
    const centrals = [];
    let offset = 0;
    let dirSize = 0;
    for (const entry of entries) {
      const name = enc.encode(entry.name);
      const data = entry.bytes instanceof Uint8Array ? entry.bytes : enc.encode(String(entry.bytes));
      const crc = crc32(data);
      const local = new Uint8Array(30);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 2048, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, name.length, true);
      const central = new Uint8Array(46);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      central.set(local.subarray(4), 6);
      cv.setUint32(42, offset, true);
      locals.push(local, name, data);
      centrals.push(central, name);
      offset += 30 + name.length + data.length;
      dirSize += 46 + name.length;
    }
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, dirSize, true);
    ev.setUint32(16, offset, true);
    const total = offset + dirSize + 22;
    const out = new Uint8Array(total);
    let pos = 0;
    for (const part of [...locals, ...centrals, end]) {
      out.set(part, pos);
      pos += part.length;
    }
    return out;
  }

  function buildWebManifest(name = 'My Website', bgColor = '#ffffff', themeColor = '#2563eb') {
    return JSON.stringify({
      name: String(name || 'My Website').slice(0, 80),
      short_name: String(name || 'App').slice(0, 32),
      icons: [
        { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' }
      ],
      theme_color: themeColor,
      background_color: bgColor,
      display: 'standalone'
    }, null, 2) + '\n';
  }

  function buildHtmlSnippet() {
    return [
      '<link rel="icon" href="/favicon.ico" sizes="any">',
      '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
      '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
      '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
      '<link rel="manifest" href="/site.webmanifest">',
      ''
    ].join('\n');
  }

  return {
    buildIco,
    crc32,
    buildStoreZip,
    buildWebManifest,
    buildHtmlSnippet
  };
}));
