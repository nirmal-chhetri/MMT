# PDF tools

Open [index.html](../index.html) from a complete checkout, choose **PDF** under **Categories**, then open a tool. On a hosted build, go to `/categories/pdf/`. The hosted page needs to load its assets once when opened. Wait for **Ready offline** before disconnecting. Use the local checkout to switch tools or restart a worker without a connection.

## Try a round trip

1. Open **Create blank PDF**, choose **Graph**, set the count to 3 and save the result.
2. Open **Number PDF pages**, choose that file and download the numbered copy.
3. Open **Reorder PDF pages**. Enter `3,1,3,2` to move the last page to the front and include it twice.
4. Open **PDF contact sheet** to check the four numbers in order.

## Scan to PDF

Choose saved photos, drop them onto the tool or use **Take photo** on a
touch device. Camera availability depends on the browser. Use JPEG, PNG or
WebP images up to 16 megapixels each, with at most 50 photos and 25 MiB total.

Drag each handle to the corresponding corner of the document. You can also
choose a corner and tap its position, enter X and Y percentages from the top
left, or focus a handle and use the arrow keys. Shift takes larger steps.
The four edges must form a convex shape. **Reset corners** restores the full
photo. **Rotate result** turns the corrected page clockwise in 90° steps.

Choose **View corrected** to inspect a sample and **Edit corners** to adjust
it. Use the arrows to switch photos. **Earlier**, **Later** and **Remove**
change the page sequence. Each photo keeps its own corner positions and
rotation. **Build PDF** applies the correction to the original photos and
fits one JPEG per page on the selected paper. The result is image-only.
Perspective correction assumes a flat document and estimates its proportions
from the photographed edges.

## PDF contact sheet

Choose up to 36 pages from a PDF. Larger documents start with the first
36 pages. Enter a range such as `37-42,1` to select later pages or repeat a
number to include another copy. Drag thumbnails or use their arrows to
reorder them. Rotate and delete individual copies, or use **Undo**.

Choose two to six columns, a background and labels showing original page
numbers, sheet positions or no numbers. **Make contact sheet** previews the
actual PNG. Change the settings to regenerate it or select **Edit pages**
to revise the sequence. Use **100%** to inspect detail and **Fit** to see
the full sheet. Each slot in the download measures 320 × 420 pixels.

## Reorder PDF pages

Drag a thumbnail onto the position it should occupy or use its left and right
arrows. On touch screens swipe the button rows to scroll. The number on each
sheet is its original page number. Use ↻ to rotate a page 90° clockwise or ×
to delete it. At least one page must remain. Undo reverses the last change,
and Reset restores the original order and rotation.

The sequence field also accepts ranges and repeated numbers. Each copy can
rotate independently. Choose **Save PDF** and download the organized copy.
The thumbnails are previews. The saved file uses the source PDF pages.

## Preview a PDF or straighten a scan

**PDF viewer** shows the first page automatically. Use the arrows or enter a page
number to browse, zoom to inspect details and drag or scroll to pan. Fit restores
the whole page. The download saves the displayed page as a PNG at the chosen
resolution. Zoom changes only the view.

In **Straighten PDF scans**, choose **Draw a line** and drag along tilted text
or tap its two ends. The page turns so the line becomes horizontal. Use the grid,
the slider or the angle field to refine the result in 0.1° steps up to 15° in
either direction. Positive angles turn clockwise. Toggle **Original** to compare.

One angle applies to all pages by default. Enable **Adjust pages separately**
to start each page at the current angle and fine-tune it independently. Turning
this option off switches back to the shared angle. Check the corners of each page.
Rotation keeps the page size and can clip edges. The preview shows alignment
at a reduced resolution. The final PDF uses the original file and your chosen
resolution and JPEG quality. It contains only images, so text selection, forms
and links are lost. Leave **Pages to export** blank for all pages, or enter a
sequence such as `2,1,2` to save only those pages in that order.

## Crop PDF

Drag a corner or an edge to trim the visible page. Drag inside the frame to move
it, or focus the frame and press the arrow keys for 1 pt steps.
Zoom in to refine an edge, then use **Fit** to move the frame again.
You can also enter margins in points (72 pt = 1 inch). **Preview crop** shows
the result without the handles. Choose **Edit crop** to return to the frame.

The initial trim is 18 pt from every edge on all pages. Choose **This page**
to pin the current page number or enter a range like `1, 3–5`. Browse to check
each page. The same margins apply to the selected pages, even on different paper
sizes. **Reset margins** restores the full visible page. **Crop pages** keeps the
document in its original order and updates the selected page boxes. Text stays
selectable. Hidden content is recoverable, so use redaction for sensitive content.

## Preview a print layout

Open **PDF pages per sheet**, **PDF booklet** or **Resize PDF**. Choose the
paper size and a margin for each source page. A margin of 18 points leaves
a quarter inch on all four sides of each slot. Check that your printer can
print within those boundaries. **Hide guides** removes the slot lines,
margin outlines and page labels from the preview. They never print.

The arrows navigate output pages. In a booklet, **Show back** and **Show
front** switch sides of the same sheet. For eight pages, the first sheet
shows 8 and 1 on the front, then 2 and 7 on the back. Booklets include
blank slots to reach a multiple of four. Print double-sided in landscape
at actual size, flip on the short edge and fold down the center.

The preview renders one side using the same PDF layout as the download.
The output preserves page content, including selectable text and rotation.
It omits annotations and interactive fields. Flatten forms first if their
values need to appear in print.

## Watermarks, page numbers, headers and footers

Open **Watermark PDF**, **Number PDF pages** or **PDF header and footer**.
Choose a PDF and adjust the text, size and placement on the preview. Drag
each item or focus it and use the arrow keys. Shift moves ten points at a
time. **Hide guides** shows the page without the dashed outlines.

Leave **Pages** blank for the whole document. For example, enter `3-2,5`
and start at 1 to print 1 on page 3, 2 on page 2 and 3 on page 5. Repeated
pages are marked once. The original page order stays intact.

Dragging sets the relative center on all selected pages. Presets use the
visible page edges. **Reset position** restores the presets. Check pages
with different orientations or dimensions before downloading. Text shrinks
to fit each page. The PDF uses selectable Helvetica text with Western
European characters. The browser preview uses a similar local font, so
letter spacing can differ slightly.

## Make PDF fillable

Open a PDF and choose **Add text**, **Add multiline**, **Add checkbox** or
**Add dropdown**. Give each field a unique name. Drag it into place and
resize it from any corner. For precise placement, enter dimensions in points
from the top left of the visible page. Select **Required** if appropriate.
Enter dropdown choices on separate lines.

Use the page arrows to add more fields. Select a field on the page or in
the list to change or delete it. The editor manages fields added in this
session. Existing fields stay in the PDF. Use **Test form** to try the new
fields across pages. **Edit fields** clears the test answers.

Choose **Create form** and download the PDF. New fields are blank. Their
names identify them in the editor and in form data. For visible labels,
start with a labeled document or add text with **Annotate PDF** first.
Reopen the copy in **Fill PDF form** to enter real answers.

## Fill PDF form

Open a standard PDF form and tap a blue field, or edit it in the larger
field list alongside or below the page. **Previous field** and **Next field**
cycle through editable controls on the current page. An asterisk marks a
required field. Gray fields are read-only. Fields sharing a name update
together across pages. **Reset changes** restores the original values.

Text, multiline fields, checkboxes, radio buttons, dropdowns and choice
lists are supported. For bulk edits, expand **Edit changes as JSON** and
enter an object such as `{"Name":"Sam","Confirmed":true}`. The object
represents changes across the entire document. Choose **Fill fields** and
download the editable copy. Reopen it to check values and text fit.

The preview uses browser controls, so fonts and line breaks can differ in
the saved PDF. Scripts and automatic calculations do not run. XFA forms
are unsupported. For scans and pages without fields, use **Annotate PDF**
to place text.

## Annotate PDF

Choose **Text**, tap the page and type a note. Drag its box to reposition
it. Choose **New text box** to start another note. **Highlight** covers a
rectangle with translucent yellow. **Pen** draws a red freehand stroke.
Adjust text size or pen width with the slider. Select a mark from the page
list to edit or delete it. **Undo** returns to the page where the edit occurred.

Choose **Preview** to hide selection outlines, zoom and pan. **Save annotations**
writes PDF text, highlight and ink annotations while retaining the source
pages. Text boxes include the note text and a rendered appearance. Open the
copy in a viewer that displays annotations. The editor lists only marks added
in this session. Highlighted content remains readable.

## Sign PDF

Open the target page. Type your name or choose **Draw** and write in the pad.
The first mark appears on that page. Drag it into position, use the arrow keys
to fine-tune it and resize it with a corner or the width slider. **Preview**
hides the handles so you can zoom and pan to check the result.

Use **Place on this page** to sign additional pages. Each page has its own
position and size. Changing the name or drawing updates every marked page.
Choose **Add signature** and download the copy. The mark is a transparent
image. It provides no identity verification or digital certificate. Keep the
original because editing can invalidate existing digital signatures.

## Redact PDF regions

In **Draw & edit**, drag over the content to cover it. Leave a small margin
around text. Drag a box to move it or drag a blue corner to resize it. Use
the box list to select overlapping boxes, then **Delete box** to remove one.
**Undo** returns to the page where you made the edit. To enter exact values,
use one line per box. For example, `1, 0, 0, 100, 20` covers the top fifth
of page 1. Coordinates are percentages of the visible page from the top left.

Choose **Preview** to hide the handles and pan while zoomed in. Check every
page, then choose **Create redacted copy**. All pages are rendered as images
and the boxes are painted black before encoding. The copy loses selectable
text, links and forms. Reopen it and inspect the edges before sharing.

## What's included

| Task | Available tools |
| --- | --- |
| Organize | Merge, split into equal groups, extract, delete, reorder, reverse, mix alternating scans, keep odd or even pages, duplicate, insert blanks |
| Layout | Rotate, crop, reset crop, resize, split spreads, pages per sheet, booklet, overlay |
| Mark up | Page numbers, Bates numbering, watermark, add text |
| Create | Images to PDF, blank or patterned paper, text to PDF |
| Render | Single-page viewer, contact sheet, PDF to images, compress, grayscale |
| Read | PDF to text, search text, list links, export bookmarks, export comments, compare text, export text positions |
| Properties and forms | Information, edit or remove metadata, flatten forms, export form data, fill forms, create forms, add fields, bookmarks and viewer settings |
| Edit and rebuild | Add headers, footers, annotations and visible signatures, combine edits, repair readable files, cover regions on rasterized pages |
| Prepare for print | Tile a poster, straighten a scan, adjust or invert colors, rasterize pages |
| Create documents | Camera scans, cards, applications and simple invoices |
| Import text | DOCX, XLSX, PPTX, OpenDocument, HTML, Markdown, EPUB, RTF and EML |
| Export text | Extractive summary with page references, Word, Excel, ODT, ODS, RTF, EPUB, HTML and Markdown |
| Export graphics | Extract supported embedded images, export TIFF or raster-backed SVG, make picture slides for PowerPoint or ODP |

Pages are numbered from 1. A blank optional range means all pages. Ranges can run backward. For example, `4-2,6` selects 4, 3, 2, then 6. Operations that modify pages in place apply once per selected page. Reorder and extract allow duplicate pages. Move files with the up and down arrows before merging. Multiple exported images and split PDFs download in a ZIP.

## Limits and privacy

- Files stay in memory on your device. The tools don't send data, visit embedded links or save files to browser storage. Clear the panel to release download links. Close the tool to stop the worker.
- Use unencrypted files. The input limit is 25 MiB and up to 50 files. Editing supports 250 source pages total. Reading supports up to 250 pages per document. Rendered pages are limited to 12 megapixels each. Export caps are 64 MiB per file and 60 MiB of entries per ZIP. Jobs time out after 60 seconds. Use fewer pages or lower resolution on smaller devices.
- Keep the source file. Rebuilding a document can affect forms, bookmarks, annotations, accessibility tags and signatures. Cropping and splitting spreads only change what is visible. Editing properties can leave other metadata intact. **These tools do not securely redact or sanitize documents.**
- The redaction tool paints over specified rectangles on rendered pages and creates a new image-only PDF. Check the region and page number, including rotated pages. Review the entire result before sharing. A typed signature is a visible mark. It provides no proof of identity.
- Text import drops formatting. Spreadsheets use cached values, email import uses selected headers and one readable body, and summaries rank existing sentences by recurring words. RTF and EML inputs are limited to 4 MB. Check page order and special characters in all exported files.
- Compression and grayscale create image-only PDFs. Check quality and size before using a copy. Compression can increase the size of a text document. Image-based scans require OCR for text extraction. Search and comparison only inspect selectable text.
- Spread splitting requires unrotated input pages. Stamps and margins use the underlying page coordinates. Built-in text fonts cover Western European characters. Standard PDF forms are supported, with no XFA or certificate signing workflow. Rendering uses local system fonts where needed. Check unusual fonts and image formats in the preview.

## Maintaining the workers

Each route has metadata in `tools/pdf/`. The organizer and contact sheet use `pdf/order.js` and `pdf/order.css`. The viewer, annotation, crop, form creation and filling, redaction, signing, page marks, print layouts and straightening tools share `pdf/preview.js` and `pdf/preview.css`. The three page mark tools register their controls in `tools/suites/marks.js`. Print layouts use `tools/suites/sheets.js` with the shared preview and export writer in `scripts/pdf/sheets.mjs`. Scan to PDF uses the preview stylesheet with its own photo controls and the perspective correction in `scripts/pdf/scan.mjs`. The other tools use `pdf/panel.js` and `pdf/panel.css`. All panels start workers through `pdf/engine.js`. Edit worker sources in `scripts/pdf/`. The generated artifacts and [license notices](../pdf/LICENSES.txt) ship in `pdf/` for direct disk use.

| Worker | Purpose | Approximate size on disk / gzip |
| --- | --- | --- |
| `edit.worker.js` | pdf-lib writes and rearranges PDF objects. fflate packages split output. | 455 KiB / 190 KiB |
| `render.worker.js` | PDF.js reads content and renders on OffscreenCanvas. pdf-lib fills forms, organizes pages, adds annotations and signatures, sets crop boxes and packages raster pages. fflate packages images. | 2.03 MiB / 695 KiB |

The directory loads neither worker. A tool starts one worker before accepting files. HTTP uses a same-origin worker. On disk, the browser loads a local function and creates a Blob worker from that packaged code. User inputs only travel as data. HTTP headers restrict workers to the same origin. Document connections remain disabled in both modes.

Use a current Node.js release with npm. Only maintainers rebuilding the bundles or running the PDF browser checks need the pinned development packages. From the repository root run

```sh
npm ci --prefix scripts/pdf --ignore-scripts --no-audit --no-fund
node scripts/bundle-pdf.mjs
node scripts/build.mjs
node scripts/validate-catalog.mjs --require-dist --strict-ranks
node --test
node scripts/verify-pdf.mjs
node scripts/verify-pdf-preview.mjs
node scripts/verify-browser.mjs
```

The PDF browser check uses installed Edge by default. Set `PDF_BROWSER=chrome` to use Chrome. It tests synthetic fixtures at 360 pixels wide on localhost and from disk, disconnects before submitting, checks for requests and reopens downloads. To run a subset, pass the package directory followed by short tool names, for example `node scripts/verify-pdf.mjs scripts/pdf merge split view`.

### Editor release checks

Run `node scripts/verify-photo-editor.mjs` and `node scripts/verify-pdf-preview.mjs` after building. Both accept `PDF_BROWSER` set to `msedge`, `chrome`, `firefox` or `webkit`. Install additional test engines with `node scripts/pdf/node_modules/playwright-core/cli.js install firefox webkit`. Only the Chromium runs emulate touch drags.

If the engine lacks worker OffscreenCanvas, set `PDF_EXPECT_NO_CANVAS=1` to check the warning and disabled file pickers in the PDF suite. If a browser reports no download for WebP, set `PHOTO_CHECK_BLOBS=1` to verify WebP and BMP encoding separately. Neither diagnostic counts as an end-to-end export pass. Unset both flags for release testing.

Before merging, record the candidate commit, device, OS and browser version for each run on a physical Android phone with Chrome, an iPhone with Safari and a Mac with Safari. Use synthetic files. Load each tool, disconnect, then check the following.

1. Crop a 4032 × 3024 image to 1:1 and reopen the 3024 × 3024 download. Repeat with WebP, then replace the input with an invalid image. Check that the previous download is gone.
2. Open a three-page PDF, zoom, pan, change pages and clear during rendering. Confirm that the old page stays cleared. In Organize, move page 3 first and reopen the result in order 3, 1, 2.
3. Adjust all four scan corners, rotate and export. Repeat in portrait and landscape. Check for clipping, lost focus, tab reloads and requests during edits.
4. With a keyboard, focus the preview, pan with arrows and switch pages with Page Up and Page Down. Check the thumbnail skip button, Clear, visible focus at 200% zoom and status announcements with a screen reader.

When adding an operation, update the registration, worker, usage limits and browser assertions together. Rebuild and review the generated files, catalog and shards. Check vendor advisories and the lockfile on every dependency update.
