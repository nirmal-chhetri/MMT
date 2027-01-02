(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['palette-extract'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function clampByte(n) {
    return Math.min(255, Math.max(0, Math.round(n)));
  }

  function rgbToHex(r, g, b) {
    const to2 = v => clampByte(v).toString(16).padStart(2, '0');
    return '#' + to2(r) + to2(g) + to2(b);
  }

  function rgbToHsl(r, g, b) {
    const rn = clampByte(r) / 255;
    const gn = clampByte(g) / 255;
    const bn = clampByte(b) / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const d = max - min;
    let h = 0;
    const l = (max + min) / 2;
    let s = 0;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0));
      else if (max === gn) h = ((bn - rn) / d + 2);
      else h = ((rn - gn) / d + 4);
      h *= 60;
    }
    return {
      h: Math.round(h),
      s: Math.round(s * 100),
      l: Math.round(l * 100),
      css: 'hsl(' + Math.round(h) + ', ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%)'
    };
  }

  function distSq(a, b) {
    const dr = a[0] - b[0];
    const dg = a[1] - b[1];
    const db = a[2] - b[2];
    return dr * dr + dg * dg + db * db;
  }

  function extractDominantColors(rgbaBytes, count = 6) {
    if (!rgbaBytes || rgbaBytes.length < 4) return [];
    const k = Math.max(1, Math.min(12, Math.round(Number(count) || 6)));
    const totalPixels = Math.floor(rgbaBytes.length / 4);
    const stride = Math.max(1, Math.floor(totalPixels / 4096));
    const samples = [];
    for (let i = 0; i < totalPixels; i += stride) {
      const o = i * 4;
      if (rgbaBytes[o + 3] < 128) continue;
      samples.push([rgbaBytes[o], rgbaBytes[o + 1], rgbaBytes[o + 2]]);
    }
    if (!samples.length) return [];

    // Deterministic farthest-point seeding (reproducible across runs & tests)
    const centroids = [samples[0].slice()];
    while (centroids.length < Math.min(k, samples.length)) {
      let bestIdx = 0;
      let bestDist = -1;
      for (let i = 0; i < samples.length; i++) {
        let minD = Infinity;
        for (let c = 0; c < centroids.length; c++) {
          const d = distSq(samples[i], centroids[c]);
          if (d < minD) minD = d;
        }
        if (minD > bestDist) {
          bestDist = minD;
          bestIdx = i;
        }
      }
      if (bestDist <= 0) break;
      centroids.push(samples[bestIdx].slice());
    }

    const clusters = new Int32Array(samples.length);
    const counts = new Array(centroids.length).fill(0);
    for (let iter = 0; iter < 8; iter++) {
      const sumR = new Array(centroids.length).fill(0);
      const sumG = new Array(centroids.length).fill(0);
      const sumB = new Array(centroids.length).fill(0);
      counts.fill(0);
      for (let i = 0; i < samples.length; i++) {
        let bestC = 0;
        let bestD = Infinity;
        for (let c = 0; c < centroids.length; c++) {
          const d = distSq(samples[i], centroids[c]);
          if (d < bestD) { bestD = d; bestC = c; }
        }
        clusters[i] = bestC;
        counts[bestC]++;
        sumR[bestC] += samples[i][0];
        sumG[bestC] += samples[i][1];
        sumB[bestC] += samples[i][2];
      }
      for (let c = 0; c < centroids.length; c++) {
        if (counts[c] > 0) {
          centroids[c][0] = sumR[c] / counts[c];
          centroids[c][1] = sumG[c] / counts[c];
          centroids[c][2] = sumB[c] / counts[c];
        }
      }
    }

    const total = samples.length;
    const out = [];
    for (let c = 0; c < centroids.length; c++) {
      if (!counts[c]) continue;
      const r = clampByte(centroids[c][0]);
      const g = clampByte(centroids[c][1]);
      const b = clampByte(centroids[c][2]);
      const hsl = rgbToHsl(r, g, b);
      out.push({
        r,
        g,
        b,
        hex: rgbToHex(r, g, b),
        rgb: 'rgb(' + r + ', ' + g + ', ' + b + ')',
        hsl: hsl.css,
        pct: Math.round((counts[c] / total) * 1000) / 10
      });
    }
    out.sort((a, b) => b.pct - a.pct);
    return out;
  }

  function formatCssVariables(palette) {
    if (!Array.isArray(palette) || !palette.length) return '';
    const lines = [':root {'];
    palette.forEach((c, i) => {
      lines.push('  --color-' + (i + 1) + ': ' + c.hex + ';');
    });
    lines.push('}');
    return lines.join('\n');
  }

  return {
    rgbToHex,
    rgbToHsl,
    extractDominantColors,
    formatCssVariables
  };
}));
