import fs from 'node:fs';
import path from 'node:path';

const examples = {
  words: 'Paste a draft to check a word limit. Select just the introduction in your editor and paste it separately to count that section.',
  json: 'Try {"items":[1,2]} to see nested values. If validation fails, check for single quotes, comments or a trailing comma.',
  percent: 'To find 15% of 80, use 15 as the percentage and 80 as the value. The result is 12.',
  units: 'Choose Weight and convert 1.25 kilograms to grams. You should get 1,250 grams.',
  base64: 'Encode the word Hello to get SGVsbG8=. Decode that string to recover the original text.',
  timestamp: 'For the same instant, try 1704067200 in seconds or 1704067200000 in milliseconds. Both represent January 1, 2024 at midnight UTC.',
  'pdf-merge': 'Choose at least two PDFs. Use the arrows to move a cover sheet above the main document, then download the combined copy.',
  'pdf-split': 'For a ten-page document, set pages per file to 3. The ZIP will contain four PDFs with 3, 3, 3 and 1 pages.',
  'pdf-organize': 'Enter 3,1,3,2 to put the third page first, repeat it after page one and finish with page two.',
  'pdf-extract': 'Enter 1,4-6 to keep the cover and pages four through six in a new four-page document.',
  'pdf-compress': 'Start with a scan and compare file sizes. This creates image-only pages, so keep your original if you need selectable text or links.',
  'pdf-export': 'Select a single page for one image. Choose a range such as 2-5 to download four images together in a ZIP.',
  'pdf-text': 'Choose a page range or leave it blank for the whole document. A scan without a text layer needs optical character recognition first.',
  'pdf-crop': 'Enter 36 points on each side to hide half an inch from every edge. Cropping does not erase hidden content.'
};

// Generated tool panels use JSON literals for their built-in examples.
// Read only those literals, without importing or executing tool code at build time.
export function toolExample(record) {
  const tip = examples[record.meta.id];
  if (tip) return { tip };
  if (!record.hasCore) return null;
  const source = fs.readFileSync(path.join(path.dirname(record.metaPath), 'core.js'), 'utf8');
  const block = source.match(/panelConfig:\s*\{\s*sample:\s*("(?:[^"\\]|\\.)*")\s*,\s*modes:\s*(\[[^\r\n]*?\]),/);
  if (!block) return null;
  try {
    const sample = JSON.parse(block[1]);
    const modes = JSON.parse(block[2]);
    if (!sample.trim() || sample.length > 240 || !Array.isArray(modes) || !modes.length ||
        !modes.every(m => typeof m === 'string') || modes[0].length > 100) return null;
    return { sample, mode: modes[0] };
  } catch {
    // Other configurations use JS expressions, not JSON.
    return null;
  }
}
