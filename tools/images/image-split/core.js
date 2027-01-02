(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['image-split'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function computeGridSlices(srcW, srcH, cols = 3, rows = 3) {
    if (!Number.isInteger(srcW) || srcW < 1 || !Number.isInteger(srcH) || srcH < 1) {
      throw new Error('Image dimensions must be positive integers.');
    }
    if (!Number.isInteger(cols) || cols < 1 || cols > 6) {
      throw new Error('Columns must be between 1 and 6.');
    }
    if (!Number.isInteger(rows) || rows < 1 || rows > 6) {
      throw new Error('Rows must be between 1 and 6.');
    }
    const slices = [];
    for (let r = 0; r < rows; r++) {
      const sy = Math.floor((r * srcH) / rows);
      const ey = Math.floor(((r + 1) * srcH) / rows);
      for (let c = 0; c < cols; c++) {
        const sx = Math.floor((c * srcW) / cols);
        const ex = Math.floor(((c + 1) * srcW) / cols);
        slices.push({
          row: r,
          col: c,
          index: r * cols + c + 1,
          sx,
          sy,
          sw: ex - sx,
          sh: ey - sy
        });
      }
    }
    return slices;
  }

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildStoreZip(entries) {
    const enc = new TextEncoder();
    const locals = [];
    const centrals = [];
    let offset = 0;
    for (const entry of entries) {
      const nameBytes = enc.encode(entry.name);
      const data = entry.bytes instanceof Uint8Array ? entry.bytes : enc.encode(String(entry.bytes));
      const crc = crc32(data);

      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0, true);
      lv.setUint16(8, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lh.set(nameBytes, 30);
      locals.push(lh, data);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centrals.push(ch);

      offset += lh.length + data.length;
    }

    const centralSize = centrals.reduce((s, b) => s + b.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);

    const out = new Uint8Array(offset + centralSize + eocd.length);
    let pos = 0;
    for (const part of locals) { out.set(part, pos); pos += part.length; }
    for (const part of centrals) { out.set(part, pos); pos += part.length; }
    out.set(eocd, pos);
    return out;
  }

  return {
    computeGridSlices,
    crc32,
    buildStoreZip
  };
}));
