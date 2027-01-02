# MMT tool coverage

MMT has 1,182 routes across nine categories. This expansion adds 37 PDF tools and 97 other tools. Some routes combine tasks under a mode selector. Route counts measure available pages, not feature parity.

## Where to find a task

Open the directory, press **/** and search for a task or mode. For direct links, append the tool ID to `index.html#/` in a checkout or use `/tools/<id>/` on the hosted site.

### RapidTables

Compared with the [tools directory](https://www.rapidtables.com/tools/), [calculators](https://www.rapidtables.com/calc/), [converters](https://www.rapidtables.com/convert/), [text utilities](https://www.rapidtables.com/text/) and [web utilities](https://www.rapidtables.com/web/index.html).

| Task | MMT entry points and limits |
| --- | --- |
| Clock, date, time zones and alarms | `world-clock` includes analog and digital modes. Use `calendar`, `alarm-clock`, `countdown-timer` or `stopwatch` for a specific task. Background tabs can delay alerts. |
| Audio and voice | `mic-test` reports digital level and approximate pitch. `voice-recorder` uses microphone audio with optional effects. It has no access to a phone call stream. `sound-amplifier` is for headphones. |
| Speech and sound | `speech-text` requires on-device recognition. `text-speech` lists local voices only. Try `tone-generator`, `noise-generator`, `virtual-guitar` and `virtual-piano`. |
| Capture and edit | `camera` combines webcam preview, mirror, magnifier and snapshots. `screen-recorder` saves silent video or a screenshot. Use `photo-editor`, `photo-collage`, `paint`, `color-from-image` or `raster-converter` on local images. GIF import takes a still. HEIC decoding depends on the browser. |
| Notes, lists and archives | `notepad`, `task-list` and `grocery-list` use memory only. Download before leaving. `archive` creates ZIP files and reads supported ZIP, TAR and GZIP files. It offers individual downloads without folder paths. |
| Data and design | `chart-maker` covers bar, line, pie, scatter and table views. `color-wheel`, `html-editor`, `html-link`, `html-table`, `svg-editor` and `redirect-rule` work without fetching remote content. Markup previews intentionally support a subset of elements. |
| Counters and devices | Search for `click-counter`, `click-speed`, `scoreboard`, `ruler`, `flashlight`, `compass`, `bubble-level`, `step-counter`, `speedometer`, `battery` or `screen-info`. Physical readings are estimates. |
| Math and study | `scientific-calculator`, `formula-calculator`, `graphing-calculator`, `matrix-math`, `fourier-transform`, `convolution`, `linear-equation`, `final-grade`, `test-score` and `letter-gpa` cover common work. Check assumptions such as angle units and grade scales. |
| Units and electricity | Start with `units` or `metric-converter`. More specific inputs are available in `mixed-units`, `energy-time`, `electric-potential`, `electrical-converter`, `lighting-converter`, `electricity-bill` and `ppm-converter`. |

Open gaps include specialty gauge tables, regional holidays, some individual calculator and conversion modes, comprehensive name lists and live HTTP checks. The last task requires network access. Notes and measurements have no persistent history.

### iLovePDF and PDF24

Compared with the [iLovePDF tool menu](https://www.ilovepdf.com/) and [PDF24 directory](https://tools.pdf24.org/en/all-tools). See [PDF operations, limits and maintenance](pdf.md).

| Workflow | What to expect |
| --- | --- |
| Organize, edit and print | Merge, reorder, split, extract, rotate, resize, crop, overlay, annotate, stamp, add fields, fill forms, create booklets and tile posters. Download the result and use the viewer's print dialog. |
| Convert to PDF | Use `pdf-office`, `pdf-markup`, `pdf-from-rtf` or `pdf-from-eml` for basic text reflow. Save a webpage locally first. `pdf-images` and `pdf-scan` take supported photos. For basic SVG or HEIC, convert to PNG first. |
| Export documents | Word, Excel, OpenDocument text and sheets, RTF, EPUB, Markdown and HTML use selectable text. PowerPoint and ODP use slides containing rendered images. Layout, fonts, formulas and reading order can change. |
| Render and recover | Export page images, embedded RGB graphics, TIFF and raster-backed SVG. Adjust color, deskew manually, flatten, compress or rebuild readable PDFs. Broken files can still fail. |
| Review and sign | Compare selectable text, find words and summarize key sentences with page references. Signatures are visible marks. Check manually specified redaction areas in the rebuilt output. |
| Paperwork | Create a small itemized invoice, fillable form, card or application. An invoice PDF alone does not establish compliance with any e-invoicing standard. |

Remaining gaps include OCR, translation, generative summaries, certificate signing and verification, encrypted PDF workflows, validated PDF/A, CMYK conversion, linearization, standards-based electronic invoices, faithful Office layout and legacy formats such as DOC, XLS, PPT, PUB, XPS, OFD, UDF and PostScript. These tasks have no placeholder routes.

## Privacy and maintenance

- The hosted permissions policy permits camera, microphone, screen capture and location on the site's own origin. Tools request them on a user action. The browser controls access. MMT reads speed and timestamps and never stores coordinates. The browser or operating system may use network location services.
- Each new shared panel uses a normal `tools/<category>/<id>/meta.json` with `template` set to `custom` and a module in `tools/suites/`. Register the ID with `MMT.utilities`. The build emits a `u:<module>` flag for the local loader and includes the same module directly in the hosted page. Keep unrelated features out of the initial load.
- For a new mode, update tags, limits, examples and the relevant tests. Check the [engineering guide](engineering.md). Rebuild the catalog and run `node --test`, `node scripts/validate-catalog.mjs --require-dist --strict-ranks`, the [SEO checks](seo.md) and `node scripts/verify-browser.mjs`.
- With the [PDF development packages](pdf.md#maintaining-the-workers) installed, run `node scripts/verify-pdf.mjs` for downloads and `node scripts/verify-suites.mjs` for interactions. The latter uses generated camera and audio sources plus a simulated speed sensor, without requesting real device data.
- In the speedometer test, 10 m/s gives 36.0 km/h and 22.4 mph. After two seconds it estimates 0.02 km. Stop clears the display and releases the watch. A denied request must also release the watch.
