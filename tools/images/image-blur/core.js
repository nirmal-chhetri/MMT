(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['image-blur'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function normalizeRect(x1, y1, x2, y2, maxW, maxH) {
    const left = clamp(Math.floor(Math.min(x1, x2)), 0, maxW);
    const top = clamp(Math.floor(Math.min(y1, y2)), 0, maxH);
    const right = clamp(Math.ceil(Math.max(x1, x2)), 0, maxW);
    const bottom = clamp(Math.ceil(Math.max(y1, y2)), 0, maxH);
    const w = right - left;
    const h = bottom - top;
    if (w < 2 || h < 2) return null;
    return { x: left, y: top, w, h };
  }

  function clampRect(rect, width, height) {
    if (!rect) return null;
    return normalizeRect(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h, width, height);
  }

  function pixelateRegion(data, width, height, rect, blockSize = 14) {
    const r = clampRect(rect, width, height);
    if (!r) return;
    const step = Math.max(2, Math.min(128, Math.round(blockSize)));
    for (let by = r.y; by < r.y + r.h; by += step) {
      const yEnd = Math.min(r.y + r.h, by + step);
      for (let bx = r.x; bx < r.x + r.w; bx += step) {
        const xEnd = Math.min(r.x + r.w, bx + step);
        let sr = 0, sg = 0, sb = 0, sa = 0, count = 0;
        for (let y = by; y < yEnd; y++) {
          for (let x = bx; x < xEnd; x++) {
            const idx = (y * width + x) * 4;
            sr += data[idx];
            sg += data[idx + 1];
            sb += data[idx + 2];
            sa += data[idx + 3];
            count++;
          }
        }
        const ar = Math.round(sr / count);
        const ag = Math.round(sg / count);
        const ab = Math.round(sb / count);
        const aa = Math.round(sa / count);
        for (let y = by; y < yEnd; y++) {
          for (let x = bx; x < xEnd; x++) {
            const idx = (y * width + x) * 4;
            data[idx] = ar;
            data[idx + 1] = ag;
            data[idx + 2] = ab;
            data[idx + 3] = aa;
          }
        }
      }
    }
  }

  // Two-pass separable box blur inside rect (identical across Chrome/Firefox/Safari).
  function blurRegion(data, width, height, rect, radius = 10) {
    const r = clampRect(rect, width, height);
    if (!r) return;
    const rad = Math.max(1, Math.min(48, Math.round(radius)));
    const rw = r.w;
    const rh = r.h;
    const bufA = new Uint8ClampedArray(rw * rh * 4);
    const bufB = new Uint8ClampedArray(rw * rh * 4);

    for (let y = 0; y < rh; y++) {
      const srcRow = (r.y + y) * width + r.x;
      bufA.set(data.subarray(srcRow * 4, (srcRow + rw) * 4), y * rw * 4);
    }

    for (let pass = 0; pass < 2; pass++) {
      // Horizontal pass: bufA -> bufB
      for (let y = 0; y < rh; y++) {
        let sr = 0, sg = 0, sb = 0, sa = 0;
        const rowOff = y * rw;
        const win = rad * 2 + 1;
        for (let i = -rad; i <= rad; i++) {
          const idx = (rowOff + clamp(i, 0, rw - 1)) * 4;
          sr += bufA[idx];
          sg += bufA[idx + 1];
          sb += bufA[idx + 2];
          sa += bufA[idx + 3];
        }
        for (let x = 0; x < rw; x++) {
          const out = (rowOff + x) * 4;
          bufB[out] = Math.round(sr / win);
          bufB[out + 1] = Math.round(sg / win);
          bufB[out + 2] = Math.round(sb / win);
          bufB[out + 3] = Math.round(sa / win);
          const rem = (rowOff + clamp(x - rad, 0, rw - 1)) * 4;
          const add = (rowOff + clamp(x + rad + 1, 0, rw - 1)) * 4;
          sr += bufA[add] - bufA[rem];
          sg += bufA[add + 1] - bufA[rem + 1];
          sb += bufA[add + 2] - bufA[rem + 2];
          sa += bufA[add + 3] - bufA[rem + 3];
        }
      }
      // Vertical pass: bufB -> bufA
      for (let x = 0; x < rw; x++) {
        let sr = 0, sg = 0, sb = 0, sa = 0;
        const win = rad * 2 + 1;
        for (let i = -rad; i <= rad; i++) {
          const idx = (clamp(i, 0, rh - 1) * rw + x) * 4;
          sr += bufB[idx];
          sg += bufB[idx + 1];
          sb += bufB[idx + 2];
          sa += bufB[idx + 3];
        }
        for (let y = 0; y < rh; y++) {
          const out = (y * rw + x) * 4;
          bufA[out] = Math.round(sr / win);
          bufA[out + 1] = Math.round(sg / win);
          bufA[out + 2] = Math.round(sb / win);
          bufA[out + 3] = Math.round(sa / win);
          const rem = (clamp(y - rad, 0, rh - 1) * rw + x) * 4;
          const add = (clamp(y + rad + 1, 0, rh - 1) * rw + x) * 4;
          sr += bufB[add] - bufB[rem];
          sg += bufB[add + 1] - bufB[rem + 1];
          sb += bufB[add + 2] - bufB[rem + 2];
          sa += bufB[add + 3] - bufB[rem + 3];
        }
      }
    }

    for (let y = 0; y < rh; y++) {
      const dstRow = (r.y + y) * width + r.x;
      data.set(bufA.subarray(y * rw * 4, (y + 1) * rw * 4), dstRow * 4);
    }
  }

  function solidRegion(data, width, height, rect, rgb = [17, 24, 39]) {
    const r = clampRect(rect, width, height);
    if (!r) return;
    const [cr, cg, cb] = rgb;
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        const idx = (y * width + x) * 4;
        data[idx] = cr;
        data[idx + 1] = cg;
        data[idx + 2] = cb;
        data[idx + 3] = 255;
      }
    }
  }

  return {
    normalizeRect,
    pixelateRegion,
    blurRegion,
    solidRegion
  };
}));
