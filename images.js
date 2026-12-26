const maxPixels = 16000000;

function validDimensions(width, height) {
  return Number.isInteger(width) && Number.isInteger(height)
    && width > 0 && height > 0 && width <= 16384 && height <= 16384
    && width * height <= maxPixels;
}

function fileSize(bytes) {
  if (bytes < 1000) return bytes + ' B';
  if (bytes < 1000000) return (bytes / 1000).toFixed(1) + ' KB';
  return (bytes / 1000000).toFixed(2) + ' MB';
}

function parseImageDimensions(type, bytes) {
  if (!(bytes instanceof Uint8Array)) return null;
  if (type === 'image/png') {
    if (bytes.length < 24 || String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]) !== 'IHDR') return null;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { width: dv.getUint32(16, false), height: dv.getUint32(20, false) };
  }
  if (type === 'image/webp') {
    if (bytes.length < 16) return null;
    const fourcc = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
    if (fourcc === 'VP8X' && bytes.length >= 30) {
      return {
        width: 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)),
        height: 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16))
      };
    }
    if (fourcc === 'VP8 ' && bytes.length >= 30 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      return {
        width: (bytes[26] | (bytes[27] << 8)) & 0x3fff,
        height: (bytes[28] | (bytes[29] << 8)) & 0x3fff
      };
    }
    if (fourcc === 'VP8L' && bytes.length >= 25 && bytes[20] === 0x2f) {
      const bits = bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24);
      return {
        width: (bits & 0x3fff) + 1,
        height: ((bits >>> 14) & 0x3fff) + 1
      };
    }
    return null;
  }
  if (type === 'image/jpeg') {
    let i = 2;
    while (i + 1 < bytes.length) {
      while (i < bytes.length && bytes[i] !== 0xff) i++;
      while (i < bytes.length && bytes[i] === 0xff) i++;
      if (i >= bytes.length) break;
      const marker = bytes[i++];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
      if (i + 1 >= bytes.length) break;
      const len = (bytes[i] << 8) | bytes[i + 1];
      if (len < 2 || i + len > bytes.length) break;
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        if (i + 6 < bytes.length) {
          return {
            width: (bytes[i + 5] << 8) | bytes[i + 6],
            height: (bytes[i + 3] << 8) | bytes[i + 4]
          };
        }
        break;
      }
      i += len;
    }
  }
  return null;
}

async function readImage(file) {
  if (file.size > 12000000) throw new Error('Choose an image up to 12 MB.');
  const probe = new Uint8Array(await file.slice(0, Math.min(file.size, 65536)).arrayBuffer());
  if (probe.length < 12) throw new Error('Choose a JPEG, PNG, or WebP image.');
  const header = probe.subarray(0, 12);
  const signature = String.fromCharCode(...header);
  const png = signature.startsWith('\x89PNG\r\n\x1a\n');
  const jpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;
  const webp = signature.startsWith('RIFF') && signature.slice(8, 12) === 'WEBP';
  if (!png && !jpeg && !webp) throw new Error('Choose a JPEG, PNG, or WebP image.');

  // Decode only the recognized raster format, regardless of the filename.
  const type = png ? 'image/png' : jpeg ? 'image/jpeg' : 'image/webp';
  let dims = parseImageDimensions(type, probe);
  if (!dims && type === 'image/jpeg' && file.size > probe.length) {
    dims = parseImageDimensions(type, new Uint8Array(await file.arrayBuffer()));
  }
  if (dims && !validDimensions(dims.width, dims.height)) {
    throw new Error('Use up to 16 megapixels and 16,384 pixels per side.');
  }
  const url = URL.createObjectURL(file.slice(0, file.size, type));
  const image = new Image();
  return new Promise((resolve, reject) => {
    image.onload = () => {
      if (!validDimensions(image.naturalWidth, image.naturalHeight)) {
        URL.revokeObjectURL(url);
        reject(new Error('Use up to 16 megapixels and 16,384 pixels per side.'));
        return;
      }
      resolve({ image, url, type, size: file.size });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be opened. Try another file.'));
    };
    image.src = url;
  });
}

async function exportImage(image, width, height, type, quality) {
  if (!validDimensions(width, height)) {
    throw new Error('Use whole pixels, up to 16 megapixels and 16,384 pixels per side.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  try {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    if (type === 'image/jpeg') {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, width, height);
    }
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, width, height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, type, quality));
    if (!blob || blob.type !== type) throw new Error('Format unavailable');
    return blob;
  } catch {
    throw new Error('Could not export this image. Try a smaller image or another format.');
  } finally {
    canvas.width = canvas.height = 0;
  }
}

function setupImage(id) {
  const resizer = id === 'resize';
  const ws = document.querySelector('#workspace');
  const nt = document.querySelector('#notice');
  const f = name => (window.MMT?.ui?.field ? window.MMT.ui.field(name) : ws.querySelector('#' + name));
  const file = f('file');
  const drop = ws.querySelector('.drop');
  const preview = f('preview');
  const stage = f('stage');
  const comparison = f('comparison');
  const after = f('after');
  const split = f('split');
  const area = ws.querySelector('.image-area');
  const format = f('format');
  const quality = f('quality');
  const width = f('width');
  const height = f('height');
  const process = f('process');
  const download = f('download');
  let source;
  let version = 0;
  if (!resizer) format.querySelector('[value="image/png"]').remove();
  f('resize').hidden = !resizer;
  process.textContent = resizer ? 'Resize image' : 'Compress image';

  // Changing options, clearing or closing invalidates pending file reads and exports.
  function invalidate() {
    version++;
    nt.textContent = '';
    comparison.hidden = true;
    after.removeAttribute('src');
    if (download.hasAttribute('href')) URL.revokeObjectURL(download.href);
    download.removeAttribute('href');
    download.hidden = true;
    process.disabled = false;
    process.hidden = false;
    f('quality-label').hidden = format.value === 'image/png';
    ws.querySelector('output').textContent = quality.value + '%';
  }

  function clear() {
    invalidate();
    if (source) URL.revokeObjectURL(source.url);
    source = null;
    file.value = '';
    preview.removeAttribute('src');
    stage.hidden = true;
    drop.hidden = false;
    f('image-options').hidden = true;
  }

  async function load(fileToRead) {
    if (!fileToRead) return;
    clear();
    const request = version;
    nt.textContent = 'Reading image…';
    try {
      const next = await readImage(fileToRead);
      if (request !== version) {
        URL.revokeObjectURL(next.url);
        return;
      }
      source = next;
      preview.src = source.url;
      stage.hidden = false;
      drop.hidden = true;
      width.value = source.image.naturalWidth;
      height.value = source.image.naturalHeight;
      f('original').textContent = width.value + ' × ' + height.value + ' px · ' + fileSize(source.size);
      f('image-options').hidden = false;
      format.value = !resizer && source.type === 'image/png' ? 'image/webp' : source.type;
      invalidate();
    } catch (error) {
      if (request === version) nt.textContent = error.message;
    }
  }

  file.onchange = () => load(file.files[0]);
  f('choose').onclick = () => file.click();
  split.oninput = () => {
    comparison.style.setProperty('--split', split.value + '%');
    split.setAttribute('aria-valuetext', split.value + '% original');
  };
  area.ondragover = event => event.preventDefault();
  area.ondrop = event => {
    event.preventDefault();
    load(event.dataTransfer.files[0]);
  };
  f('remove').onclick = clear;
  format.onchange = quality.oninput = invalidate;
  width.oninput = height.oninput = event => {
    invalidate();
    if (!source) return;
    const ratio = source.image.naturalWidth / source.image.naturalHeight;
    if (event.target === width) {
      height.value = width.value ? Math.max(1, Math.round(width.value / ratio)) : '';
    } else {
      width.value = height.value ? Math.max(1, Math.round(height.value * ratio)) : '';
    }
  };

  process.onclick = async () => {
    if (!source) return;
    const request = version;
    const type = format.value;
    process.disabled = true;
    nt.textContent = 'Preparing image…';
    try {
      const blob = await exportImage(source.image, width.valueAsNumber, height.valueAsNumber, type, quality.value / 100);
      if (request !== version) return;
      download.href = URL.createObjectURL(blob);
      after.src = download.href;
      split.value = '50';
      split.oninput();
      comparison.hidden = false;
      download.download = 'mmt-image.' + type.split('/')[1];
      download.textContent = 'Download ' + fileSize(blob.size);
      process.hidden = true;
      download.hidden = false;
      download.focus();
      nt.textContent = !resizer && blob.size >= source.size
        ? 'This file is no smaller than the original. Try lower quality or another format.'
        : 'Drag the divider to compare the two images.';
    } catch (error) {
      if (request !== version) return;
      process.disabled = false;
      nt.textContent = error.message;
    }
  };
  return clear;
}

window.MMT = window.MMT || {};
window.MMT.imageLib = { readImage, exportImage, fileSize, validDimensions, parseImageDimensions };
