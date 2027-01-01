// Each walkthrough pairs a task with an observable result and a recovery step.
// Bracketed labels link to a tool by catalog ID. See renderDirectoryGuides.
export const directoryGuides = {
  text: [
    ['Clean a list without losing names',
      'Start with three lines containing Ada, Lin and ada. Use [Count duplicates](count-duplicates) to inspect repeated entries before editing the list. Decide whether capitalization identifies different records. Usernames and product codes can follow different rules from a guest list.',
      'In [Sort unique lines](sort-lines-unique), choose the case-insensitive A–Z mode. The two spellings of Ada now share one entry. Check which spelling survived and compare the line count with your original. If order matters, keep the original and remove only the repeats you identified.'],
    ['Cut a draft to a word limit',
      'Paste just the body into the [word counter](words). For a 280-word draft with a 250-word limit, aim to cut at least 30 words. Count the title and captions separately if your submission includes them.',
      'Run [Word frequency](word-frequency) on the longest paragraph. Look for repeated introductions to the same idea. Rewrite one sentence, then [compare the drafts](diff) to catch lost names or numbers. The submission form may count hyphenated words differently, so check there before sending.']
  ],
  developer: [
    ['Locate a broken JSON field',
      'Try {"items":[1,2,]} in the [JSON formatter](json). The comma before the closing bracket promises a third value. Remove it and format again. The two numbers should appear inside the items array.',
      'If the document still fails, reduce it to the smallest object that reproduces the problem. Check paired quotes and brackets around that field. A successful parse only confirms syntax. Compare the field types with the receiving application before using the result.'],
    ['Review an API response change',
      'In [JSON diff](json-diff), enter {"count":2}, a line containing only ---, then {"count":"2"}. The second count is text even though it looks like the same number. A totals report may handle these values differently.',
      'Change the second value back to 2 and repeat the comparison. The difference should disappear. For a long response, [format both versions](json) and inspect the parent object before changing a field. Use synthetic records so credentials and customer data stay out of bug reports.']
  ],
  images: [
    ['Prepare a batch of photos for a listing',
      'If a listing requires 800 px wide photos, [resize multiple images to the same width](resize). A 1600 × 900 photo becomes 800 × 450. Choose JPEG if the listing requires JPG. If the dimensions are already right, [convert WebP to JPG](image-convert) without resizing.',
      'Compare each download size with the listing limit. If one file is still too large, [compress the image](compress) and check lettering at 100% zoom. If edges blur, start again from the original with a higher quality setting.'],
    ['Check text against a sampled background',
      'Use [Color from image](color-from-image) to sample a flat part of the background and the inside of a thick letter. Copy both HEX values. A sample taken along a smoothed edge mixes the two colors and can understate the contrast.',
      'Enter the pair in [Contrast checker](contrast). Try #000000 against #FFFFFF as a reference. It gives 21 to 1. For a gradient, repeat at the lightest and darkest points behind the lettering and work from the weaker result.']
  ],
  converters: [
    ['Scale a recipe from kilograms to grams',
      'A recipe for five loaves uses 1.25 kg of flour. Enter 1.25 in [Kilograms to grams](kg-to-grams) to get 1,250 g. Divide by five for 250 g per loaf, then multiply by three for a smaller batch of 750 g.',
      'Check the batch with [Grams to kilograms](grams-to-kg). It should read 0.75 kg. Keep the unit beside each number on your recipe card. A volume measure such as a cup also depends on the ingredient and how tightly it is packed.'],
    ['Convert a temperature and a temperature change',
      'Use [Celsius to Fahrenheit](celsius-to-fahrenheit) for two readings, 20 °C and 25 °C. They correspond to 68 °F and 77 °F. Subtract the readings to get a rise of 9 °F.',
      'Why does entering 5 give 41 instead? An absolute reading includes the 32-degree offset between scales. For a difference that offset cancels. Use [Fahrenheit to Celsius](fahrenheit-to-celsius) on the two endpoints to check the original 5 °C rise.']
  ],
  calculators: [
    ['Check a discount before comparing prices',
      'In [Percentage calculator](percent), find 15% of 80. The saving is 12, leaving 68. Compare that with a second offer of 70 including delivery. A delivery fee of 4 makes the first total 72.',
      'For different package sizes, use [Unit price comparison](unit-price-compare) with matching units. Divide each final cost by its quantity. Keep the unrounded prices until the last step so a small difference survives.'],
    ['Explain a change in a monthly report',
      'Enter 80, 100 in [Percentage change](percentage-change). The increase is 20 divided by the starting 80, or 25%. Reverse the values and the fall is 20% because the starting value is now 100.',
      'If the figures are rates, label the comparison carefully. A move from 80% to 100% is also a gain of 20 [percentage points](percentage-point). When the starting value is zero, report the absolute change instead of a relative percentage.']
  ],
  security: [
    ['Test a password form with dummy data',
      'Read the length and character rules on the form. Use the [password generator](password) to create a disposable test string that meets them. Try it only in a test form that you control. If the form rejects it, check for an unsupported symbol or a length limit.',
      'Compare two invented strings in the [strength estimator](password-strength). The score describes the supplied pattern. It cannot tell you whether a password was reused or exposed. Keep real sign-in details out of examples and screenshots.'],
    ['Find a hidden newline in a text file',
      'Select SHA-256 in the [hash tool](hash) and enter abc without spaces. The digest starts with ba7816bf. Add a line break and compare the result. The extra byte changes the digest even when an editor displays the same visible letters.',
      'If two copies disagree, [compare the text](diff) and inspect trailing spaces and line endings. Check whether one editor saved a final newline. To verify a downloaded file, compare the original bytes with a reference from a trusted publisher.']
  ],
  time: [
    ['Total a shift that crosses midnight',
      'Try Night: 22:00 - 06:00, 45m in the [work hours calculator](work-hours-calc). Two hours before midnight plus six after it make eight hours. Subtracting the break leaves 7 hours and 15 minutes.',
      'For a decimal timesheet, divide 15 by 60. The entry is 7.25 hours. A value of 7.15 represents only 7 hours and 9 minutes. Check clock changes separately when the shift crosses a daylight saving transition.'],
    ['Identify the units in an event log',
      'Try 1704067200 as seconds in the [timestamp converter](timestamp). In UTC the event falls at midnight on 1 January 2024. Now try 1704067200000 as milliseconds. The instant stays the same.',
      'If a recent event appears near 1970, check whether seconds were read as milliseconds. Compare a second known event in [Unix to UTC](unix-to-utc) and label the unit in your exported column before sorting the log.']
  ],
  data: [
    ['Turn a spreadsheet into JSON records',
      'Enter city,country on the first line of [CSV to JSON](csv-json) and Pokhara,Nepal on the next. The output should contain one record with city and country fields. A heading belongs in the first row only.',
      'Try a city name containing a comma inside double quotes. It should remain one field. Use [JSON to CSV](json-to-csv) to check the return trip. Compare the column count and any codes with leading zeros before importing the result.'],
    ['Prepare a QR code for a printed notice',
      'Use [QR code generator](qr-code) with https://example.org/ for a rehearsal. Save the PNG and place it at the intended print size. Preserve a clear white margin on every side and keep the image square.',
      'Scan a paper proof with a phone and compare the displayed destination with the intended address. If scanning is unreliable, try a larger code and a shorter destination. Replace the test address and scan the final proof again before printing a batch.']
  ],
  pdf: [
    ['Assemble a cover sheet and report',
      'In [Merge PDF](pdf-merge), select a one-page cover and a three-page report. Move the cover to the first position before saving. Open the combined copy in the [PDF viewer](pdf-view) and check that page two starts the report and page four ends it.',
      'If a page is sideways, [rotate it](pdf-rotate) in a copy and check the page order again. Keep signed originals separately. A page can look unchanged after a rewrite even when its original digital signature no longer validates.'],
    ['Reduce a scanned packet without losing small print',
      'Open a scan in [PDF compressor](pdf-compress). Try a moderate resolution first and save under a new name. Compare file sizes, then inspect the smallest figures, faint handwriting and page edges at the same zoom in both copies.',
      'If details disappear, increase resolution and repeat from the original. The compressed pages are images. For a document with selectable text or links, keep the original and consider [extracting only the needed pages](pdf-extract) to reduce the packet.']
  ]
};
