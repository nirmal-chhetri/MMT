// Extract sentences verbatim, preserving selection order and source page numbers.
export function summarize(texts, indices) {
  const seen = new Set(), counts = new Map(), lines = [];
  const ignored = new Set('the and for that this from were have with are was their which not into these through they your our will can but has more than also such'.split(' '));
  for (const [i, text] of texts.entries()) {
    const normalized = text.replace(/\s+/g, ' ').trim();
    for (const sentence of normalized.split(/(?<=[.!?。！？।])\s+/u)) {
      if (!sentence || seen.has(sentence)) continue;
      if (lines.length >= 12000 || sentence.length > 5000) throw Error('Select fewer pages with sentence breaks.');
      seen.add(sentence);
      const words = new Set((sentence.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [])
        .filter(w => w.length > 2 && !ignored.has(w)));
      for (const w of words) counts.set(w, (counts.get(w) || 0) + 1);
      lines.push({ sentence, words, page:indices[i]+1, order:lines.length });
    }
  }
  if (!lines.length) throw Error('No selectable text found. Scans need OCR first.');
  for (const line of lines) {
    let total = 0;
    for (const w of line.words) total += Math.log1p(counts.get(w));
    line.score = total / Math.sqrt(1 + line.words.size);
  }
  return lines.sort((a,b)=>b.score-a.score).slice(0,Math.min(8,Math.max(3,Math.ceil(lines.length/5))))
    .sort((a,b)=>a.order-b.order).map(l=>'Page '+l.page+'  '+l.sentence).join('\n\n');
}
