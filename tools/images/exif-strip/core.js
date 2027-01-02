(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['exif-strip'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const PNG_DROP = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME']);

  function detectFormat(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 12) return null;
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpeg';
    if (PNG_SIG.every((b, i) => bytes[i] === b)) return 'png';
    if (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) return 'webp';
    return null;
  }

  function hasExifGpsTag(payload) {
    // Check "Exif\0\0" header then TIFF endianness + IFD0 entries for tag 0x8825 (GPSInfoIFDPointer)
    if (payload.length < 16) return false;
    if (payload[0] !== 0x45 || payload[1] !== 0x78 || payload[2] !== 0x69 || payload[3] !== 0x66 || payload[4] !== 0 || payload[5] !== 0) {
      return false;
    }
    const tiff = payload.subarray(6);
    if (tiff.length < 8) return false;
    const le = tiff[0] === 0x49 && tiff[1] === 0x49;
    const be = tiff[0] === 0x4d && tiff[1] === 0x4d;
    if (!le && !be) return false;
    const dv = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
    if (dv.getUint16(2, le) !== 42) return false;
    const ifdOffset = dv.getUint32(4, le);
    if (ifdOffset + 2 > tiff.length) return false;
    const count = dv.getUint16(ifdOffset, le);
    for (let i = 0; i < count; i++) {
      const entry = ifdOffset + 2 + i * 12;
      if (entry + 12 > tiff.length) break;
      if (dv.getUint16(entry, le) === 0x8825) return true;
    }
    return false;
  }

  function ascii(bytes, start, len) {
    let s = '';
    for (let i = start; i < start + len && i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return s;
  }

  function inspectMetadata(bytes) {
    const format = detectFormat(bytes);
    if (!format) throw new Error('Choose a JPEG, PNG or WebP image.');
    const items = [];
    let metadataBytes = 0;
    let hasGps = false;
    let hasExif = false;
    let hasXmp = false;

    if (format === 'jpeg') {
      let i = 2;
      while (i + 1 < bytes.length) {
        if (bytes[i] !== 0xff) break;
        while (i < bytes.length && bytes[i] === 0xff) i++;
        if (i >= bytes.length) break;
        const marker = bytes[i++];
        if (marker === 0xda || marker === 0xd9) break; // SOS or EOI
        if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
        if (i + 2 > bytes.length) break;
        const segLen = (bytes[i] << 8) | bytes[i + 1];
        if (segLen < 2 || i + segLen > bytes.length) break;
        const payload = bytes.subarray(i + 2, i + segLen);
        if (marker >= 0xe1 && marker <= 0xef) {
          let label = 'APP' + (marker - 0xe0);
          if (marker === 0xe1 && ascii(payload, 0, 4) === 'Exif') {
            label = 'APP1 (EXIF)';
            hasExif = true;
            if (hasExifGpsTag(payload)) hasGps = true;
          } else if (marker === 0xe1 && ascii(payload, 0, 28).includes('adobe.com/xap')) {
            label = 'APP1 (XMP)';
            hasXmp = true;
          } else if (marker === 0xe2) {
            label = 'APP2 (ICC/MPF)';
          } else if (marker === 0xed) {
            label = 'APP13 (IPTC/Photoshop)';
          }
          items.push({ name: label, bytes: segLen + 2 });
          metadataBytes += segLen + 2;
        } else if (marker === 0xfe) {
          items.push({ name: 'COM (comment)', bytes: segLen + 2 });
          metadataBytes += segLen + 2;
        }
        i += segLen;
      }
    } else if (format === 'png') {
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      let i = 8;
      while (i + 12 <= bytes.length) {
        const len = dv.getUint32(i, false);
        const type = ascii(bytes, i + 4, 4);
        const chunkTotal = 12 + len;
        if (i + chunkTotal > bytes.length) break;
        if (PNG_DROP.has(type)) {
          items.push({ name: 'PNG ' + type, bytes: chunkTotal });
          metadataBytes += chunkTotal;
          if (type === 'eXIf') {
            hasExif = true;
            const p = bytes.subarray(i + 8, i + 8 + len);
            if (p.length >= 8) {
              const fake = new Uint8Array(6 + p.length);
              fake.set([0x45, 0x78, 0x69, 0x66, 0, 0], 0);
              fake.set(p, 6);
              if (hasExifGpsTag(fake)) hasGps = true;
            }
          }
        }
        if (type === 'IEND') break;
        i += chunkTotal;
      }
    } else if (format === 'webp') {
      if (bytes.length >= 21 && ascii(bytes, 12, 4) === 'VP8X') {
        const flags = bytes[20];
        if (flags & 0x08) { hasExif = true; items.push({ name: 'WebP EXIF flag', bytes: 0 }); }
        if (flags & 0x04) { hasXmp = true; items.push({ name: 'WebP XMP flag', bytes: 0 }); }
      }
      let i = 12;
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      while (i + 8 <= bytes.length) {
        const fourcc = ascii(bytes, i, 4);
        const chunkLen = dv.getUint32(i + 4, true);
        const padded = 8 + chunkLen + (chunkLen & 1);
        if (fourcc === 'EXIF') { hasExif = true; items.push({ name: 'WebP EXIF', bytes: padded }); metadataBytes += padded; }
        if (fourcc === 'XMP ') { hasXmp = true; items.push({ name: 'WebP XMP', bytes: padded }); metadataBytes += padded; }
        i += padded;
      }
    }

    return { format, totalBytes: bytes.length, metadataBytes, hasGps, hasExif, hasXmp, items };
  }

  function stripJpegMetadata(bytes) {
    if (detectFormat(bytes) !== 'jpeg') throw new Error('Input is not a valid JPEG file.');
    const parts = [bytes.subarray(0, 2)];
    let i = 2;
    while (i + 1 < bytes.length) {
      if (bytes[i] !== 0xff) {
        parts.push(bytes.subarray(i));
        break;
      }
      const markerStart = i;
      while (i < bytes.length && bytes[i] === 0xff) i++;
      if (i >= bytes.length) break;
      const marker = bytes[i++];
      if (marker === 0xda) {
        parts.push(bytes.subarray(markerStart));
        break;
      }
      if (marker === 0xd9) {
        parts.push(bytes.subarray(markerStart, i));
        break;
      }
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        parts.push(bytes.subarray(markerStart, i));
        continue;
      }
      if (i + 2 > bytes.length) break;
      const segLen = (bytes[i] << 8) | bytes[i + 1];
      const segEnd = i + segLen;
      if (segLen < 2 || segEnd > bytes.length) break;
      const drop = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
      if (!drop) parts.push(bytes.subarray(markerStart, segEnd));
      i = segEnd;
    }
    const total = parts.reduce((n, p) => n + p.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const p of parts) { out.set(p, pos); pos += p.length; }
    return out;
  }

  function stripPngMetadata(bytes) {
    if (detectFormat(bytes) !== 'png') throw new Error('Input is not a valid PNG file.');
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const parts = [bytes.subarray(0, 8)];
    let i = 8;
    while (i + 12 <= bytes.length) {
      const len = dv.getUint32(i, false);
      const type = ascii(bytes, i + 4, 4);
      const chunkTotal = 12 + len;
      if (i + chunkTotal > bytes.length) break;
      if (!PNG_DROP.has(type)) parts.push(bytes.subarray(i, i + chunkTotal));
      if (type === 'IEND') break;
      i += chunkTotal;
    }
    const total = parts.reduce((n, p) => n + p.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const p of parts) { out.set(p, pos); pos += p.length; }
    return out;
  }

  return {
    detectFormat,
    inspectMetadata,
    stripJpegMetadata,
    stripPngMetadata
  };
}));
