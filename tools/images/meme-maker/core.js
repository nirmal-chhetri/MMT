(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['meme-maker'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function wrapCaptionLines(text, maxCharsPerLine = 28) {
    const clean = typeof text === 'string' ? text.trim().replace(/\s+/g, ' ') : '';
    if (!clean) return [];
    const limit = Math.max(8, Math.min(80, Math.round(maxCharsPerLine)));
    const words = clean.split(' ');
    const lines = [];
    let current = '';
    for (const word of words) {
      if (!current) {
        if (word.length <= limit) {
          current = word;
        } else {
          for (let i = 0; i < word.length; i += limit) {
            lines.push(word.slice(i, i + limit));
          }
        }
      } else if ((current.length + 1 + word.length) <= limit) {
        current += ' ' + word;
      } else {
        lines.push(current);
        if (word.length <= limit) {
          current = word;
        } else {
          current = '';
          for (let i = 0; i < word.length; i += limit) {
            const chunk = word.slice(i, i + limit);
            if (i + limit < word.length) lines.push(chunk);
            else current = chunk;
          }
        }
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function computeMemeLayout(w, h, opts = {}) {
    if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) {
      throw new Error('Image dimensions must be positive.');
    }
    const style = opts.style === 'bar' ? 'bar' : 'classic';
    const scale = Math.max(0.5, Math.min(2, Number(opts.fontScale) || 1));
    const uppercase = opts.uppercase !== false;
    const rawTop = typeof opts.topText === 'string' ? opts.topText : '';
    const rawBot = typeof opts.bottomText === 'string' ? opts.bottomText : '';
    const topStr = uppercase ? rawTop.toUpperCase() : rawTop;
    const botStr = uppercase ? rawBot.toUpperCase() : rawBot;

    const baseSize = Math.max(18, Math.round(Math.min(w, h) * 0.085 * scale));
    const fontSize = Math.min(180, baseSize);
    const strokeWidth = Math.max(2, Math.round(fontSize * 0.14));
    const lineHeight = Math.round(fontSize * 1.18);
    const maxChars = Math.max(10, Math.floor((w * 0.9) / (fontSize * 0.56)));

    const topLines = wrapCaptionLines(topStr, maxChars);
    const bottomLines = wrapCaptionLines(botStr, maxChars);
    const padY = Math.max(12, Math.round(h * 0.035));

    if (style === 'bar') {
      const barPad = Math.max(16, Math.round(fontSize * 0.55));
      const barHeight = topLines.length ? topLines.length * lineHeight + barPad * 2 : 0;
      const canvasW = Math.round(w);
      const canvasH = Math.round(h + barHeight);
      const topPositions = topLines.map((_, i) => Math.round(barPad + lineHeight * (i + 0.5)));
      const bottomPositions = bottomLines.map((_, i) =>
        Math.round(canvasH - padY - lineHeight * (bottomLines.length - 1 - i) - lineHeight * 0.5)
      );
      return {
        style,
        canvasW,
        canvasH,
        imageY: barHeight,
        barHeight,
        fontSize,
        strokeWidth,
        lineHeight,
        topLines,
        bottomLines,
        topPositions,
        bottomPositions
      };
    }

    const canvasW = Math.round(w);
    const canvasH = Math.round(h);
    const topPositions = topLines.map((_, i) => Math.round(padY + lineHeight * (i + 0.5)));
    const bottomPositions = bottomLines.map((_, i) =>
      Math.round(canvasH - padY - lineHeight * (bottomLines.length - 1 - i) - lineHeight * 0.5)
    );
    return {
      style,
      canvasW,
      canvasH,
      imageY: 0,
      barHeight: 0,
      fontSize,
      strokeWidth,
      lineHeight,
      topLines,
      bottomLines,
      topPositions,
      bottomPositions
    };
  }

  return {
    wrapCaptionLines,
    computeMemeLayout
  };
}));
