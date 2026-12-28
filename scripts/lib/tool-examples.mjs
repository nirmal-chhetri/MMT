import fs from 'node:fs';
import path from 'node:path';

const examples = {
  'pdf-summary': 'Select pages 2-5 of a report. Read each quoted sentence alongside its original page to check the context. Scanned pages need a text layer first.',
  'pdf-word': 'Try two pages of selectable text. Open the DOCX and review the paragraph breaks. Tables, pictures and columns may need to be rebuilt.',
  'pdf-office': 'For a draft from a spreadsheet, save the workbook after recalculating it. The converter reads cached cell values and reflows them as text.',
  'pdf-excel': 'Use a text-based statement. Check columns, signs and decimal separators in the workbook before doing calculations.',
  'pdf-powerpoint': 'Use the page range 1,3,5 to turn those three PDF pages into slides. Each slide contains a picture of the page.',
  'pdf-sign': 'Enter a name and choose a position for the visible mark. This does not certify the identity of the signer.',
  'pdf-redact': 'Practice on a sample first. Enter 1, 0, 0, 100, 20 to cover the top fifth of page one. Inspect the downloaded pixels before sharing.',
  'pdf-embedded': 'Try a PDF containing a photo. For a vector illustration or a screenshot of the whole page, use PDF to images instead.',
  'pdf-from-eml': 'Export an email as an EML file from your mail app. Check the sender, subject and visible text in the converted document before filing it.',
  'pdf-from-rtf': 'Choose a small RTF letter, then check paragraph breaks and accented characters in the PDF. Embedded pictures are skipped.',
  'pdf-tiles': 'Choose TIFF for bitmap workflows. SVG wraps the rendered page as an image and does not reconstruct editable paths.',
  'pdf-repair': 'Keep the source document and try rebuilding a copy. Check the page count and open the last page to catch missing content.',
  'pdf-clean': 'Check the exported file properties. Attachments, images, visible text and other objects can still contain identifying information.',
  'pdf-scan': 'Photograph a flat page under even lighting. Check the edges of the image and add the next page in reading order.',
  'graphing-calculator': 'Plot x^2 from −3 to 3. The curve reaches zero at x = 0 and rises to 9 at both ends. Use 2*x for multiplication.',
  'scientific-calculator': 'Choose Degrees and enter sin(90) to get 1. Switch to Radians to evaluate expressions with pi.',
  'formula-calculator': 'Try x^2 over the interval from 0 to 10. Check the row for x = 4, where the result should be 16.',
  'final-grade': 'With an 85% average and a final worth 40%, you need 97.5% on the final to finish at 90%.',
  'fraction-percent': 'Select decimal or percent to fraction. Enter 75 and choose % to get 3/4, equivalent to 0.75.',
  'chart-maker': 'Choose XY scatter. Put 1,2 on the first line and 2,4 on the second to plot two points on the line y = 2x.',
  'line-count': 'Put an empty line between two headings. The result counts three lines, of which one is blank.',
  archive: 'Create a ZIP from two text files. Switch to extraction, choose the downloaded ZIP and save a single file from the list.',
  'photo-editor': 'Crop 10% from both left and right edges of a 1000-pixel-wide image. The result is 800 pixels wide before rotation.',
  'photo-collage': 'Choose four photos and two columns for a square grid. Check the center crop of each photo before saving.',
  'voice-recorder': 'Start a brief test recording, say a few words and press Stop. Download the clip before starting another take.',
  'mic-test': 'Sustain a single note near the microphone. A steady 440 Hz tone should show approximately A4. The meter reports digital signal level in dBFS.',
  camera: 'Choose the front camera, start the preview and select Mirror. Save a PNG if needed, then press Stop to disconnect.',
  'screen-recorder': 'Choose a single tab with no private content. Stop the capture and save the silent recording before leaving.',
  'alarm-clock': 'Set a test alarm for a minute from now. Keep the tab awake and check your volume first. Browser sleep can delay the alert.',
  speedometer: 'Press Start and allow location access. A sensor reading of 10 meters per second appears as 36 km/h. Stop ends the session and clears the display.',
  'text-speech': 'Select an installed voice and read one paragraph aloud. If no local voice appears, check your device language settings.',
  'task-list': 'Add two tasks, check one off and download the list before leaving. A new session starts with an empty list.',
  compress: 'Choose a photo, select WebP and start at 80% quality. Compare the original with the preview, especially around small text. Check the new file size before downloading.',
  password: 'Choose the length and character types the destination accepts. Generate a fresh password for each account and save it in your password manager before leaving.',
  color: 'Enter #FF8000 to get RGB values of 255, 128 and 0. Use the picker to adjust the shade and copy the format your design needs.',
  uuid: 'Select UUID v4 for random identifiers or v7 to sort by creation time. Generate two IDs to compare their formats.',
  case: 'Paste a heading such as Summer Reading List. Select lowercase to get summer reading list. Check acronyms and proper names after changing case.',
  resize: 'Choose a 1600 × 900 photo and set the width to 800 pixels. With proportions preserved, the height becomes 450 pixels.',
  url: 'Encode the search term blue & green to get blue%20%26%20green. Encode one parameter value at a time so URL separators stay intact.',
  hash: 'Enter abc without a line break and select SHA-256. The result starts with ba7816bf. A trailing space or newline changes the digest.',
  diff: 'Paste an earlier draft on the left and a revision on the right. Change one line to see the removed text and its replacement.',
  regex: 'Use [0-9]+ to find a sequence of digits in Order 104. The match is 104. Enable global matching to find further groups of digits.',
  jwt: 'Use a sample token to inspect its header and claims. Compare the expiry with the current time. Decoding alone cannot verify who signed the token.',
  'csv-json': 'Put city,country on the first line and Pokhara,Nepal on the next. Convert to JSON and check that each heading becomes a field name.',
  'markdown-preview': 'Type ## Shopping list, add a blank line and then type - Apples. Check the heading and bullet in the preview.',
  contrast: 'Compare #000000 text against a #FFFFFF background. The contrast ratio is 21 to 1. Change one color to see the effect on readability.',
  lines: 'Paste three lines containing red, blue and red. Remove duplicates to keep one copy of each color.',
  discount: 'Enter a price of 80 and a discount of 25%. The saving is 20 and the final price is 60.',
  'image-convert': 'Choose a transparent PNG and export it as WebP to preserve transparency. JPEG replaces transparent areas with a solid background.',
  'svg-sanitize': 'Paste SVG markup and compare the cleaned output with the original. Review any removed attributes and check the graphic before publishing.',
  'number-base': 'Choose decimal as the source and enter 255. The equivalent is FF in hexadecimal or 11111111 in binary.',
  'date-diff': 'Compare January 1 and January 8 of the same year. Seven days elapse between those dates.',
  cron: 'Enter 0 9 * * 1 to schedule a task for Mondays at 09:00 UTC. Check the next five runs against your intended schedule.',
  slug: 'Enter Summer Reading List to produce summer-reading-list. Review the slug before publishing a permanent URL.',
  'html-entities': 'Encode A & B to get A &amp; B. Switch to decoding and paste the result to recover the original text.',
  'aspect-ratio': 'Enter 1920 by 1080 pixels. The simplified ratio is 16 to 9. At a width of 1280 pixels the matching height is 720.',
  age: 'Enter a date of birth and check the completed years, months and days. The next birthday countdown shows how long remains until the next full year.',
  bmi: 'Choose metric units and enter 70 kilograms and 175 centimeters. The calculation divides 70 by 1.75 squared, giving about 22.9.',
  'loan-emi': 'For a principal of 1,200 over 12 months with zero interest, each payment is 100. Change the rate to see how interest changes the total.',
  'compound-interest': 'Start with 1,000, compound annually at 5% for two years and leave contributions at zero. The ending balance is 1,102.50.',
  tip: 'For a bill of 60 with a 15% tip, the tip is 9. Split the total of 69 among three diners for 23 each.',
  chmod: 'Enter 644. The owner can read and write, while the group and other users have read access only.',
  cidr: 'Enter 192.0.2.0/24 to inspect a documentation network. The subnet mask is 255.255.255.0 and the broadcast address is 192.0.2.255.',
  hmac: 'Use sample text and a temporary test key. Switch between hex and Base64 to compare two representations of the same output.',
  lorem: 'Select paragraphs and request two. Use the result to check line lengths and spacing in an unfinished layout.',
  roman: 'Enter 49 to get XLIX. In reverse, XL represents 40 and IX represents 9.',
  'yaml-json': 'Convert the YAML list [red, blue] to JSON. Check that both entries are quoted strings in the resulting array.',
  'query-string': 'Parse page=2&sort=name to inspect the two parameters. Change the sort value and rebuild the query string.',
  'sql-format': 'Format SELECT name FROM cities WHERE id = 1 to separate the clauses. Check that the condition still uses the same value.',
  'xml-format': 'Format <items><item>One</item></items> to see the nesting. Remove the closing item tag to test validation.',
  morse: 'Encode SOS to get ... --- ... with spaces between letters. Decode the sequence to verify the original message.',
  'text-binary': 'Encode the letter A as a UTF-8 byte. It is 01000001 in binary, 41 in hexadecimal and 65 in decimal.',
  'hex-escape': 'Escape a two-line message and look for the newline sequence between the lines. Unescape the result to restore the line break.',
  'remove-whitespace': 'Paste text with extra spaces between words. Collapse spaces to keep a single separator or trim lines to remove spaces at their edges.',
  'extract-emails-urls': 'Paste hello@example.org twice and select email extraction. Check that the result contains only one copy.',
  'epoch-duration': 'Enter 01:30:00 for one hour and thirty minutes. The equivalent duration is 90 minutes or 5,400 seconds.',
  'qr-code': 'Paste a full URL such as https://example.org/ and generate the code. Scan the PNG with a phone before printing. Keep the white border intact.',
  'countdown-timer': 'For a study session, enter 25 minutes and press Start. Keep this tab open. Sleeping devices and background tabs may delay the alert.',
  stopwatch: 'Press Start at the beginning of a run and Lap at each checkpoint. Each split shows total elapsed time. Reset clears all laps.',
  'random-number': 'To simulate a six-sided die, enter 1 and 6. Either endpoint can be drawn. Each draw is independent.',
  'name-picker': 'Enter Alex, Jamie and Sam on separate lines. Check Remove winner to draw without replacement. Repeated names count as separate entries.',
  notepad: 'Use this space for a draft or checklist. Download the text before leaving the page. Notes are held in memory and are never autosaved.',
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
