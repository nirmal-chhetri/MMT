import { toolNotes, cautionFor } from './tool-notes.mjs';

// Plain-data SEO titles and task-focused tool guides.
// Callers must escape every string with escapeHtml() before rendering HTML.

// Task-focused titles for flagship tools across all 9 categories (every value <= 54 chars).
export const taskTitles = {
  // PDF (15)
  'pdf-merge': 'Merge PDF Free Online — No Upload or Watermark',
  'pdf-compress': 'Compress PDF to Target KB — Free & Offline',
  'pdf-split': 'Split PDF Pages Free — Extract Online Locally',
  'pdf-word': 'PDF to Word Converter Free — Export to DOCX',
  'pdf-images': 'JPG, PNG & WebP to PDF Converter — No Upload',
  'pdf-extract': 'Extract Pages from a PDF by Page Number or Range',
  'pdf-export': 'PDF to JPG, PNG & WebP Converter — Offline',
  'pdf-summary': 'PDF Summarizer with Page References',
  'pdf-text': 'Extract Text from PDF Pages to TXT',
  'pdf-rotate': 'Rotate PDF Pages 90, 180 or 270 Degrees Locally',
  'pdf-redact': 'Redact PDF Pages by Area | Local Pixel Redaction',
  'pdf-sign': 'Sign PDF Free Online — Add Signature Locally',
  'pdf-excel': 'PDF to Excel Converter | Export Tables to XLSX',
  'pdf-organize': 'Reorder and Duplicate PDF Pages in Your Browser',
  'pdf-delete': 'Delete Pages from a PDF by Page Number or Range',
  // Images (9)
  compress: 'Compress Images to Target KB — Batch & Offline',
  'image-convert': 'WebP, PNG & JPG Batch Converter — No Upload',
  camera: 'Webcam Test, Online Mirror and Camera Snapshot',
  resize: 'Batch Image Resizer — Same Width, No Upload',
  'svg-sanitize': 'SVG Sanitizer | Strip Scripts and Unsafe Attributes',
  'photo-editor': 'Online Photo Editor | Crop, Rotate and Filter',
  'image-base64': 'Image to Base64 Encoder and Data URI Decoder',
  'color-from-image': 'Color Picker from Image | Sample HEX and RGB',
  'signature-maker': 'Free Signature Maker — Transparent PNG & SVG',
  'passport-photo': 'Passport & Exam Photo Maker — 20 KB & 4×6 Sheet',
  'image-blur': 'Blur, Pixelate & Censor Image — 100% Private',
  'svg-to-png': 'SVG to PNG, WebP & JPG Converter — Sanitized',
  'favicon-maker': 'Free Favicon & .ico Generator — Full ZIP Pack',
  'exif-strip': 'Remove EXIF & GPS Metadata from Photos Locally',
  'image-watermark': 'Add Watermark to Image Free — Tiled & Local',
  'circle-crop': 'Circle Crop Image — Round Transparent PNG',
  'image-split': 'Image Grid Splitter — 3×3 & Panorama ZIP',
  'meme-maker': 'Free Meme Generator — No Watermark & Offline',
  'image-stitch': 'Combine & Stitch Images Side by Side — Local',
  'screenshot-mockup': 'Screenshot Mockup & Gradient Frame Maker',
  'palette-extract': 'Extract Color Palette from Image — HEX & CSS',
  'image-ascii': 'Image to ASCII Art Converter — Local & Free',
  // Developer (12)
  json: 'JSON Formatter & Validator — Instant & Local',
  base64: 'Base64 Encoder and Decoder for Text',
  url: 'URL Encoder and Decoder | Percent-Encoding Tool',
  uuid: 'UUID Generator | Random v4 and Time-Sorted v7',
  regex: 'Regex Tester with Flags, Matches and Captures',
  chmod: 'Chmod Calculator | Octal and Symbolic Permissions',
  cidr: 'IPv4 CIDR & Subnet Mask Calculator',
  'sql-format': 'SQL Formatter and Query Indentation Tool',
  'css-minify': 'CSS Formatter and Minifier for Stylesheets',
  'html-format': 'HTML Formatter and Minifier for Markup',
  'js-minify': 'JavaScript Formatter and Minifier',
  'http-status': 'HTTP Status Code Reference and Lookup',
  // Security & Crypto (9)
  password: 'Strong Password Generator — Local & Private',
  hash: 'SHA-256 & SHA-512 Hash Generator for Text and Files',
  jwt: 'JWT Decoder | Inspect Header and Payload Claims',
  hmac: 'HMAC Generator for SHA-256 and SHA-512 Signatures',
  passphrase: 'Diceware Passphrase Generator | Local Entropy Tool',
  totp: 'TOTP 2FA Code Generator | RFC 6238 Authenticator',
  'pem-inspect': 'PEM & X.509 Certificate Inspector',
  'password-strength': 'Password Strength & Entropy Estimator',
  'checksum-crc32': 'CRC32 & Adler-32 Checksum Calculator',
  'aes-encrypt': 'AES-256-GCM Text Encryptor — Offline Web Crypto',
  // Text (10)
  words: 'Word & Character Counter — Reading Time',
  notepad: 'Free Online Notepad | Write and Save Text Files',
  'name-picker': 'Random Name Picker | Draw Names from a List',
  case: 'Case Converter | Uppercase, Title, Camel & Snake',
  diff: 'Text Diff Checker | Compare Two Drafts Locally',
  'markdown-preview': 'Markdown Previewer with Live HTML Rendering',
  slug: 'URL Slug Generator from Headings and Titles',
  lines: 'Line Sorter | Deduplicate, Sort and Filter Lines',
  lorem: 'Lorem Ipsum Generator for Paragraphs and Words',
  'find-replace': 'Find and Replace Text with Regex and Case Options',
  'typing-test': 'Typing Speed Test (WPM) — Free & Offline',
  'dice-roller': 'Dice Roller & Coin Flipper — d4 to d100',
  'fancy-text': 'Fancy Text & Unicode Font Generator — Copy Paste',
  // Calculators (12)
  percent: 'Percentage Calculator | Find a Percent of a Number',
  'scientific-calculator': 'Scientific Calculator with Degrees and Radians',
  'graphing-calculator': 'Graphing Calculator | Plot a Function of x',
  'random-number': 'Random Number Generator | Choose a Minimum and Maximum',
  discount: 'Discount Calculator | Sale Price and Savings',
  'aspect-ratio': 'Aspect Ratio Calculator for Video and Images',
  bmi: 'BMI Calculator | Metric and Imperial Body Mass Index',
  'loan-emi': 'Loan & EMI Calculator | Monthly Payment Breakdown',
  'compound-interest': 'Compound Interest Calculator with Contributions',
  mortgage: 'Mortgage Calculator | Monthly Payment & Amortization',
  tip: 'Tip Calculator & Bill Splitter per Person',
  statistics: 'Statistics Calculator | Mean, Median & Std Dev',
  'cgpa-calc': 'CGPA & SGPA to Percentage Calculator',
  'sip-calc': 'SIP, Step-Up SIP & Lumpsum Return Calculator',
  'spin-wheel': 'Spin the Wheel — Free Random Name Picker',
  'fd-rd-calc': 'FD & RD Maturity Calculator — Quarterly Interest',
  'wifi-qr': 'Wi-Fi QR Code & Printable Card — 100% Local',
  'barcode-gen': 'Free Barcode Generator — Code 128, EAN-13, SVG',
  // Time & Date (9)
  'countdown-timer': 'Countdown Timer with Alarm | Hours, Minutes & Seconds',
  stopwatch: 'Online Stopwatch with Lap and Split Times',
  timestamp: 'Unix Timestamp Converter | Seconds, MS and UTC',
  'date-diff': 'Date Difference Calculator | Days Between Dates',
  cron: 'Cron Expression Parser | Next UTC Run Schedule',
  age: 'Age Calculator | Years, Months and Next Birthday',
  'timezone-convert': 'World Timezone Converter | Compare Local Times',
  'business-days': 'Business Days Calculator | Exclude Weekends',
  'world-clock': 'World Clock | Compare Cities with Analog & Digital',
  'pomodoro-timer': 'Pomodoro Focus Timer — 25/5 Study Clock',
  // Data & Web (10)
  'qr-code': 'Free QR Code Generator — Offline PNG Maker',
  speedometer: 'GPS Speedometer in km/h and mph',
  'csv-json': 'CSV to JSON Converter and Delimited Table Tool',
  contrast: 'WCAG Color Contrast Checker for AA & AAA Text',
  'html-entities': 'HTML Entity Encoder and Decoder',
  'yaml-json': 'YAML to JSON Converter and Validator',
  'xml-format': 'XML Formatter, Minifier and Syntax Validator',
  'toml-json': 'TOML to JSON Converter and Config Parser',
  'query-string': 'URL Query String Parser and Parameter Builder',
  'json-diff': 'JSON Structural Diff | Compare Two JSON Objects',
  'keyboard-test': 'Online Keyboard Tester — Rollover & Key Check',
  'metronome': 'Free Online Metronome — BPM & Tap Tempo',
  'screen-test': 'Dead Pixel & Monitor Refresh Rate (Hz) Test',
  'reaction-test': 'Reaction Time & Mouse Double-Click Test',
  'gamepad-test': 'Gamepad & Controller Tester — Stick Drift Check',
  'speaker-test': 'Speaker & Headphone Stereo Test — L/R & Sweep',
  // Converters (12)
  units: 'Unit Converter for Length, Weight and Temperature',
  color: 'Color Converter | HEX, RGB, HSL and Picker',
  'number-base': 'Number Base Converter | Binary, Octal, Dec & Hex',
  roman: 'Roman Numeral Converter | Numbers to Roman & Back',
  morse: 'Morse Code Translator | Text to Dots and Dashes',
  'data-size': 'Data Size Converter | Bytes, KB, MB, GB and GiB',
  'kg-to-lbs': 'Kilograms to Pounds Converter (kg to lb)',
  'lbs-to-kg': 'Pounds to Kilograms Converter (lb to kg)',
  'cm-to-inches': 'Centimeters to Inches Converter (cm to in)',
  'inches-to-cm': 'Inches to Centimeters Converter (in to cm)',
  'km-to-miles': 'Kilometers to Miles Converter (km to mi)',
  'celsius-to-fahrenheit': 'Celsius to Fahrenheit Converter (°C to °F)'
};

// Flagship E-E-A-T guides for high-demand tools across all 9 categories.
// Heavy routes (regex, toml-json, yaml-json, pem-inspect, svg-sanitize, xml-format)
// are intentionally kept <= 1.2 KiB of text to preserve cold-load route headroom.
const FLAGSHIP_GUIDES = {
  'meme-maker': {
    sections: [
      {
        heading: 'Classic Impact memes and top caption bars offline',
        answer: 'Create classic outlined top-and-bottom memes or modern white caption-bar memes directly inside your browser. Upload a photo, paste with Ctrl+V or start with a blank card, then download PNG or JPG with zero watermarks or uploads.',
        links: [{ id: 'image-watermark', label: 'Add watermark to image' }, { id: 'circle-crop', label: 'Circle crop image' }]
      }
    ]
  },
  'image-stitch': {
    sections: [
      {
        heading: 'Combine up to 12 photos side by side or vertically',
        answer: 'Stitch screenshots, before-and-after photos or chat captures horizontally or vertically with optional spacing and background color. Match-size mode scales images proportionally so edges line up cleanly, capped at 8,192 px per axis for safe browser exports.',
        links: [{ id: 'photo-collage', label: 'Photo collage' }, { id: 'image-split', label: 'Image grid splitter' }]
      }
    ]
  },
  'screenshot-mockup': {
    sections: [
      {
        heading: 'Frame screenshots with gradients and window chrome',
        answer: 'Turn plain app captures into polished shareable graphics using curated gradient presets, custom corner radius, drop shadows, traffic-light window bars and Auto, 16:9, 4:3 or 1:1 aspect framing.',
        links: [{ id: 'image-blur', label: 'Blur and censor image' }, { id: 'image-stitch', label: 'Combine and stitch images' }]
      }
    ]
  },
  'palette-extract': {
    sections: [
      {
        heading: 'Deterministic dominant color extraction in your browser',
        answer: 'Downscales any uploaded image locally and groups visible pixels with deterministic k-means clustering to return 3 to 10 dominant colors with HEX, RGB, HSL and coverage percentage. Export ready-to-paste CSS custom properties or a visual palette PNG card.',
        links: [{ id: 'color-from-image', label: 'Color picker from image' }, { id: 'color-palette', label: 'Color palette' }]
      }
    ]
  },
  'image-ascii': {
    sections: [
      {
        heading: 'Convert photos to monochrome ASCII or block art',
        answer: 'Maps Rec. 709 pixel luminance onto Standard, Detailed, Block shading or Minimal character ramps while compensating for tall monospace character cells. Toggle Invert when pasting into dark terminals or README files.',
        links: [{ id: 'ascii-art-box', label: 'ASCII art box' }, { id: 'palette-extract', label: 'Image color palette extractor' }]
      }
    ]
  },
  'aes-encrypt': {
    sections: [
      {
        heading: 'Authenticated AES-256-GCM encryption via Web Crypto',
        answer: 'Derives a 256-bit key from your passphrase with PBKDF2-SHA256 (200,000 iterations) and a fresh 16-byte random salt, then encrypts with AES-256-GCM and a 12-byte IV inside an MMT1: envelope. Requires HTTPS or localhost because browsers disable crypto.subtle on non-secure file URLs.',
        links: [{ id: 'passphrase', label: 'Passphrase generator' }, { id: 'password', label: 'Password generator' }]
      }
    ]
  },
  'gamepad-test': {
    sections: [
      {
        heading: 'Check stick drift, deadzones and 17 controller buttons',
        answer: 'Inspect live analog stick coordinates, deadzone rings, trigger travel (LT/RT), pressed buttons and optional dual-rumble vibration using the local Gamepad API. Readings stay strictly inside your browser tab.',
        links: [{ id: 'keyboard-test', label: 'Keyboard tester' }, { id: 'reaction-test', label: 'Reaction time and mouse test' }]
      }
    ]
  },
  'speaker-test': {
    sections: [
      {
        heading: 'Safe stereo channel checks and logarithmic sweep',
        answer: 'Verify left/right headphone wiring with StereoPannerNode playback, test sub-bass to treble reference tones and sweep 20 Hz–20 kHz logarithmically. Output volume is hard-capped at 50% to help protect speakers and hearing.',
        links: [{ id: 'tone-generator', label: 'Tone generator' }, { id: 'mic-test', label: 'Microphone test' }]
      }
    ]
  },
  'fancy-text': {
    sections: [
      {
        heading: '12 Unicode font styles ready to copy and paste',
        answer: 'Converts ASCII letters and digits into Bold, Italic, Bold Italic, Script, Fraktur, Double-Struck, Monospace, Small Caps, Circled, Squared, Fullwidth and Strikethrough characters including standard math-symbol exceptions (ℂ, ℍ, ℕ, ℝ, ℤ, ℎ).',
        links: [{ id: 'case', label: 'Case converter' }, { id: 'small-caps-text', label: 'Small caps text' }]
      }
    ]
  },
  'fd-rd-calc': {
    sections: [
      {
        heading: 'Fixed Deposit and Recurring Deposit compounding formulas',
        answer: 'FD compounds principal as P × (1 + r/n)^(n×t) with annual, half-yearly, quarterly or monthly frequency and displays effective annual yield. RD sums quarterly-compounded monthly installments over the chosen tenure. Estimates exclude TDS, income tax and bank-specific rounding.',
        links: [{ id: 'sip-calc', label: 'SIP and investment calculator' }, { id: 'compound-interest', label: 'Compound interest calculator' }]
      }
    ]
  },
  'typing-test': {
    sections: [
      {
        heading: 'How WPM, raw WPM and accuracy are calculated',
        answer: 'One word equals five typed characters including spaces. Raw WPM counts all typed characters divided by five per minute, while net WPM counts only correctly matched characters divided by five per minute. Accuracy is correct characters divided by total typed characters.',
        links: [{ id: 'keyboard-test', label: 'Keyboard tester' }, { id: 'words', label: 'Word counter' }]
      }
    ]
  },
  'keyboard-test': {
    sections: [
      {
        heading: 'Testing rollover and switch chatter locally',
        answer: 'Hold multiple keys simultaneously to measure your keyboard’s active and peak N-key rollover. Release and press individual keys quickly to spot unintended switch bounce under 25 ms (chatter). All key events stay strictly inside this browser tab.',
        links: [{ id: 'typing-test', label: 'Typing speed test' }, { id: 'reaction-test', label: 'Reaction time and mouse test' }]
      }
    ]
  },
  'dice-roller': {
    sections: [
      {
        heading: 'Unbiased dice and coin simulation',
        answer: 'Every roll and flip uses Web Crypto rejection sampling so modulo bias cannot skew outcomes on d6, d20, d100 or custom dice up to 1,000 sides. Roll up to 20 dice at once with modifiers from −100 to +100 and keep the last 10 results visible.',
        links: [{ id: 'spin-wheel', label: 'Spin the wheel' }, { id: 'random-number', label: 'Random number generator' }]
      }
    ]
  },
  'metronome': {
    sections: [
      {
        heading: 'Sample-accurate Web Audio scheduling',
        answer: 'Instead of relying on drifting JavaScript timers alone, MMT schedules each click ahead on the hardware Web Audio clock (audioCtx.currentTime). Use Tap tempo to average up to six recent taps while automatically resetting after pauses longer than 2.5 seconds.',
        links: [{ id: 'virtual-piano', label: 'Virtual piano' }, { id: 'tone-generator', label: 'Tone generator' }]
      }
    ]
  },
  'screen-test': {
    sections: [
      {
        heading: 'Checking dead pixels and real refresh rate',
        answer: 'Inspect Black, White, Red, Green, Blue, Gray 50%, Yellow and Cyan in fullscreen to reveal stuck bright sub-pixels or dark dead pixels. Meanwhile, requestAnimationFrame samples frame intervals and reports the median display refresh rate (such as 60, 120 or 144 Hz).',
        links: [{ id: 'screen-info', label: 'Screen info' }, { id: 'camera', label: 'Webcam test' }]
      }
    ]
  },
  'reaction-test': {
    sections: [
      {
        heading: 'Reaction latency and double-click switch checks',
        answer: 'The 5-round reaction test waits a randomized 1.5 to 4.5 seconds before turning green so timing cannot be guessed, then reports mean, median and best millisecond scores. Switch to Mouse double-click test to catch failing switches firing twice under 80 ms.',
        links: [{ id: 'click-speed', label: 'Click speed test' }, { id: 'keyboard-test', label: 'Keyboard tester' }]
      }
    ]
  },
  'image-watermark': {
    sections: [
      {
        heading: 'Full-resolution offline photo watermarking',
        answer: 'Place a corner copyright mark, centered label or diagonal tiled grid directly onto your image without uploading anything. Adjust opacity (10–100%), angle (−60° to 60°), font size and color live, then download PNG or JPG at native resolution.',
        links: [{ id: 'pdf-watermark', label: 'Watermark PDF' }, { id: 'exif-strip', label: 'EXIF metadata stripper' }]
      }
    ]
  },
  'circle-crop': {
    sections: [
      {
        heading: 'Crisp transparent round avatars for any platform',
        answer: 'Frame your portrait with zoom and pan sliders, pick 256, 512 or 1024 px square output and optionally add a solid border ring. Export transparent-corner PNG or WebP ready for GitHub, Slack, LinkedIn or Discord profiles.',
        links: [{ id: 'passport-photo', label: 'Passport photo maker' }, { id: 'favicon-maker', label: 'Favicon generator' }]
      }
    ]
  },
  'image-split': {
    sections: [
      {
        heading: 'Exact pixel-aligned grids and ZIP export',
        answer: 'Slice images into 1–6 columns and rows such as 3×3 Instagram grids, 3×1 panoramas or 2×2 splits with zero gaps or missing edge pixels. Dashed guide lines are preview-only and never appear in the downloaded tiles or ZIP archive.',
        links: [{ id: 'image-convert', label: 'Image converter' }, { id: 'compress', label: 'Image compressor' }]
      }
    ]
  },
  'pomodoro-timer': {
    sections: [
      {
        heading: 'Drift-free Pomodoro cycles in one tab',
        answer: 'Choose Classic 25/5/15, Deep 50/10/20, Sprint 15/3/10 or enter custom minutes. Countdown timing anchors to Date.now() so background tab throttling never loses accuracy, with an optional Web Audio chime when each focus block or break finishes.',
        links: [{ id: 'countdown-timer', label: 'Countdown timer' }, { id: 'stopwatch', label: 'Stopwatch' }]
      }
    ]
  },
  'passport-photo': {
    sections: [
      {
        heading: 'Passport, visa and exam photo sizes included',
        answer: 'Choose US Passport (2×2 in / 600×600 px), India/EU/UK (35×45 mm / 413×531 px), Visa Square (600×600 px), Exam Photo (200×230 px, ≤ 50 KB) or Exam Signature (140×60 px, ≤ 20 KB). Use the optional target KB box to fit strict portal upload limits automatically, or export a tiled 4×6 in (300 DPI) printable sheet.'
      },
      {
        heading: 'Privacy and alignment guide note',
        answer: 'Your portrait stays strictly inside this browser tab with zero uploads. The blue dashed eye line and oval help frame your face on screen and are never drawn into downloaded JPG files.',
        links: [{ id: 'compress', label: 'Image compressor' }, { id: 'resize', label: 'Image resizer' }]
      }
    ]
  },
  'image-blur': {
    sections: [
      {
        heading: 'Blur, pixelate or solid redaction',
        answer: 'Pixelate averages blocks inside each rectangle, Blur applies a smooth two-pass box blur identical across browsers, and Solid redact paints an opaque dark box with zero residual pixel detail. For sensitive documents, API keys or credit card numbers, choose Solid redact because heavy blurs can sometimes be partially guessed.'
      },
      {
        heading: 'Zero uploads for private screenshots',
        answer: 'Press Ctrl+V (or ⌘+V) to paste any screenshot directly into the canvas. All masking runs in local memory on the full native image resolution.',
        links: [{ id: 'exif-strip', label: 'EXIF metadata viewer and stripper' }, { id: 'pdf-redact', label: 'Redact PDF' }]
      }
    ]
  },
  'svg-to-png': {
    sections: [
      {
        heading: 'Safe local SVG sanitization and crisp scaling',
        answer: 'Every SVG file or pasted snippet passes through MMT’s local SVG sanitizer before rasterizing to remove scripts, external resource references and unsafe attributes. Export at 1×, 2×, 4× or exact custom pixel dimensions as transparent PNG, WebP or white-background JPEG.',
        links: [{ id: 'svg-sanitize', label: 'SVG sanitizer' }, { id: 'favicon-maker', label: 'Favicon generator' }]
      }
    ]
  },
  'wifi-qr': {
    sections: [
      {
        heading: 'Why generate Wi-Fi QR codes offline?',
        answer: 'Sharing a network password with an online QR service exposes your credentials to third-party servers. Here, the WIFI:T:WPA;S:...;P:...;; payload and printable SVG/PNG card are built strictly inside your browser with zero network requests.',
        links: [{ id: 'qr-code', label: 'QR code generator' }, { id: 'password', label: 'Password generator' }]
      }
    ]
  },
  'favicon-maker': {
    sections: [
      {
        heading: 'What is inside the favicon ZIP pack?',
        answer: 'Each download includes a multi-frame favicon.ico (16×16, 32×32 and 48×48), favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png (180×180), android-chrome-192x192.png, android-chrome-512x512.png, site.webmanifest and ready-to-paste head-tags.html.',
        links: [{ id: 'favicon-tags-gen', label: 'Modern HTML favicon tags generator' }, { id: 'ico-sizes-ref', label: 'Favicon, ICO, PWA & OS icon sizes chart' }]
      }
    ]
  },
  'exif-strip': {
    sections: [
      {
        heading: 'Lossless JPEG and PNG metadata cleaning',
        answer: 'For JPEG files, MMT copies image scan data verbatim while dropping APP1 (EXIF/XMP), APP2–APP15 and COM segments (including GPS tag 0x8825) without re-compressing pixels. For PNG files, it drops eXIf, tEXt, zTXt, iTXt and tIME chunks. WebP files are cleanly re-encoded via Canvas to remove EXIF/XMP chunks.',
        links: [{ id: 'image-blur', label: 'Blur and censor image' }, { id: 'compress', label: 'Image compressor' }]
      }
    ]
  },
  'sip-calc': {
    sections: [
      {
        heading: 'Monthly SIP, step-up SIP and lumpsum formulas',
        answer: 'Monthly SIP compounds beginning-of-month installments: P × (((1 + r)^n − 1) / r) × (1 + r), handling 0% rates cleanly. Step-up SIP increases the monthly deposit by your chosen percentage every 12 months. Lumpsum uses P × (1 + R)^t. Estimates exclude taxes, exit loads, expense ratios and inflation.',
        links: [{ id: 'compound-interest', label: 'Compound interest calculator' }, { id: 'loan-emi', label: 'Loan & EMI calculator' }]
      }
    ]
  },
  'spin-wheel': {
    sections: [
      {
        heading: 'Unbiased browser random wheel selection',
        answer: 'Each spin draws a uniform slice index using Web Crypto rejection sampling so every entry has an equal chance regardless of list length. Use Shuffle to reorder slices or Remove winner to run giveaways and classroom turns without repeats.',
        links: [{ id: 'name-picker', label: 'Random name picker' }, { id: 'random-number', label: 'Random number generator' }]
      }
    ]
  },
  'signature-maker': {
    sections: [
      {
        heading: 'How to create a transparent signature PNG or SVG',
        answer: 'Draw directly with a mouse, stylus or finger, or switch to Type mode to render your name in cursive, italic serif or clean sans-serif. Both PNG and SVG exports crop tightly around your ink with a transparent background so you can place the signature on PDFs, forms or letters without a white box.'
      },
      {
        heading: 'Local privacy and visible-mark notice',
        answer: 'Your strokes and typed text stay entirely in browser memory and are never uploaded. A drawn or typed signature image is a visible mark, not a cryptographic digital certificate.',
        links: [{ id: 'pdf-sign', label: 'Sign PDF' }, { id: 'photo-editor', label: 'Photo editor' }]
      }
    ]
  },
  'barcode-gen': {
    sections: [
      {
        heading: 'Choosing between Code 128, EAN-13 and Code 39',
        answer: 'Use Code 128 for compact shipping SKUs, inventory tags and mixed ASCII strings. Use EAN-13 for retail products (enter 12 digits to compute the check digit automatically, or 13 digits to verify it). Use Code 39 when legacy scanners require uppercase letters, digits and basic symbols.'
      },
      {
        heading: 'Print quality and verification',
        answer: 'Download SVG for sharp vector scaling at any print DPI or PNG for quick document placement. Always keep the white quiet zone intact on both sides and test scan a printed proof before labeling products.',
        links: [{ id: 'qr-code', label: 'QR code generator' }, { id: 'pdf-invoice', label: 'PDF invoice generator' }]
      }
    ]
  },
  'cgpa-calc': {
    sections: [
      {
        heading: 'Weighted CGPA and conversion formulas',
        answer: 'CGPA is weighted by semester credit hours: sum(SGPA × credits) divided by total credits. Common percentage formulas include CBSE × 9.5, (CGPA − 0.5) × 10 and direct × 10, while proportional 4.0 GPA multiplies CGPA by 0.4. Because universities define different conversion tables, verify which formula your transcript or application requires.',
        links: [{ id: 'grade-gpa', label: 'Weighted grade & GPA calculator' }, { id: 'letter-gpa', label: 'Letter grade and GPA converter' }]
      }
    ]
  },
  // === PDF (14) ===
  'pdf-merge': {
    sections: [
      {
        heading: 'How do I check page order before sharing a merged PDF?',
        answer: 'Joining a one-page cover and a four-page report gives five pages. Open pages 1, 2 and 5 in a viewer to verify the cover, the join between documents and the final page. Use unencrypted files and keep your originals if any input contains fillable forms or digital signatures.'
      },
      {
        heading: 'Does merging PDFs reduce text sharpness or image quality?',
        answer: 'No. MMT copies the existing page dictionaries and embedded streams directly into a new PDF without rasterizing pages, so selectable text, vector drawings and image resolution stay intact. Combining files with mixed paper sizes or orientations keeps each page at its original dimensions unless you resize them afterward.',
        links: [
          { id: 'pdf-organize', label: 'Reorder PDF pages' },
          { id: 'pdf-compress', label: 'Compress PDF' }
        ]
      },
      {
        heading: 'Are my PDF documents uploaded to a server?',
        answer: 'No. Merging runs completely in local browser memory with zero network requests, and closing the tab clears working data immediately. Keep sensitive contracts, tax forms, medical packets and ID scans on your device without waiting on cloud upload queues or file-size paywalls.'
      },
      {
        heading: 'Why merge PDFs offline in your browser instead of cloud tools or desktop apps?',
        answer: 'Privacy-conscious users avoid cloud PDF mergers because uploading tax returns, contracts, or IDs sends unencrypted copies to third-party servers. MMT Tools runs under a strict zero-network Content Security Policy (connect-src none) with zero accounts, zero watermarks, and no software installation—working identically on Windows, macOS, Linux, iOS, and Android, and even from a local checkout or Docker container.'
      },
      {
        heading: 'Is there a file count or size limit for merging PDFs?',
        answer: 'There is no artificial hourly quota, file-count paywall, or download watermark. Merging runs in your device RAM using local PDF streams; files up to roughly 100 MB each merge smoothly on typical laptops and modern phones.'
      }
    ]
  },
  'pdf-compress': {
    sections: [
      {
        heading: 'Why did my compressed PDF get larger than the original?',
        answer: 'A digital text page can take less space than a JPEG image of the same page, because rasterizing converts compact vector glyphs into pixel data. Use a target max KB preset (100 KB, 200 KB, 500 KB or 1 MB) to automatically test DPI and JPEG quality combinations locally, or start at 120 dpi and 70% quality manually. Always compare both files at 100% zoom before deleting the original.'
      },
      {
        heading: 'What changes when a PDF is compressed this way?',
        answer: 'Each selected page is rendered locally to a bitmap at your chosen resolution and quality, then repackaged into a new PDF. Selectable text, clickable links and bookmarks are flattened into pixels, so keep an uncompressed copy whenever you still need search, accessibility tags or copy-paste.',
        links: [
          { id: 'pdf-grayscale', label: 'Grayscale PDF' },
          { id: 'pdf-resize', label: 'Resize PDF' }
        ]
      },
      {
        heading: 'Does compression happen offline on my device?',
        answer: 'Yes. PDF rendering and JPEG re-encoding happen strictly inside your browser tab without uploading documents to external servers. Once the page loads, you can shrink scans and email attachments even with your network disconnected.'
      }
    ]
  },
  'pdf-word': {
    sections: [
      {
        heading: 'Why is text missing from my exported Word file?',
        answer: 'Try highlighting a sentence in the original PDF reader first. If the entire page selects as a single picture, the PDF is a scan without an embedded text layer and requires optical character recognition before text can be extracted. On multi-column layouts, inspect where the bottom of one column transitions to the top of the next.'
      },
      {
        heading: 'What formatting transfers into the DOCX document?',
        answer: 'This exporter extracts selectable text runs into clean paragraphs inside an editable .docx file so you can revise wording quickly in Word, LibreOffice or Google Docs. Complex tables, floating images, footnotes and exact desktop-publishing columns are not reconstructed pixel-for-pixel and should be checked visually.',
        links: [
          { id: 'pdf-text', label: 'PDF to text' },
          { id: 'pdf-office', label: 'Office to PDF' }
        ]
      },
      {
        heading: 'Is my PDF sent to a cloud conversion service?',
        answer: 'No. Text extraction and DOCX ZIP packaging run locally in JavaScript inside your browser with zero network activity. Your drafts, resumes, contracts and reports remain strictly on your machine and clear when you close the tab.'
      }
    ]
  },
  'pdf-split': {
    sections: [
      {
        heading: 'When should I split a PDF instead of extracting a page range?',
        answer: 'Splitting divides the entire document into consecutive groups of pages—for example, splitting a 10-page file into chunks of 3 pages produces a ZIP with 3, 3, 3 and 1 pages. If you only need one chapter or a few non-adjacent sheets, use Extract PDF pages and enter a range like 1,4-6. Always count from the very first physical sheet, including unnumbered covers.'
      },
      {
        heading: 'Does splitting preserve original page quality and searchable text?',
        answer: 'Yes. Pages are copied structurally into separate PDF files without re-rendering text or images, keeping vector fonts crisp and embedded photos at full resolution. Password-protected PDFs must be unlocked before splitting.',
        links: [
          { id: 'pdf-extract', label: 'Extract PDF pages' },
          { id: 'pdf-merge', label: 'Merge PDF' }
        ]
      },
      {
        heading: 'Can I split sensitive documents offline without uploads?',
        answer: 'Yes. Every split PDF and the final ZIP archive are assembled locally in your browser with zero uploads or tracking, making it well suited for invoices, tax packets, bank statements and legal exhibits.'
      }
    ]
  },
  'pdf-images': {
    sections: [
      {
        heading: 'How should I prepare photos before building a PDF?',
        answer: 'Rotate sideways phone photos before adding them and arrange front-and-back pages in reading order with the move buttons. When fitting tall or wide images onto A4 or US Letter paper, check that narrow receipts and fine print remain legible in the downloaded PDF. Remember that a photograph of text remains an image rather than selectable text.'
      },
      {
        heading: 'Which image formats work best for Images to PDF?',
        answer: 'JPEG works well for camera scans and continuous-tone photographs, while PNG keeps sharp edges on screenshots, diagrams, receipts and whiteboards. WebP images are decoded locally and embedded cleanly into the generated PDF pages at consistent margins.',
        links: [
          { id: 'pdf-scan', label: 'Scan to PDF' },
          { id: 'pdf-compress', label: 'Compress PDF' }
        ]
      },
      {
        heading: 'Do my photos stay private during PDF assembly?',
        answer: 'Yes. Image decoding and PDF assembly run entirely inside your browser tab with zero external transfers or account sign-in. Clearing the workspace or closing the tab removes temporary copies from memory.'
      }
    ]
  },
  'pdf-export': {
    sections: [
      {
        heading: 'Should I export PDF pages as PNG, JPEG or WebP?',
        answer: 'Choose PNG for crisp text, charts, line drawings and UI mockups where compression artifacts stand out. Pick JPEG for photographic scans when smaller file size matters more than sharp edges, or WebP when the destination app supports modern image formats. Doubling the render DPI creates roughly four times as many pixels and proportionally larger files.'
      },
      {
        heading: 'How are single-page and multi-page exports downloaded?',
        answer: 'Exporting a single page downloads one image file directly, whereas selecting a page range such as 2-5 renders every page in order and bundles them into a single ZIP file. Start with 150 dpi for screen sharing or 300 dpi for print review.',
        links: [
          { id: 'pdf-embedded', label: 'Extract PDF images' },
          { id: 'image-convert', label: 'Image format converter' }
        ]
      },
      {
        heading: 'Does PDF to images work without uploading files?',
        answer: 'Yes. Pages are rasterized onto a local browser canvas and encoded directly on your device with zero server contact, working completely offline once the page has loaded.'
      }
    ]
  },
  'pdf-extract': {
    sections: [
      {
        heading: 'How do page numbers and ranges work when extracting pages?',
        answer: 'Enter comma-separated numbers and hyphenated ranges such as 1,4-6,9 using 1-based physical page counts starting from the first sheet in the file. Printed footer numbers often lag behind physical page numbers when a document has a title page or Roman-numeral preface, so check the document page count first.'
      },
      {
        heading: 'How is extracting pages different from deleting or splitting?',
        answer: 'Extracting keeps only the pages you list in a brand-new PDF without modifying your original source file. Use Delete PDF pages when it is faster to list a few pages to omit, or Split PDF to break a full document into equal consecutive groups.',
        links: [
          { id: 'pdf-delete', label: 'Delete PDF pages' },
          { id: 'pdf-organize', label: 'Reorder PDF pages' }
        ]
      },
      {
        heading: 'Does extraction keep text selectable and stay offline?',
        answer: 'Yes. Extracted pages copy their native vector text, links and images without rasterization, and every step runs locally in your browser memory with zero network uploads.'
      }
    ]
  },
  'pdf-text': {
    sections: [
      {
        heading: 'Why does PDF to text return empty output on some scans?',
        answer: 'PDF to text reads the embedded text layer stored inside the document. Scanned paper pages saved purely as flat images have no character stream to read, so test whether you can drag-select words in a PDF viewer first; image-only scans require OCR before plain text can be exported.'
      },
      {
        heading: 'How can I extract only specific chapters or page ranges?',
        answer: 'Leave the page range blank to dump the entire file, or enter a range like 3-7 to limit extraction to the section you need. Review paragraph breaks and table columns in the TXT download, as multi-column PDFs position text by page coordinates rather than flowing paragraphs.',
        links: [
          { id: 'pdf-summary', label: 'PDF summarizer' },
          { id: 'words', label: 'Word counter' }
        ]
      },
      {
        heading: 'Are document contents kept local during text extraction?',
        answer: 'Yes. Text parsing runs locally inside your browser tab with zero network requests or third-party scripts, keeping unpublished manuscripts, transcripts, contracts and internal memos private.'
      }
    ]
  },
  'pdf-summary': {
    sections: [
      {
        heading: 'How does the local PDF summarizer select key sentences?',
        answer: 'The summarizer ranks sentences from the document text layer by term frequency and position across your selected pages, then cites the exact page number beside every extracted sentence. Because it uses extractive scoring rather than a remote generative model, it quotes your source verbatim and never invents facts.'
      },
      {
        heading: 'When should I inspect the cited pages directly?',
        answer: 'Always read each quoted sentence in context on its referenced page when reviewing contracts, financial disclosures or technical specs, because caveats often appear in adjacent sentences or footnotes. Scanned PDFs without selectable text cannot be summarized until OCR adds a text layer.',
        links: [
          { id: 'pdf-text', label: 'PDF to text' },
          { id: 'reading-time', label: 'Reading & speaking time' }
        ]
      },
      {
        heading: 'Does summarizing send my PDF to an external AI API?',
        answer: 'No. Sentence scoring runs 100% locally in JavaScript with zero network calls, zero API keys and zero data retention, so confidential reports remain strictly on your device.'
      }
    ]
  },
  'pdf-rotate': {
    sections: [
      {
        heading: 'How do I fix a single sideways page in a scanned PDF?',
        answer: 'Select the specific page number or range (for example, page 2 or 4-6) and pick 90° clockwise, 180° or 270° clockwise. Rotating updates the page rotation entry directly inside the PDF dictionary without re-compressing images or degrading vector text sharpness.'
      },
      {
        heading: 'What if a scan is only slightly crooked by a few degrees?',
        answer: 'Standard PDF rotation turns pages in exact 90-degree increments only. For skewed scans tilted by half a degree or a few degrees from a flatbed scanner, use Straighten PDF pages instead, keeping in mind that fine-angle deskewing rasterizes the page into pixels.',
        links: [
          { id: 'pdf-straighten', label: 'Straighten PDF pages' },
          { id: 'pdf-organize', label: 'Reorder PDF pages' }
        ]
      },
      {
        heading: 'Does rotating pages leave my original file intact and offline?',
        answer: 'Yes. Page metadata is updated locally in your browser and saved as a brand-new download with zero server uploads, while your original PDF stays untouched on disk.'
      }
    ]
  },
  'pdf-redact': {
    sections: [
      {
        heading: 'Does redacting actually remove the underlying text?',
        answer: 'Yes. Instead of drawing a removable black rectangle over live text, this tool paints over the chosen coordinates and rasterizes the redacted page into pixels so hidden characters cannot be selected, copied or searched in the output. Always inspect the downloaded PDF visually and try dragging a cursor over the covered region before sharing.'
      },
      {
        heading: 'How do redaction coordinates work?',
        answer: 'Each region specifies the page number followed by percentage offsets for left, top, width and height (for example, 1, 0, 0, 100, 20 covers the top 20% of page one). Practice on a sample copy first and remember to scrub document metadata if author names or titles are sensitive.',
        links: [
          { id: 'pdf-clean', label: 'Clean PDF metadata' },
          { id: 'pdf-find', label: 'Search PDF text' }
        ]
      },
      {
        heading: 'Why redact PDFs locally in the browser?',
        answer: 'Uploading an unredacted document to a remote cloud converter exposes the exact secrets you are trying to hide. MMT processes every page strictly in local browser memory with zero network uploads.'
      }
    ]
  },
  'pdf-sign': {
    sections: [
      {
        heading: 'What kind of signature does Sign PDF add?',
        answer: 'Sign PDF stamps a visible signature mark or typed name onto the exact page coordinates you choose for everyday forms, permission slips and acknowledgments. It does not apply a cryptographic X.509 certificate, timestamp authority seal or legally certified digital identity check.'
      },
      {
        heading: 'How can I make sure the signature placement looks clean?',
        answer: 'Drag the signature onto the line. Use a corner to resize it or the arrow keys to move it in small steps. Choose Preview to hide the handles. Check every marked page in the downloaded copy.',
        links: [
          { id: 'pdf-fill', label: 'Fill PDF form' },
          { id: 'pdf-flatten', label: 'Flatten PDF forms' }
        ]
      },
      {
        heading: 'Does my signed document leave my device?',
        answer: 'No. The visible signature stamp is applied locally in browser memory with zero uploads, no account required and zero copies retained after you close the page.'
      }
    ]
  },
  'pdf-excel': {
    sections: [
      {
        heading: 'What PDF tables convert cleanly to Excel?',
        answer: 'Text-based statements, invoices, price lists and structured reports with aligned columns extract cleanly into spreadsheet rows and columns inside a standard .xlsx workbook. Scanned tables stored as flat images lack text coordinates and require OCR before tabular conversion.'
      },
      {
        heading: 'What should I verify in the exported XLSX workbook?',
        answer: 'Check column alignment, negative signs, currency symbols, dates and decimal separators before running SUM or financial formulas, because wrapped cell descriptions can occasionally spill onto an extra row. For plain delimited exports, CSV or JSON cleanup tools pair smoothly afterward.',
        links: [
          { id: 'pdf-text', label: 'PDF to text' },
          { id: 'csv-json', label: 'CSV to JSON converter' }
        ]
      },
      {
        heading: 'Are bank statements and invoices processed locally?',
        answer: 'Yes. Coordinate table parsing and XLSX archive assembly happen completely offline inside your browser tab with zero server transmission, keeping private numbers strictly on your machine.'
      }
    ]
  },
  'pdf-organize': {
    sections: [
      {
        heading: 'How do I reorder, repeat or drop pages in one pass?',
        answer: 'Enter the exact output sequence using 1-based page numbers separated by commas—for example, 3,1,3,2 puts page three first, repeats it after page one, finishes with page two and omits any unlisted pages. This gives you full page-assembly control in a single step without running separate delete and reorder passes.'
      },
      {
        heading: 'Are fonts, hyperlinks and image quality kept intact?',
        answer: 'Yes. Reordering copies the original PDF page objects and resource streams directly into a new file without rasterizing, so vector text stays searchable and embedded photographs retain their native resolution.',
        links: [
          { id: 'pdf-merge', label: 'Merge PDF' },
          { id: 'pdf-reverse', label: 'Reverse PDF' }
        ]
      },
      {
        heading: 'Does page organization run offline on my device?',
        answer: 'Yes. Everything runs in local browser memory with zero file uploads, leaving your original PDF unchanged on disk while you download the reorganized copy.'
      }
    ]
  },

  // === Images (7) ===
  compress: {
    sections: [
      {
        heading: 'How do I compress multiple photos at once?',
        answer: 'Select up to 20 images together, choose JPEG or WebP and start at quality level 80. Select Compress images. Each row shows the size of that copy and a download link. Save the copies you want before changing quality, which clears the previous links.'
      },
      {
        heading: 'What if my photo is still over 200 KB?',
        answer: 'Try one photo at a time to see the exact byte count. For a 200 KB limit, aim below 200,000 bytes. Lower quality in small steps and check the preview at actual-size (1:1) zoom. If text gets blurry, resize the original to the width you need and try again. Compression keeps the original pixel dimensions and can make an already small file larger.',
        links: [
          { id: 'resize', label: 'Image resizer' },
          { id: 'image-convert', label: 'Image format converter' }
        ]
      },
      {
        heading: 'Can I compress a transparent PNG?',
        answer: 'Choose WebP if your browser offers it and you need transparency. JPEG fills clear areas with white. To keep a PNG file, use the image resizer and choose PNG. Files stay in your browser. Each input can be up to 12 MB and 16 megapixels, with a 96 MB total input limit per batch.'
      }
    ]
  },
  resize: {
    sections: [
      {
        heading: 'How do I batch resize images without stretching them?',
        answer: 'Choose your photos together, enter 800 in Width (px), pick an output format and select Resize images. A 1600 × 900 landscape becomes 800 × 450. A 1200 × 1800 portrait becomes 800 × 1200. Each row shows the new dimensions and a separate download link. For a specific height, choose one photo at a time.'
      },
      {
        heading: 'Why is one photo blurry or too large?',
        answer: 'The width applies to every photo, even a smaller original. A 400 px photo enlarged to 800 px gains no detail. Set the width to the narrowest original or resize smaller photos separately. If the limit is in KB or MB, check the saved file size as well as its dimensions.',
        links: [
          { id: 'compress', label: 'Image compressor' },
          { id: 'aspect-ratio', label: 'Aspect ratio calculator' }
        ]
      },
      {
        heading: 'What if only some files are ready?',
        answer: 'Save successful downloads first. Check the message beside each remaining file. Use JPG, PNG or WebP up to 12 MB and 16 megapixels each. Split a set over 20 photos or 96 MB into smaller batches. Once the page loads, you can work offline.'
      }
    ]
  },
  'image-convert': {
    sections: [
      {
        heading: 'How do I convert multiple WebP files to JPG?',
        answer: 'Select the files together. Under Output format, choose JPEG, the format used by .jpg files. Select Convert images and download each JPG from its row. One format applies to the whole batch. Save your copies before switching formats because that clears the download links.'
      },
      {
        heading: 'Should I convert WebP to PNG or JPG?',
        answer: 'Choose PNG for a transparent logo or a screenshot with fine text. JPEG fills transparent areas with white and lets you adjust quality to reduce the file size. Both formats save one still frame from an animation.',
        links: [
          { id: 'compress', label: 'Image compressor' },
          { id: 'pdf-images', label: 'Images to PDF' }
        ]
      },
      {
        heading: 'Can I convert images offline?',
        answer: 'Yes. Once the page loads, your browser handles conversion on your device. Choose up to 20 JPG, PNG or WebP files totaling at most 96 MB. Each image must fit within 12 MB and 16 megapixels. If a large batch runs out of space, save the finished copies and retry the rest in smaller groups.'
      }
    ]
  },
  // Heavy route (~96.8 KiB) — keep strictly <= 1.2 KiB!
  'svg-sanitize': {
    sections: [
      {
        heading: 'What unsafe markup does the SVG sanitizer remove?',
        answer: 'SVG files are XML documents that can embed active <script> tags, inline event handlers (onload, onclick, onerror), <foreignObject> blocks, and javascript: or unsafe data: URLs that trigger XSS when rendered inline. This sanitizer strips dangerous elements and attributes while preserving standard paths, shapes, gradients and viewBox geometry.'
      },
      {
        heading: 'How should I verify sanitized SVGs before publishing?',
        answer: 'Diff the cleaned output against your original file and preview the graphic in a browser to ensure clip paths, masks and styling remained intact. Sanitization runs strictly offline in your browser with zero uploads, keeping design assets private.',
        links: [
          { id: 'svg-editor', label: 'SVG editor and viewer' },
          { id: 'xml-format', label: 'XML formatter & validator' }
        ]
      }
    ]
  },
  camera: {
    sections: [
      {
        heading: 'How do I test my webcam and capture a mirrored snapshot?',
        answer: 'Choose a camera from the device selector, grant one-time browser permission to start the live preview, and toggle Mirror if you want natural selfie orientation. Click Snapshot to download a local PNG frame, then press Stop to disconnect the stream and turn off the hardware camera light.'
      },
      {
        heading: 'Why might my camera fail to start or appear blank?',
        answer: 'Another video-call application may hold exclusive access to the webcam, or browser site permissions may block video input until allowed in the address bar. Close conflicting apps and refresh the device list if a newly plugged USB webcam does not appear immediately.',
        links: [
          { id: 'mic-test', label: 'Microphone test' },
          { id: 'pdf-scan', label: 'Scan to PDF' }
        ]
      },
      {
        heading: 'Is my video feed streamed or recorded anywhere?',
        answer: 'No. Camera frames stay strictly inside your local browser tab, are never uploaded to any server, and clear from memory as soon as you press Stop or close the page.'
      }
    ]
  },
  'photo-editor': {
    sections: [
      {
        heading: 'How do I crop and rotate a photo?',
        answer: 'Drag the frame or enter exact pixel dimensions. Choose an aspect ratio to center a new crop. Rotating turns the selection with the photo. Preview shows the cropped result before download.'
      },
      {
        heading: 'Which output format should I download after editing?',
        answer: 'Export edited photographs as WebP or JPEG to keep file sizes small for email and web sharing, or pick PNG when editing screenshots, diagrams or transparent graphics that need lossless edges.',
        links: [
          { id: 'compress', label: 'Image compressor' },
          { id: 'resize', label: 'Image resizer' }
        ]
      },
      {
        heading: 'Does editing modify my original image file or upload photos?',
        answer: 'No. Every edit renders onto a local browser canvas copy and downloads as a brand-new image when you save, keeping your source file untouched on disk and completely off external servers.'
      }
    ]
  },
  'image-base64': {
    sections: [
      {
        heading: 'When should I inline an image as a Base64 Data URI?',
        answer: 'Base64 Data URIs work best for tiny UI icons, CSS backgrounds, email signatures or self-contained HTML files where avoiding an extra HTTP request simplifies delivery. Because Base64 inflates binary byte length by about 33% (4 ASCII characters per 3 raw bytes), keep larger photographs as external image files so browsers can cache them cleanly.'
      },
      {
        heading: 'How do I verify an encoded image round-trip?',
        answer: 'Switch to decode mode, paste the Data URI (data:image/png;base64,…) or raw Base64 string, and compare the rendered preview and pixel dimensions against your original file before shipping.',
        links: [
          { id: 'base64', label: 'Base64 encoder' },
          { id: 'base64-size-calc', label: 'Base64 size overhead calculator' }
        ]
      },
      {
        heading: 'Does image-to-Base64 conversion run offline?',
        answer: 'Yes. File reading, Base64 encoding and binary decoding happen entirely in local browser memory with zero network uploads.'
      }
    ]
  },

  // === Developer (11) ===
  json: {
    sections: [
      {
        heading: 'What is the difference between formatting and validating JSON?',
        answer: 'Formatting adds consistent indentation so nested objects and arrays are easy to scan, while minifying strips insignificant whitespace outside strings for compact transport. Validation checks strict RFC 8259 syntax—neither mode auto-repairs broken JSON, so replace invalid input like {"value":1,} with {"value":1} by removing trailing commas, comments or single-quoted keys.'
      },
      {
        heading: 'Why does valid JavaScript object syntax fail JSON parsing?',
        answer: 'JSON requires double-quoted property names and string values, forbids trailing commas, comments, undefined, NaN and Infinity, and disallows hexadecimal or leading-zero numbers. When inspecting syntax errors, check the reported character offset or the preceding line for a missing comma or unclosed brace.',
        links: [
          { id: 'json-diff', label: 'JSON structural diff' },
          { id: 'csv-json', label: 'CSV to JSON converter' }
        ]
      },
      {
        heading: 'Is it safe to paste API responses and config files here?',
        answer: 'Yes. Parsing, pretty-printing and minifying execute locally in your browser tab with zero network traffic, though you should still avoid leaving live production secrets in any shared clipboard.'
      }
    ]
  },
  base64: {
    sections: [
      {
        heading: 'How does Base64 encoding represent UTF-8 text?',
        answer: 'Base64 converts every 3 bytes (24 bits) of UTF-8 data into four 6-bit ASCII characters drawn from A–Z, a–z, 0–9, + and /, padding the end with = or == when the input byte length is not a multiple of three. For example, Hello encodes to SGVsbG8= and multi-byte emoji encode cleanly via UTF-8.'
      },
      {
        heading: 'Is Base64 encryption, and when should I use Base64URL?',
        answer: 'Base64 is reversible text transport encoding, not encryption—anyone can decode it immediately without a secret key. For URLs, query parameters, filenames and JWT tokens where + and / conflict with path separators, switch to Base64URL (- and _ without = padding) instead.',
        links: [
          { id: 'base64url', label: 'Base64URL encoder' },
          { id: 'image-base64', label: 'Image to Base64' }
        ]
      },
      {
        heading: 'Does Base64 conversion run offline?',
        answer: 'Yes. Encoding and decoding happen entirely in local browser memory with zero network calls, zero logging and full Unicode UTF-8 support.'
      }
    ]
  },
  url: {
    sections: [
      {
        heading: 'When should I encode a single parameter vs a full URL?',
        answer: 'Encode individual query parameter values (like encodeURIComponent) so reserved characters such as &, =, ? and spaces become %26, %3D, %3F and %20 without breaking the surrounding URL structure. For example, blue & green encodes to blue%20%26%20green; encoding an entire address including https:// escapes the protocol and slashes.'
      },
      {
        heading: 'Why do some query strings use + instead of %20 for spaces?',
        answer: 'RFC 3986 percent-encoding uses %20 across URI paths and queries, whereas application/x-www-form-urlencoded HTML forms historically map spaces to +. Confirm which convention your backend router or API expects before decoding form payloads.',
        links: [
          { id: 'query-string', label: 'URL query string parser' },
          { id: 'url-parser', label: 'URL parser & inspector' }
        ]
      },
      {
        heading: 'Are URLs sent to a server while encoding or decoding?',
        answer: 'No. Percent-encoding and decoding execute locally in JavaScript inside your tab, keeping internal endpoints, redirect URLs and query parameters strictly on your device.'
      }
    ]
  },
  uuid: {
    sections: [
      {
        heading: 'Should I choose UUID v4 or UUID v7 for database keys?',
        answer: 'UUID v4 uses 122 cryptographically random bits, making IDs unpredictable and hard to enumerate in public URLs, though purely random keys can fragment B-tree database indexes. UUID v7 (RFC 9562) puts a 48-bit Unix millisecond timestamp in the leading bits followed by random bits, giving roughly time-ordered keys that insert sequentially.'
      },
      {
        heading: 'What do the version and variant hex digits in a UUID mean?',
        answer: 'In standard 8-4-4-4-12 canonical form, the first hex digit of the third group identifies the version (4 for random, 7 for Unix-epoch time-sorted), while the first digit of the fourth group encodes the RFC 9562 variant (8, 9, a or b).',
        links: [
          { id: 'uuid-bulk', label: 'Bulk UUID v4 / v7 / ULID' },
          { id: 'ulid-decode', label: 'ULID timestamp decoder' }
        ]
      },
      {
        heading: 'How are random bits generated offline?',
        answer: 'MMT uses the browser Web Crypto API (crypto.getRandomValues) rather than Math.random(), generating standards-compliant identifiers strictly on your device with zero server involvement.'
      }
    ]
  },
  // Heavy route (~97.8 KiB) — keep strictly <= 1.2 KiB!
  regex: {
    sections: [
      {
        heading: 'Which regular expression engine and flags are supported?',
        answer: 'Patterns execute on your browser’s native ECMAScript RegExp engine with flags g (all matches), i (case-insensitive), m (^ and $ per line), s (dot matches newlines) and u (Unicode). For example, [0-9]+ with g finds every digit sequence in a log line rather than stopping after the first match, while named groups (?<id>\\d+) expose labeled captures.'
      },
      {
        heading: 'How do I avoid catastrophic backtracking on complex patterns?',
        answer: 'Avoid nested quantifiers like (a+)+ over repeated characters, anchor patterns with ^ or $ when matching whole lines, and escape literal dots or brackets. All regex evaluation runs strictly offline in your tab with zero network uploads.',
        links: [
          { id: 'regex-escape', label: 'Regex literal escaper' },
          { id: 'regex-cheat-lookup', label: 'Regex cheat sheet' }
        ]
      }
    ]
  },
  chmod: {
    sections: [
      {
        heading: 'How do octal chmod digits like 644 and 755 map to permissions?',
        answer: 'Each digit sums read (4), write (2) and execute (1) for Owner, Group and Others in order. Thus 644 (rw-r--r--) lets the owner edit a file while everyone else reads it, and 755 (rwxr-xr-x) adds execute permission needed for scripts and directory traversal.'
      },
      {
        heading: 'Why is chmod 777 discouraged on production servers?',
        answer: 'Granting 777 (rwxrwxrwx) allows any local account or compromised service to alter or execute the file. Prefer least-privilege defaults such as 644 for regular files, 600 for private SSH keys and .env secrets, and 755 for directories and shared binaries.',
        links: [
          { id: 'chmod-symbolic-table', label: 'Chmod symbolic reference' },
          { id: 'ssh-keygen-cmd-gen', label: 'ssh-keygen command builder' }
        ]
      },
      {
        heading: 'Does this chmod calculator handle special bits and run offline?',
        answer: 'Yes. Octal-to-symbolic conversion—including setuid (4000), setgid (2000) and sticky bit (1000)—computes locally in your browser without any network requests.'
      }
    ]
  },
  cidr: {
    sections: [
      {
        heading: 'How do CIDR prefix lengths determine subnet mask and host count?',
        answer: 'An IPv4 CIDR suffix /n reserves the first n bits of the 32-bit address for the network prefix and leaves 32 − n host bits, giving 2^(32−n) total addresses. For a standard /24 network such as 192.0.2.0/24, the subnet mask is 255.255.255.0 with 256 total addresses and 254 usable host addresses after excluding the network and broadcast addresses.'
      },
      {
        heading: 'What are the special cases for /31 and /32 subnets?',
        answer: 'A /32 prefix identifies a single host route (mask 255.255.255.255), while RFC 3021 allows /31 prefixes on point-to-point router links with two usable addresses and no separate network or broadcast address.',
        links: [
          { id: 'cidr-splitter', label: 'CIDR subnet splitter' },
          { id: 'subnet-mask-table', label: 'IPv4 subnet mask table' }
        ]
      },
      {
        heading: 'Can I calculate internal network plans privately offline?',
        answer: 'Yes. All bitwise IPv4 math runs locally inside your browser tab with zero network traffic so private RFC 1918 topologies, VPC blocks and firewall rules stay on your device.'
      }
    ]
  },
  'sql-format': {
    sections: [
      {
        heading: 'What does SQL formatting change—and what stays untouched?',
        answer: 'Formatting places major clauses (SELECT, FROM, WHERE, JOIN, GROUP BY, HAVING, ORDER BY) on separate lines with consistent indentation and clean keyword casing while keeping string literals, quoted identifiers and numeric constants untouched. It improves readability without altering query semantics or connecting to any database.'
      },
      {
        heading: 'How should I verify a formatted query before production use?',
        answer: 'Confirm that dialect-specific syntax—such as PostgreSQL JSON operators (->>), MySQL backtick identifiers, T-SQL square brackets or inline comments—stayed in the expected places around CTEs and window functions. Always run EXPLAIN against a staging database when refactoring complex joins.',
        links: [
          { id: 'csv-to-sql', label: 'CSV to SQL INSERT' },
          { id: 'sql-values-list', label: 'SQL VALUES tuple list' }
        ]
      },
      {
        heading: 'Do my SQL queries and schemas stay private?',
        answer: 'Yes. Tokenizing and pretty-printing run 100% locally in your browser tab with zero uploads, keeping proprietary table schemas and analytics queries off external servers.'
      }
    ]
  },
  'css-minify': {
    sections: [
      {
        heading: 'How does CSS minification reduce stylesheet size safely?',
        answer: 'Minifying removes /* comments */, redundant whitespace, line breaks and optional trailing semicolons before closing braces while preserving selector specificity, quoted content strings and rule order. Formatting reverses the process with clean multi-line indentation so compressed vendor or production stylesheets become easy to debug.'
      },
      {
        heading: 'What CSS syntax edge cases should I check after minifying?',
        answer: 'Inspect calc() expressions to confirm spaces around + and - operators stay intact (required by the CSS Values spec), and check custom properties (--var), @media queries and grid template areas in a quick visual pass.',
        links: [
          { id: 'html-format', label: 'HTML formatter & minifier' },
          { id: 'js-minify', label: 'JS formatter & minifier' }
        ]
      },
      {
        heading: 'Does CSS formatting and minifying run offline?',
        answer: 'Yes. Every rule is transformed locally in JavaScript with zero server requests, making it fast and safe for unreleased themes and client stylesheets.'
      }
    ]
  },
  'html-format': {
    sections: [
      {
        heading: 'How does HTML formatting handle nested tags and whitespace?',
        answer: 'Formatting indents nested block elements so unclosed tags, stray wrappers and deep DOM hierarchy stand out immediately, whereas minifying collapses extra inter-tag whitespace and strips HTML comments to shrink page transfer size. Be careful around <pre>, <code> and inline elements where single spaces between tags affect visible rendering.'
      },
      {
        heading: 'What should I verify after minifying an HTML template?',
        answer: 'Check inline buttons, links and spans to make sure collapsing line breaks did not glue adjacent words together, and test conditional comments or template placeholders if your markup feeds a static generator.',
        links: [
          { id: 'html-entities', label: 'HTML entity encoder' },
          { id: 'css-minify', label: 'CSS formatter & minifier' }
        ]
      },
      {
        heading: 'Does this tool execute scripts or load remote assets in my HTML?',
        answer: 'No. Markup is processed strictly as plain text inside your browser tab without rendering untrusted scripts, fetching external images or making network calls.'
      }
    ]
  },
  'js-minify': {
    sections: [
      {
        heading: 'What is the difference between JS minification and bundling?',
        answer: 'This tool strips comments and unnecessary whitespace (or restores readable multi-line indentation when formatting) without renaming identifiers, transpiling modern syntax or resolving ES module imports. It is ideal for quick readability inspection, snippet cleanup and shrinking standalone scripts without installing a build toolchain.'
      },
      {
        heading: 'Why do missing semicolons matter before minifying JavaScript?',
        answer: 'JavaScript automatic semicolon insertion relies on line breaks, so collapsing multiple lines can occasionally change parsing if a statement omits a semicolon before a line starting with (, [, / or a template literal. Test minified snippets in your runtime or test suite before deploying.',
        links: [
          { id: 'json', label: 'JSON formatter' },
          { id: 'css-minify', label: 'CSS formatter & minifier' }
        ]
      },
      {
        heading: 'Does JavaScript formatting run locally offline?',
        answer: 'Yes. Source code is tokenized and formatted strictly inside your browser tab with zero uploads, keeping private scripts on your machine.'
      }
    ]
  },

  // === Security & Crypto (9) ===
  password: {
    sections: [
      {
        heading: 'How does this generator calculate password entropy and strength?',
        answer: 'Entropy is measured in bits as length × log₂(pool size), where pool size is the number of enabled character classes (lowercase, uppercase, digits and symbols). A 16-character random password drawn uniformly from 72+ characters exceeds 98 bits of entropy, resisting offline brute-force cracking far better than short complex passwords.'
      },
      {
        heading: 'How are random characters selected without modulo bias?',
        answer: 'MMT draws randomness from the browser Web Crypto API (crypto.getRandomValues) with unbiased rejection sampling rather than Math.random(). Generate a fresh, unique password for every account and store it in a password manager before closing the tab.',
        links: [
          { id: 'passphrase', label: 'Diceware passphrase generator' },
          { id: 'password-strength', label: 'Password strength & entropy' }
        ]
      },
      {
        heading: 'Are generated passwords stored or transmitted?',
        answer: 'No. Passwords exist only in volatile browser memory while the tab is open and are never logged, saved to local storage or sent over any network.'
      }
    ]
  },
  hash: {
    sections: [
      {
        heading: 'Which hash algorithm should I pick for integrity checks?',
        answer: 'Use SHA-256 or SHA-512 for file checksums, software release verification and modern security workflows. Avoid MD5 and SHA-1 for tamper detection or digital signatures because practical collision attacks exist; reserve legacy algorithms only when matching older checksum files.'
      },
      {
        heading: 'Why does my SHA-256 hash differ from a command-line tool?',
        answer: 'A single trailing newline (\\n or \\r\\n) changes the cryptographic digest completely. For example, exact UTF-8 abc without a trailing newline hashes to ba7816bf… under SHA-256, whereas echo abc appends a newline unless you use printf "%s" abc.',
        links: [
          { id: 'hmac', label: 'HMAC generator' },
          { id: 'checksum-crc32', label: 'CRC32 & Adler-32 checksum' }
        ]
      },
      {
        heading: 'Are files uploaded to compute checksums?',
        answer: 'No. Hashing uses the browser SubtleCrypto API directly on local text or file bytes with zero network requests, keeping large archives and private documents on your machine.'
      }
    ]
  },
  jwt: {
    sections: [
      {
        heading: 'What parts of a JSON Web Token does the decoder show?',
        answer: 'A compact JWT has three Base64URL-encoded segments separated by dots: Header (algorithm and token type), Payload (claims such as sub, iss, iat and exp) and Signature. Decoding exposes the readable JSON header and payload and converts numeric epoch claims so you can verify expiry immediately.'
      },
      {
        heading: 'Does decoding a JWT verify its signature or authenticity?',
        answer: 'No. Anyone can Base64URL-decode a JWT without possessing the signing secret or public key, so never trust decoded claims for authorization until your backend verifies the cryptographic signature with an explicit algorithm allowlist and checks exp, nbf, iss and aud.',
        links: [
          { id: 'jwt-claim-times', label: 'JWT claim timestamp inspector' },
          { id: 'base64url', label: 'Base64URL encoder' }
        ]
      },
      {
        heading: 'Is it safe to inspect tokens here offline?',
        answer: 'Decoding runs strictly inside your browser tab with zero network traffic, though best practice is to test with expired or synthetic tokens rather than active production session credentials.'
      }
    ]
  },
  hmac: {
    sections: [
      {
        heading: 'How is HMAC different from a plain SHA-256 hash?',
        answer: 'A plain hash checks data integrity against accidental corruption, whereas HMAC (RFC 2104) mixes a shared secret key with the message in two nested hash passes so only parties holding the key can produce or verify the authentication tag. This makes HMAC standard for webhook signatures and API request signing.'
      },
      {
        heading: 'Why might my HMAC signature not match a webhook provider?',
        answer: 'Verify four details: exact algorithm (HMAC-SHA256 vs HMAC-SHA512), output encoding (lowercase hex vs Base64), exact raw payload bytes including line endings, and whether the provider signs a timestamp prefix alongside the HTTP body.',
        links: [
          { id: 'sha256-hmac-verify', label: 'HMAC-SHA256 webhook verifier' },
          { id: 'hash', label: 'Hash generator' }
        ]
      },
      {
        heading: 'Do my secret keys stay on my device?',
        answer: 'Yes. HMAC calculation uses the browser Web Crypto API locally with zero server calls; always prefer a synthetic test key when debugging webhook examples.'
      }
    ]
  },
  passphrase: {
    sections: [
      {
        heading: 'How many random words make a strong Diceware passphrase?',
        answer: 'Security comes from picking words uniformly at random from a large dictionary rather than inventing memorable sentences yourself. Five random words from a 7,776-word list provide about 64.6 bits of entropy, and six words reach about 77.5 bits—often far easier to type accurately on phones than a 14-character symbol string.'
      },
      {
        heading: 'Does changing the separator or capitalizing words weaken entropy?',
        answer: 'Using hyphens, spaces, dots or title case between words does not reduce randomness as long as the words themselves remain independently sampled via Web Crypto. Adding an extra random word boosts strength far more than substituting letters like a with @.',
        links: [
          { id: 'password', label: 'Password generator' },
          { id: 'password-strength', label: 'Password strength & entropy' }
        ]
      },
      {
        heading: 'Are generated passphrases stored anywhere?',
        answer: 'No. Words are drawn locally in your browser using crypto.getRandomValues with zero network calls; copy and save your chosen phrase in a password manager before closing the tab.'
      }
    ]
  },
  totp: {
    sections: [
      {
        heading: 'How does RFC 6238 TOTP compute 6-digit authenticator codes?',
        answer: 'TOTP divides the current Unix timestamp by a step period (usually 30 seconds), computes HMAC-SHA1 (or SHA-256/SHA-512) using the Base32 shared secret and the counter, and dynamically truncates the digest to a 6- or 8-digit code. Both authenticator and server must agree on the secret, period, digit count and UTC time.'
      },
      {
        heading: 'Why does a valid TOTP code sometimes fail on login?',
        answer: 'Clock drift between your device and the verifying server is the most common cause—even a 30-second skew shifts the code into an adjacent window. Check automatic network time synchronization on your device and confirm Base32 padding or spaces were stripped cleanly.',
        links: [
          { id: 'otp-uri-parser', label: 'OTPAuth URI parser' },
          { id: 'timestamp', label: 'Timestamp converter' }
        ]
      },
      {
        heading: 'Does TOTP generation run strictly offline?',
        answer: 'Yes. All HMAC calculations run locally via Web Crypto with zero network requests; always use a disposable test secret when verifying authenticator implementations.'
      }
    ]
  },
  // Heavy route (~97.0 KiB) — keep strictly <= 1.2 KiB!
  'pem-inspect': {
    sections: [
      {
        heading: 'What certificate fields can I inspect from a PEM block?',
        answer: 'Paste a public X.509 certificate with intact -----BEGIN CERTIFICATE----- and -----END CERTIFICATE----- boundary lines to inspect subject CN, issuer, serial number, validity dates (Not Before / Not After), public key algorithm, extensions and Subject Alternative Names (SANs) locally in your browser.'
      },
      {
        heading: 'Does inspecting a PEM certificate verify chain trust?',
        answer: 'No. Parsing ASN.1 fields reveals only what the certificate claims—establishing trust still requires validating cryptographic signatures up to a trusted root CA and checking revocation (CRL/OCSP). All parsing runs offline with zero uploads.',
        links: [
          { id: 'x509-oid-lookup', label: 'X.509 ASN.1 OID lookup' },
          { id: 'hash', label: 'Hash generator' }
        ]
      }
    ]
  },
  'hmac-sha512-gen': {
    sections: [
      {
        heading: 'How should I compare hex and Base64 HMAC-SHA512 outputs?',
        answer: 'Hex and Base64 represent the exact same 64 output bytes (512 bits) in different text encodings—128 hexadecimal characters versus 88 Base64 characters. Select the encoding expected by your application, verify that both inputs use identical line endings (LF vs CRLF), and use a synthetic test key for comparisons.'
      },
      {
        heading: 'When is HMAC-SHA512 preferred over HMAC-SHA256?',
        answer: 'HMAC-SHA512 produces a 512-bit authentication tag and is commonly specified in JWT HS512 tokens, financial API signing and 64-bit server workloads where 64-bit integer rounds execute rapidly. Keep your secret key at least 64 random bytes for full key-length margin.',
        links: [
          { id: 'hmac', label: 'HMAC generator' },
          { id: 'sha512-hash', label: 'SHA-384 & SHA-512 hash' }
        ]
      },
      {
        heading: 'Does signing run completely offline?',
        answer: 'Yes. HMAC-SHA512 executes locally via the browser Web Crypto API with zero network requests and zero key storage.'
      }
    ]
  },
  'hmac-sha1-gen': {
    sections: [
      {
        heading: 'When should I use HMAC-SHA1 for legacy integrations?',
        answer: 'Use the sample key and message to confirm the exact output format required by legacy OAuth 1.0a requests, older webhook integrations or RFC 6238 TOTP test vectors. A trailing newline at the end of the message changes the signature completely, so confirm the exact algorithm and byte boundaries specified by your integration.'
      },
      {
        heading: 'Should new APIs still choose HMAC-SHA1?',
        answer: 'Although HMAC-SHA1 is not broken in the same way as plain SHA-1 collision attacks, modern security standards specify HMAC-SHA256 or HMAC-SHA512 for new designs. Reserve HMAC-SHA1 strictly for maintaining compatibility with existing partners.',
        links: [
          { id: 'hmac', label: 'HMAC generator' },
          { id: 'sha256-hmac-verify', label: 'HMAC-SHA256 webhook verifier' }
        ]
      },
      {
        heading: 'Do test keys stay local in my browser?',
        answer: 'Yes. Everything computes locally offline via SubtleCrypto with zero network calls, and closing the tab clears inputs immediately.'
      }
    ]
  },

  // === Text (8) ===
  words: {
    sections: [
      {
        heading: 'How are words, characters and reading time counted?',
        answer: 'Each sequence of non-whitespace characters separated by spaces or line breaks counts as one word, so a hyphenated term such as well-known counts once. Reading time assumes 200 words per minute and rounds up—so a 450-word draft gives a three-minute estimate.'
      },
      {
        heading: 'Why can word counts differ slightly between editors?',
        answer: 'Different word processors treat em-dashes, slashes, URLs and standalone numbers differently when splitting tokens. To verify a strict limit on an essay, meta description or journal abstract, paste just that section and check both word count and character count with and without spaces.',
        links: [
          { id: 'text-stats', label: 'Readability & word frequency' },
          { id: 'reading-time', label: 'Reading & speaking time' }
        ]
      },
      {
        heading: 'Does pasting my draft keep it private?',
        answer: 'Yes. Word, character, sentence and paragraph counts update instantaneously in local JavaScript with zero server uploads, zero accounts and zero cloud storage.'
      }
    ]
  },
  case: {
    sections: [
      {
        heading: 'Which text and programming case formats are supported?',
        answer: 'Convert headings, prose and code identifiers between UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case and kebab-case in one click. For example, Summer Reading List becomes summer_reading_list in snake_case, summerReadingList in camelCase or summer-reading-list in kebab-case.'
      },
      {
        heading: 'What should I review after changing capitalization?',
        answer: 'Check acronyms (API, HTML, PDF), brand names (iOS, GitHub, YouTube) and minor title words (and, of, the), because automated case transforms cannot infer editorial style exceptions. For strict journalism or academic headings, pair with AP or Chicago title-case rules.',
        links: [
          { id: 'title-case-ap', label: 'AP & Chicago title case' },
          { id: 'slug', label: 'Slug generator' }
        ]
      },
      {
        heading: 'Does case conversion run offline on my device?',
        answer: 'Yes. Text transformation executes entirely inside your browser tab with zero network requests or server logging, keeping unpublished copy and code private.'
      }
    ]
  },
  diff: {
    sections: [
      {
        heading: 'How does the text diff checker compare two drafts?',
        answer: 'Paste an earlier version on the left and a revision on the right to highlight added, removed and unchanged lines clearly side by side. Line-level comparison makes it straightforward to audit contract redlines, config tweaks, CSV exports and code snippets before merging.'
      },
      {
        heading: 'Why does an entire file sometimes look changed in a diff?',
        answer: 'Mixed Windows (CRLF) and Unix (LF) line endings or trailing spaces can flag otherwise identical lines as modified. Normalize line endings or trim trailing whitespace first when comparing files saved across different operating systems or editors.',
        links: [
          { id: 'crlf-to-lf', label: 'CRLF to LF line endings' },
          { id: 'json-diff', label: 'JSON structural diff' }
        ]
      },
      {
        heading: 'Are compared documents uploaded anywhere?',
        answer: 'No. The diff algorithm executes locally in JavaScript with zero network activity, keeping confidential legal drafts, source code and configuration files strictly on your machine.'
      }
    ]
  },
  'markdown-preview': {
    sections: [
      {
        heading: 'Which Markdown features render in the live preview?',
        answer: 'Standard headings (# through ######), bold, italics, inline code, fenced code blocks, blockquotes, links, ordered and unordered lists, and pipe tables render immediately as you edit. Previewing locally lets you catch broken link syntax, mismatched backticks and table alignment before committing a README or documentation page.'
      },
      {
        heading: 'How do Markdown flavors differ across platforms?',
        answer: 'CommonMark defines core syntax, while GitHub Flavored Markdown adds pipe tables, task checklists (- [x]) and strikethrough (~~text~~). Check nested list indentation (two or four spaces) if items collapse unexpectedly when switching between editors.',
        links: [
          { id: 'markdown-to-html-text', label: 'Markdown to HTML converter' },
          { id: 'markdown-table', label: 'CSV to Markdown table' }
        ]
      },
      {
        heading: 'Does previewing sanitize HTML and stay offline?',
        answer: 'Yes. Rendering runs locally in JavaScript without executing embedded scripts or making remote network requests, keeping unpublished notes and docs private.'
      }
    ]
  },
  notepad: {
    sections: [
      {
        heading: 'Are my notes saved automatically if I close this tab?',
        answer: 'No. Notes stay strictly in volatile page memory and are never autosaved to disk, browser storage or a cloud account, so closing or refreshing the tab clears the scratchpad completely. Click Download to save a plain .txt file whenever you want to keep a permanent copy.'
      },
      {
        heading: 'When is a browser-local plain-text notepad most useful?',
        answer: 'It works cleanly as a distraction-free scratchpad for stripping rich-text fonts and hidden formatting before pasting into emails, drafting quick meeting checklists or editing plain UTF-8 snippets offline without sign-in walls or telemetry.',
        links: [
          { id: 'words', label: 'Word counter' },
          { id: 'task-list', label: 'Task list' }
        ]
      },
      {
        heading: 'Can I keep sensitive drafts completely off the network?',
        answer: 'Yes. Every keystroke stays locally in tab memory with zero network traffic, zero analytics and full offline availability once the page has loaded.'
      }
    ]
  },
  slug: {
    sections: [
      {
        heading: 'How does a URL slug generator clean headings?',
        answer: 'It lowercases text, normalizes accented Latin characters (turning café into cafe and naïve into naive), replaces spaces and punctuation with single hyphens and trims leading or trailing separators—converting Summer Reading List cleanly into summer-reading-list.'
      },
      {
        heading: 'What makes a durable SEO-friendly URL slug?',
        answer: 'Keep slugs short, lowercase, hyphen-separated (never underscores) and descriptive of the page’s core topic. Omit years or step counts that age out quickly, and avoid changing an already-published URL slug unless you also deploy a permanent 301 redirect.',
        links: [
          { id: 'slug-url-check', label: 'URL slug SEO checker' },
          { id: 'redirect-rule', label: '301 redirect generator' }
        ]
      },
      {
        heading: 'Does slug generation run offline?',
        answer: 'Yes. All Unicode normalization and punctuation cleanup execute locally in JavaScript with zero server requests.'
      }
    ]
  },
  'name-picker': {
    sections: [
      {
        heading: 'How does the random name picker ensure fair draws?',
        answer: 'Each draw selects an index using the browser Web Crypto API (crypto.getRandomValues) with unbiased mapping rather than predictable Math.random() sequences. Every non-empty line counts as one ticket, so entering the same name twice doubles its odds unless you deduplicate the list first.'
      },
      {
        heading: 'When should I enable Remove winner?',
        answer: 'Check Remove winner to draw without replacement for giveaways, team stand-ups, classroom cold-calling or turn orders so nobody is picked twice in the same round. Leave it unchecked for independent draws with replacement.',
        links: [
          { id: 'shuffle-lines', label: 'Shuffle lines & words' },
          { id: 'random-number', label: 'Random number generator' }
        ]
      },
      {
        heading: 'Are participant lists uploaded anywhere?',
        answer: 'No. Names stay strictly inside your local browser tab with zero network transmission and clear completely when you refresh or close the page.'
      }
    ]
  },
  lines: {
    sections: [
      {
        heading: 'What line operations can I run on multi-line lists?',
        answer: 'Sort lines alphabetically (A–Z or Z–A), remove exact duplicate entries while keeping one copy of each value, strip blank lines or reverse line order in a single pass—handy for cleaning tag lists, email exports, hostnames and log excerpts.'
      },
      {
        heading: 'Why does alphabetical sorting put 10 before 2?',
        answer: 'Lexicographical text sorting compares strings character by character, so "10" comes before "2". When ordering numbers, line counts, invoice IDs or software version strings, switch to Numeric line sort or SemVer sort instead.',
        links: [
          { id: 'sort-lines-numeric', label: 'Sort lines numerically' },
          { id: 'remove-whitespace', label: 'Whitespace cleaner' }
        ]
      },
      {
        heading: 'Do my lists stay private during sorting and deduplication?',
        answer: 'Yes. All line operations run instantaneously in local JavaScript with zero network uploads, keeping customer lists and server logs on your device.'
      }
    ]
  },

  // === Calculators (10) ===
  percent: {
    sections: [
      {
        heading: 'What is the formula to find a percentage of a number?',
        answer: 'Divide the percentage by 100 and multiply by the original value: Result = (P / 100) × Value. For example, a 15% discount on 80 saves 0.15 × 80 = 12, leaving a final price of 68.'
      },
      {
        heading: 'How do percentage change and percentage points differ?',
        answer: 'Percentage change measures relative movement as ((New − Old) / |Old|) × 100, so moving from 50 to 60 is a +20% increase, whereas moving back from 60 to 50 is a −16.67% decrease. Moving an interest rate from 4% to 6% is a +2 percentage-point rise (a +50% relative increase).',
        links: [
          { id: 'percentage-change', label: 'Percentage change & difference' },
          { id: 'discount', label: 'Discount calculator' }
        ]
      },
      {
        heading: 'Does the percentage calculator run offline with exact inputs?',
        answer: 'Yes. Every calculation evaluates instantaneously in local JavaScript with zero server calls or tracking, so budgets, test scores, markups and invoices stay strictly private.'
      }
    ]
  },
  discount: {
    sections: [
      {
        heading: 'How do you calculate sale price and total savings?',
        answer: 'Multiply the original price by the discount rate divided by 100 to find the amount saved, then subtract savings from the original price: Final = Original × (1 − Discount / 100). For example, 25% off an 80 item saves 20 and gives a final price of 60.'
      },
      {
        heading: 'How do stacked discounts work compared to a single combined rate?',
        answer: 'Applying 20% off followed by an extra 10% coupon does not equal 30% off—the second discount applies to the already-reduced price (0.80 × 0.90 = 0.72, an effective 28% discount). Apply sales tax or VAT after discounts unless local tax rules require pre-coupon pricing.',
        links: [
          { id: 'discount-reverse', label: 'Reverse discount calculator' },
          { id: 'sales-tax', label: 'Sales tax / VAT calculator' }
        ]
      },
      {
        heading: 'Can I check prices and retail markdowns offline?',
        answer: 'Yes. Calculations execute locally in your browser tab with zero network requests, working smoothly in stores or offline spreadsheets.'
      }
    ]
  },
  'aspect-ratio': {
    sections: [
      {
        heading: 'How is a screen or video aspect ratio simplified?',
        answer: 'Divide both width and height in pixels by their greatest common divisor (GCD). For 1920 × 1080 pixels, the GCD is 120, which simplifies cleanly to 16:9; scaling proportionally to a width of 1280 px gives an exact height of 720 px with zero distortion.'
      },
      {
        heading: 'Which aspect ratios are standard for video, social and print?',
        answer: 'Use 16:9 for widescreen video and presentations, 9:16 for vertical mobile clips, 4:3 or 3:2 for DSLR photography and print frames, 1:1 for square avatars, and roughly 1.91:1 (1200 × 630) for Open Graph link preview cards.',
        links: [
          { id: 'resize', label: 'Image resizer' },
          { id: 'aspect-ratio-list', label: 'Standard display aspect ratios' }
        ]
      },
      {
        heading: 'Does aspect-ratio scaling run offline?',
        answer: 'Yes. Ratio simplification and target width/height projections run instantaneously in local browser JavaScript with zero external calls.'
      }
    ]
  },
  bmi: {
    sections: [
      {
        heading: 'What is the Body Mass Index (BMI) formula?',
        answer: 'In metric units, BMI equals weight in kilograms divided by height in meters squared: BMI = kg / m². In US customary units, BMI = 703 × lb / in². For example, 70 kg at 175 cm (1.75 m) gives 70 / (1.75 × 1.75) ≈ 22.9.'
      },
      {
        heading: 'What are standard adult BMI ranges and key limitations?',
        answer: 'WHO adult reference bands classify under 18.5 as underweight, 18.5–24.9 as normal weight, 25.0–29.9 as overweight and 30.0+ as obesity. BMI is a quick population screening ratio rather than a medical diagnosis—it does not distinguish lean muscle from body fat or adjust for frame size, age or pregnancy.',
        links: [
          { id: 'bmr-tdee', label: 'BMR & TDEE calorie calculator' },
          { id: 'kg-to-lbs', label: 'Kilograms to pounds' }
        ]
      },
      {
        heading: 'Are my height and weight measurements kept private?',
        answer: 'Yes. Health inputs stay strictly inside your local browser tab with zero analytics, cookies or network requests.'
      }
    ]
  },
  'loan-emi': {
    sections: [
      {
        heading: 'How is a fixed monthly loan EMI calculated?',
        answer: 'Equated Monthly Installment uses the standard amortization formula EMI = P × r × (1 + r)^n / ((1 + r)^n − 1), where P is principal, r is the monthly interest rate (annual rate ÷ 12 ÷ 100) and n is the total number of monthly payments. When the interest rate is 0%, the monthly payment is simply P / n.'
      },
      {
        heading: 'Why does most of an early loan payment go toward interest?',
        answer: 'Each month’s interest accrues on the remaining unpaid principal, which is highest at the start of the loan. Extending tenure lowers the required monthly payment but raises cumulative interest paid over the full schedule.',
        links: [
          { id: 'mortgage', label: 'Mortgage calculator' },
          { id: 'compound-interest', label: 'Compound interest calculator' }
        ]
      },
      {
        heading: 'Does loan modeling run privately offline?',
        answer: 'Yes. Every payment breakdown and interest total is calculated locally in JavaScript with zero financial data transmitted over the network.'
      }
    ]
  },
  'compound-interest': {
    sections: [
      {
        heading: 'What is the compound interest formula?',
        answer: 'Without recurring deposits, A = P × (1 + r / n)^(n × t), where P is principal, r is annual interest rate as a decimal, n is compounding periods per year and t is years. Starting with 1,000 at 5% compounded annually for 2 years yields 1,000 × 1.05² = 1,102.50.'
      },
      {
        heading: 'How much does compounding frequency change the ending balance?',
        answer: 'Monthly or daily compounding produces slightly more than annual compounding at the same nominal APR because earned interest starts compounding sooner. Convert nominal APR to effective APY when comparing high-yield savings accounts or CDs across banks.',
        links: [
          { id: 'apr-to-apy', label: 'APR to APY calculator' },
          { id: 'savings-goal', label: 'Savings goal calculator' }
        ]
      },
      {
        heading: 'Are my savings and contribution plans kept private?',
        answer: 'Yes. All projections calculate locally offline inside your browser tab with zero accounts, cookies or server logging.'
      }
    ]
  },
  mortgage: {
    sections: [
      {
        heading: 'What costs are included in a monthly mortgage estimate?',
        answer: 'Principal and interest are computed from your loan amount (home price minus down payment), annual interest rate and term in years using standard fixed-rate amortization. Remember that real monthly housing payments also include property taxes, homeowners insurance, HOA dues and private mortgage insurance (PMI) when down payment is under 20%.'
      },
      {
        heading: 'How much interest does a 15-year vs 30-year mortgage save?',
        answer: 'A shorter 15-year term increases the required monthly payment but cuts total lifetime interest dramatically because principal declines much faster each year. Compare biweekly payments or extra monthly principal reductions before locking a rate.',
        links: [
          { id: 'loan-emi', label: 'Loan & EMI calculator' },
          { id: 'rent-vs-buy-ratio', label: 'Rent vs buy ratio calculator' }
        ]
      },
      {
        heading: 'Does mortgage planning stay offline on my device?',
        answer: 'Yes. Every amortization calculation runs locally in browser JavaScript with zero financial inputs sent over the network.'
      }
    ]
  },
  'scientific-calculator': {
    sections: [
      {
        heading: 'When should I switch between Degrees and Radians?',
        answer: 'Use Degrees (DEG) for everyday geometry, navigation and angles like sin(90) = 1 or cos(60) = 0.5. Switch to Radians (RAD) for calculus, physics and expressions involving π, where sin(pi / 2) = 1 and a full circle equals 2π radians.'
      },
      {
        heading: 'What order of operations does the expression evaluator follow?',
        answer: 'Expressions follow standard mathematical precedence: parentheses first, then exponents, multiplication and division left-to-right, and finally addition and subtraction. Use explicit multiplication such as 2*pi or 3*(x+1) to keep complex formulas unambiguous.',
        links: [
          { id: 'graphing-calculator', label: 'Graphing calculator' },
          { id: 'deg-to-rad', label: 'Degrees to radians' }
        ]
      },
      {
        heading: 'Does the scientific calculator work offline?',
        answer: 'Yes. All trigonometric, logarithmic and algebraic expressions evaluate locally in your browser with zero network calls or external APIs.'
      }
    ]
  },
  'graphing-calculator': {
    sections: [
      {
        heading: 'How can I inspect turning points or asymptotes on a plotted curve?',
        answer: 'Narrow the minimum and maximum x range around the region of interest and plot again to zoom in closely. Because plotting samples discrete points across the interval, very sharp peaks, holes or vertical asymptotes can be missed between samples—verify exact roots and extrema with the formula or scientific calculator.'
      },
      {
        heading: 'How should I type mathematical expressions for plotting?',
        answer: 'Write explicit multiplication such as 2*x, powers with ^ (for example, x^2 - 4), and standard functions like sin(x), cos(x), tan(x), sqrt(x), abs(x) and log(x). Check domain bounds before plotting functions like sqrt(x) or log(x) on negative intervals.',
        links: [
          { id: 'scientific-calculator', label: 'Scientific calculator' },
          { id: 'formula-calculator', label: 'Formula table calculator' }
        ]
      },
      {
        heading: 'Does function plotting run locally offline?',
        answer: 'Yes. Expression evaluation and canvas curve rendering execute completely in your browser tab with zero server requests.'
      }
    ]
  },
  'random-number': {
    sections: [
      {
        heading: 'Are both the minimum and maximum endpoints included?',
        answer: 'Yes. Entering 1 and 6 draws uniformly from the inclusive integer range {1, 2, 3, 4, 5, 6}, simulating a fair six-sided die. Each draw is statistically independent of previous results, so repeated values can occur naturally just as with physical dice.'
      },
      {
        heading: 'How does MMT avoid modulo bias when drawing random numbers?',
        answer: 'Random integers come from the browser Web Crypto API (crypto.getRandomValues) with unbiased rejection sampling rather than Math.random(). This ensures every integer in your chosen range carries identical probability even across large spans.',
        links: [
          { id: 'name-picker', label: 'Random name picker' },
          { id: 'pin-generator', label: 'Unbiased numeric PIN generator' }
        ]
      },
      {
        heading: 'Does random generation run offline without server seeds?',
        answer: 'Yes. Entropy comes directly from your device’s OS CSPRNG exposed through Web Crypto with zero network calls or logging.'
      }
    ]
  },

  // === Time & Date (7) ===
  timestamp: {
    sections: [
      {
        heading: 'How can I tell if a Unix timestamp is in seconds or milliseconds?',
        answer: 'Current Unix timestamps in seconds have 10 digits (for example, 1704067200 = 2024-01-01T00:00:00Z), whereas JavaScript and Java millisecond timestamps have 13 digits (1704067200000). Microsecond and nanosecond database logs use 16 and 19 digits respectively.'
      },
      {
        heading: 'Why does the same Unix epoch show different clock times?',
        answer: 'Unix time counts seconds elapsed since 1970-01-01 00:00:00 UTC (excluding leap seconds) and is completely timezone-independent. Displaying it in UTC versus your local browser timezone changes only the wall-clock formatting without shifting the underlying instant.',
        links: [
          { id: 'unix-to-utc', label: 'Unix timestamp to UTC date' },
          { id: 'timezone-convert', label: 'World timezone converter' }
        ]
      },
      {
        heading: 'Does timestamp conversion work offline?',
        answer: 'Yes. All date parsing, epoch arithmetic and ISO-8601 formatting run locally using your browser’s built-in Date and Intl engines with zero network requests.'
      }
    ]
  },
  'date-diff': {
    sections: [
      {
        heading: 'How are days, weeks and calendar months between dates calculated?',
        answer: 'Subtracting two calendar dates counts exact elapsed days—so January 1 to January 8 equals 7 days, automatically accounting for 28-, 29-, 30- and 31-day months and leap years. Add 1 when you need an inclusive count that includes both the start and end dates (such as hotel nights vs vacation days).'
      },
      {
        heading: 'When should I use Business days instead of Date difference?',
        answer: 'Date difference counts every calendar day including Saturdays and Sundays. For project timelines, shipping SLAs, invoice due dates or leave requests that exclude weekends, switch to the Business days calculator instead.',
        links: [
          { id: 'business-days', label: 'Business days calculator' },
          { id: 'date-add-subtract', label: 'Date add & subtract' }
        ]
      },
      {
        heading: 'Does date calculation run offline?',
        answer: 'Yes. Calendar math executes locally inside your browser tab with zero server requests and zero data collection.'
      }
    ]
  },
  cron: {
    sections: [
      {
        heading: 'What do the five fields in a standard cron expression mean?',
        answer: 'From left to right, standard 5-field cron specifies minute (0–59), hour (0–23), day of month (1–31), month (1–12) and day of week (0–6 or 0–7, where 0 and 7 both mean Sunday). For example, 0 9 * * 1 runs every Monday at 09:00 UTC, and */15 * * * * runs every 15 minutes.'
      },
      {
        heading: 'What is the most common cron scheduling pitfall?',
        answer: 'Specifying both a day-of-month and a day-of-week triggers when EITHER matches (logical OR) in standard Vixie cron, not only when both match. Also confirm whether your runner evaluates schedules in UTC or local server time, especially around Daylight Saving spring-forward gaps.',
        links: [
          { id: 'crontab-presets', label: 'Crontab presets & reference' },
          { id: 'cron-next-utc', label: 'Cron next UTC runs' }
        ]
      },
      {
        heading: 'Does cron parsing work completely offline?',
        answer: 'Yes. Schedule explanations and upcoming UTC execution timestamps compute locally in JavaScript with zero external calls.'
      }
    ]
  },
  age: {
    sections: [
      {
        heading: 'How is exact age in years, months and days calculated?',
        answer: 'Completed calendar years are counted from your birth date to the target date, followed by full calendar months and remaining days—properly handling 28-, 30- and 31-day months as well as February 29 leap years. The next-birthday readout shows how many days remain until the next full year.'
      },
      {
        heading: 'Can I compute age on a past or future reference date?',
        answer: 'Yes. Changing the target date lets you check eligibility cutoffs for school enrollment, sports divisions, retirement milestones or historical biographies without manual calendar counting.',
        links: [
          { id: 'date-diff', label: 'Date difference calculator' },
          { id: 'age-on-planets', label: 'Age on solar system planets' }
        ]
      },
      {
        heading: 'Does the age calculator store my date of birth?',
        answer: 'No. Dates are calculated purely inside your local browser tab with zero network traffic and clear automatically when you leave the page.'
      }
    ]
  },
  'countdown-timer': {
    sections: [
      {
        heading: 'Can the countdown alarm delay if my laptop sleeps or tab is hidden?',
        answer: 'Yes. Modern browsers throttle background tabs and pause JavaScript timers when a device enters sleep mode, so keep this tab open and your speaker volume unmuted for time-critical alerts. Remaining time resynchronizes accurately against wall-clock timestamps the moment the tab wakes.'
      },
      {
        heading: 'How is the alarm sound generated offline?',
        answer: 'The end-of-timer alert tone is synthesized locally using the browser Web Audio API with zero remote audio downloads or network calls, making it dependable for Pomodoro study blocks, kitchen timers and exam drills even without internet access.',
        links: [
          { id: 'stopwatch', label: 'Online stopwatch' },
          { id: 'alarm-clock', label: 'Alarm clock' }
        ]
      },
      {
        heading: 'Does the timer store any session history?',
        answer: 'No. Durations exist only in tab memory while the countdown runs and clear immediately when you reset or close the browser tab.'
      }
    ]
  },
  stopwatch: {
    sections: [
      {
        heading: 'What is the difference between lap time and split time?',
        answer: 'A split time records cumulative elapsed time from the start of a run to a checkpoint, whereas a lap time measures only the interval since the previous checkpoint. Tracking both together makes it easy to monitor pacing consistency during track workouts, speech rehearsals or lab timing.'
      },
      {
        heading: 'Does the stopwatch drift if the tab is backgrounded?',
        answer: 'No. Elapsed duration is calculated from monotonic browser clock timestamps rather than counting fixed animation frames, so timing stays accurate even if screen repaints throttle while you switch tabs.',
        links: [
          { id: 'stopwatch-lap-math', label: 'Stopwatch lap & split analyzer' },
          { id: 'countdown-timer', label: 'Countdown timer' }
        ]
      },
      {
        heading: 'Are recorded laps saved or sent anywhere?',
        answer: 'No. Lap records stay solely in volatile tab memory with zero network calls and clear completely when you press Reset or close the tab.'
      }
    ]
  },
  'timezone-convert': {
    sections: [
      {
        heading: 'How are Daylight Saving Time (DST) rules handled?',
        answer: 'Conversions rely on your browser’s built-in IANA timezone database (such as America/New_York, Europe/London and Asia/Kathmandu), automatically applying historical and seasonal DST shifts for the exact date you select—including half-hour and 45-minute offsets like UTC+05:30 and UTC+05:45.'
      },
      {
        heading: 'Why are IANA city zones safer than abbreviations like CST or IST?',
        answer: 'Three-letter abbreviations are ambiguous across regions—CST can mean US Central, China or Cuba Standard Time, and IST can mean India, Ireland or Israel. Always confirm the IANA city name or explicit UTC offset when scheduling international calls.',
        links: [
          { id: 'world-clock', label: 'World clock' },
          { id: 'tz-abbreviation-ref', label: 'Timezone abbreviations lookup' }
        ]
      },
      {
        heading: 'Does timezone conversion work offline?',
        answer: 'Yes. All date formatting and offset lookups use your local browser Intl API with zero external timezone servers.'
      }
    ]
  },

  // === Data & Web (9) ===
  // Heavy-ish route (~96.2 KiB) — keep concise (~1.1 KiB)!
  'qr-code': {
    sections: [
      {
        heading: 'Can a QR code generated here expire or track scans?',
        answer: 'No. The downloaded PNG encodes your exact URL or text directly into the QR matrix with zero redirect servers, zero shortlinks and no expiry date. A link only stops working if its destination page moves or goes offline, so always scan a test print with a phone camera before printing a batch.'
      },
      {
        heading: 'What keeps a printed QR code reliable to scan?',
        answer: 'Keep the solid white quiet-zone border intact on all four sides, maintain crisp dark-on-light contrast and avoid overly long URLs so individual modules stay large enough for phone cameras. Everything renders 100% locally offline in your browser.',
        links: [
          { id: 'url-parser', label: 'URL parser & inspector' },
          { id: 'utm-builder', label: 'UTM link builder' }
        ]
      }
    ]
  },
  'csv-json': {
    sections: [
      {
        heading: 'How does CSV to JSON handle headers, quotes and commas inside cells?',
        answer: 'The first row provides JSON object property names—for example, city,country followed by Pokhara,Nepal yields [{"city":"Pokhara","country":"Nepal"}]. Fields wrapped in double quotes can safely hold embedded commas or line breaks per RFC 4180, with literal quotes inside cells escaped as doubled "".'
      },
      {
        heading: 'Why should I check numeric IDs and leading zeros after conversion?',
        answer: 'CSV stores every cell as plain text without explicit schema types, so postal codes (02138), phone numbers or 18-digit order IDs can lose leading zeros or IEEE-754 precision if coerced blindly into numbers. Inspect converted field types before importing into an API or database.',
        links: [
          { id: 'json-to-csv', label: 'JSON to CSV exporter' },
          { id: 'csv-to-tsv', label: 'CSV to TSV converter' }
        ]
      },
      {
        heading: 'Are spreadsheet exports kept local during conversion?',
        answer: 'Yes. Parsing and JSON serialization execute completely offline inside your browser tab with zero server uploads.'
      }
    ]
  },
  contrast: {
    sections: [
      {
        heading: 'What contrast ratios do WCAG 2.1 AA and AAA require?',
        answer: 'WCAG 2.1 requires at least 4.5:1 for normal body text and 3.0:1 for large text (18 pt / 24 px regular or 14 pt / 18.66 px bold) and active UI borders at Level AA. Enhanced Level AAA raises thresholds to 7.0:1 for normal text and 4.5:1 for large text; pure black (#000000) on white (#FFFFFF) achieves the maximum 21:1.'
      },
      {
        heading: 'How is contrast ratio computed from two HEX colors?',
        answer: 'Each 8-bit sRGB channel is gamma-linearized to compute relative luminance L, and the ratio equals (L₁ + 0.05) / (L₂ + 0.05) where L₁ is the lighter color. Remember that opacity overlays and font weight also influence real-world legibility.',
        links: [
          { id: 'color', label: 'Color converter' },
          { id: 'color-blindness-sim', label: 'Color blindness simulator' }
        ]
      },
      {
        heading: 'Can I audit light and dark design palettes offline?',
        answer: 'Yes. All luminance math evaluates locally in your browser with zero third-party design plugins or network traffic.'
      }
    ]
  },
  'html-entities': {
    sections: [
      {
        heading: 'Which five HTML characters must always be escaped in markup?',
        answer: 'Escape & (&amp;), < (&lt;), > (&gt;), " (&quot;) and \' (&#39;) whenever interpolating plain text into HTML elements or quoted attributes. For example, A & B encodes to A &amp; B so browsers never misread an ampersand as an entity prefix or interpret angle brackets as live HTML tags.'
      },
      {
        heading: 'When should I use named entities vs direct UTF-8 characters?',
        answer: 'On UTF-8 HTML5 documents, direct Unicode characters like ©, — or accented letters render cleanly without entity encoding, reserving entities mainly for syntax-significant characters, non-breaking spaces (&nbsp;) and email or legacy templates.',
        links: [
          { id: 'html-entity-table', label: 'HTML named entities reference' },
          { id: 'html-format', label: 'HTML formatter & minifier' }
        ]
      },
      {
        heading: 'Does entity encoding run safely offline?',
        answer: 'Yes. Encoding and decoding operate strictly on strings inside your browser tab without inserting untrusted HTML into the DOM or calling external servers.'
      }
    ]
  },
  // Heavy route (~97.1 KiB) — keep strictly <= 1.2 KiB!
  'yaml-json': {
    sections: [
      {
        heading: 'What YAML quirks should I watch for when converting to JSON?',
        answer: 'YAML supports unquoted strings, comments and multi-line scalars that JSON forbids—bare words like yes, no, on, off or unquoted version tags like 1.0 can parse as booleans or numbers unless quoted explicitly. Comments are dropped because RFC 8259 JSON has no comment syntax.'
      },
      {
        heading: 'How do I catch indentation bugs before deploying configs?',
        answer: 'Always indent YAML with consistent spaces (never tabs) and inspect the converted JSON structure before applying Kubernetes manifests, Docker Compose files or CI workflows. Conversion executes strictly offline with zero uploads.',
        links: [
          { id: 'json-to-yaml', label: 'JSON to YAML converter' },
          { id: 'json', label: 'JSON formatter' }
        ]
      }
    ]
  },
  // Heavy route (~95.3 KiB) — keep strictly <= 1.2 KiB!
  'xml-format': {
    sections: [
      {
        heading: 'What makes an XML document well-formed?',
        answer: 'Well-formed XML requires a single root element, case-sensitive matching opening and closing tags, strict nesting without overlapping elements, quoted attribute values and escaped & (&amp;) or < (&lt;) characters inside text nodes. Formatting indents hierarchy cleanly and flags unclosed or mismatched tags immediately.'
      },
      {
        heading: 'Does XML validation fetch external DTDs or remote schemas?',
        answer: 'No. Parsing executes locally in your browser without network requests or external entity expansion, avoiding XXE network fetches and keeping sitemaps, SOAP payloads and private configs on your device.',
        links: [
          { id: 'xml-to-json', label: 'XML to JSON converter' },
          { id: 'json-to-xml', label: 'JSON to XML converter' }
        ]
      }
    ]
  },
  // Heavy route (~98.1 KiB) — keep strictly <= 1.2 KiB!
  'toml-json': {
    sections: [
      {
        heading: 'How do TOML tables and array tables map into JSON?',
        answer: 'TOML section headers such as [package] map to nested JSON objects, dotted keys create nested object paths, and [[array]] headers produce JSON arrays of objects. Inline comments are stripped because JSON has no comment syntax, while ISO-8601 date-times serialize cleanly as strings.'
      },
      {
        heading: 'Where is TOML-to-JSON conversion commonly used?',
        answer: 'Developers convert Cargo.toml, pyproject.toml, wrangler.toml and Hugo configuration files into JSON for quick inspection, structural diffing or schema validation—running 100% locally offline with zero uploads.',
        links: [
          { id: 'json-to-toml', label: 'JSON to TOML converter' },
          { id: 'ini-json', label: 'INI & ENV to JSON' }
        ]
      }
    ]
  },
  speedometer: {
    sections: [
      {
        heading: 'Why can GPS speed read unavailable or zero indoors?',
        answer: 'Location permission lets the browser query the Geolocation API for speed, and some desktop or indoor devices return a latitude/longitude fix without a velocity reading. Move outdoors with a clear sky view so GPS satellites can report meters per second (10 m/s displays as 36 km/h or 22.37 mph).'
      },
      {
        heading: 'How accurate is browser-based GPS speed?',
        answer: 'GPS velocity smooths over satellite fixes sampled roughly once per second, so steady cruising speeds read accurately while sudden stops, tunnels or urban canyons can introduce a short lag. Never watch a screen while driving; mount or use hands-free only as a passenger.'
      },
      {
        heading: 'Does MMT save or transmit my GPS coordinates?',
        answer: 'MMT waits only for a speed reading, never saves or uploads coordinates, and clears the display when you press Stop. Note that your device operating system or browser may still use network-assisted location services to obtain a fix.',
        links: [
          { id: 'mph-to-kmh', label: 'mph to km/h converter' },
          { id: 'compass', label: 'Compass' }
        ]
      }
    ]
  },
  'query-string': {
    sections: [
      {
        heading: 'How are repeated keys and encoded values parsed in query strings?',
        answer: 'Query parameters split on & and = after the leading ?, percent-decoding both keys and values (so page=2&sort=name yields two clean entries). Repeated keys such as tag=a&tag=b are preserved in order so multi-value API filters and array query parameters remain visible.'
      },
      {
        heading: 'When should I inspect or strip tracking parameters from a link?',
        answer: 'Inspecting a URL’s query parameters makes it easy to spot utm_* campaign tags, click IDs or temporary session tokens before pasting a link into documentation or email. Rebuilding re-encodes special characters cleanly.',
        links: [
          { id: 'url', label: 'URL encoder' },
          { id: 'utm-stripper', label: 'UTM parameter stripper' }
        ]
      },
      {
        heading: 'Are internal API URLs kept private during parsing?',
        answer: 'Yes. Parsing, editing and re-encoding run strictly offline inside your browser tab with zero external requests.'
      }
    ]
  },

  // === Converters flagship non-*-to-* (7) ===
  units: {
    sections: [
      {
        heading: 'Which measurement categories can I convert in one place?',
        answer: 'Switch between length, weight/mass, temperature, volume, area, speed, data and time without leaving the page, using exact international definitions (1 in = 2.54 cm, 1 lb = 0.45359237 kg, 0 °C = 32 °F = 273.15 K). Click Swap to invert any source and target unit pair instantaneously.'
      },
      {
        heading: 'When should I use a dedicated pair converter instead?',
        answer: 'Use this multi-unit converter when jumping quickly across unrelated quantities, or open a dedicated pair page such as Kilograms to pounds or Celsius to Fahrenheit when you want a printed quick-reference table and compound unit readouts (like feet-and-inches or stone-and-pounds) simultaneously.',
        links: [
          { id: 'kg-to-lbs', label: 'Kilograms to pounds' },
          { id: 'celsius-to-fahrenheit', label: 'Celsius to Fahrenheit' }
        ]
      },
      {
        heading: 'Does the unit converter work completely offline?',
        answer: 'Yes. Every conversion factor is built into local JavaScript with zero server calls, so measurements convert instantaneously even without internet access.'
      }
    ]
  },
  color: {
    sections: [
      {
        heading: 'How do HEX, RGB and HSL describe the same color?',
        answer: 'Six-digit HEX (#FF8000) encodes red, green and blue channels in base-16 pairs—equivalent to RGB (255, 128, 0) on a 0–255 scale. HSL expresses the exact same shade by Hue angle (0–360°), Saturation (0–100%) and Lightness (0–100%), making it much easier to adjust tints and shades consistently.'
      },
      {
        heading: 'How should I check that a chosen color is accessible for text?',
        answer: 'After picking a foreground and background shade, test the pair in the Contrast checker to confirm it meets WCAG 2.1 AA (4.5:1 for normal text and 3.0:1 for large text). Also check how brand hues separate under color-vision deficiency.',
        links: [
          { id: 'contrast', label: 'Contrast checker' },
          { id: 'color-palette', label: 'Color palette generator' }
        ]
      },
      {
        heading: 'Does color conversion run locally offline?',
        answer: 'Yes. Picker updates and HEX/RGB/HSL math execute entirely inside your browser tab with zero network activity.'
      }
    ]
  },
  'number-base': {
    sections: [
      {
        heading: 'How do binary, octal, decimal and hexadecimal relate?',
        answer: 'Binary (base 2), octal (base 8) and hexadecimal (base 16) are exact powers of two, so every 4 binary bits map cleanly to one hex digit (0–9, A–F) and every 3 bits map to one octal digit (0–7). For example, decimal 255 equals binary 11111111, octal 377 and hexadecimal FF.'
      },
      {
        heading: 'Where do engineers and developers switch bases most frequently?',
        answer: 'Hexadecimal compactly represents memory addresses, MAC addresses, UTF-8 byte sequences and RGB colors, while binary makes bitmasks, subnet masks and hardware register flags immediately readable.',
        links: [
          { id: 'dec-to-hex', label: 'Decimal to hex converter' },
          { id: 'dec-to-bin', label: 'Decimal to binary converter' }
        ]
      },
      {
        heading: 'Does base conversion run offline without precision loss?',
        answer: 'Yes. Conversions execute locally in JavaScript with zero server requests and update all bases instantaneously as you type.'
      }
    ]
  },
  roman: {
    sections: [
      {
        heading: 'How does subtractive notation work in Roman numerals?',
        answer: 'Standard Roman numerals combine I (1), V (5), X (10), L (50), C (100), D (500) and M (1000) from largest to smallest, using six subtractive pairs—IV (4), IX (9), XL (40), XC (90), CD (400) and CM (900)—when a smaller symbol precedes a larger one. For example, 49 writes as XLIX (40 + 9), not IL.'
      },
      {
        heading: 'What number range do classical Roman numerals cover?',
        answer: 'Standard Roman notation without overline bars covers positive integers from 1 (I) through 3,999 (MMMCMXCIX), with no symbol for zero or negative numbers. Entering a Roman string in decode mode validates canonical ordering automatically.',
        links: [
          { id: 'roman-date', label: 'Date to Roman numerals' },
          { id: 'number-base', label: 'Number base converter' }
        ]
      },
      {
        heading: 'Does Roman numeral conversion run offline?',
        answer: 'Yes. Encoding and validation run instantaneously in local browser JavaScript with zero network calls.'
      }
    ]
  },
  morse: {
    sections: [
      {
        heading: 'How are letters, words and timing separated in International Morse code?',
        answer: 'International Morse (ITU-R M.1677) encodes characters as short dits (.) and long dahs (-) where a dah lasts three dits. Spaces separate letters (3-dit pause) and slashes or wider gaps separate words (7-dit pause)—for instance, SOS encodes as ... --- ...'
      },
      {
        heading: 'Can I decode Morse back to plain text and check WPM speed?',
        answer: 'Yes. Switch to decode mode and separate letters with spaces and words with / to verify the round trip back to readable text, or inspect exact dit/dah millisecond durations at any target words-per-minute speed.',
        links: [
          { id: 'morse-timing-wpm', label: 'Morse code timing & WPM' },
          { id: 'nato-phonetic', label: 'NATO phonetic alphabet' }
        ]
      },
      {
        heading: 'Does the Morse translator work offline?',
        answer: 'Yes. Encoding and decoding run completely locally inside your browser tab with zero server requests.'
      }
    ]
  },
  'data-size': {
    sections: [
      {
        heading: 'What is the difference between KB/MB/GB (decimal) and KiB/MiB/GiB (binary)?',
        answer: 'SI decimal prefixes step by powers of 1,000 (1 GB = 1,000 MB = 10⁹ bytes) and are used by SSD/HDD manufacturers and network specifications. IEC binary prefixes step by powers of 1,024 (1 GiB = 1,024 MiB = 2³⁰ bytes) and match RAM modules and many OS file-size readouts, which is why a 1 TB drive reports roughly 931 GiB.'
      },
      {
        heading: 'How do bits (b) differ from bytes (B) in downloads?',
        answer: 'One byte equals 8 bits (lowercase b for bits, uppercase B for bytes). Checking symbol capitalization avoids off-by-8 errors when comparing storage volumes against internet connection speeds.',
        links: [
          { id: 'bytes-to-bits', label: 'Bytes to bits converter' },
          { id: 'bandwidth-transfer', label: 'Bandwidth transfer time' }
        ]
      },
      {
        heading: 'Does data-size conversion run offline?',
        answer: 'Yes. Both SI decimal and IEC binary calculations run instantaneously in local browser JavaScript with zero external requests.'
      }
    ]
  },
  'text-binary': {
    sections: [
      {
        heading: 'How is text converted into binary, hexadecimal and decimal bytes?',
        answer: 'Each character is first encoded as one to four UTF-8 bytes, then each byte is formatted in 8-bit binary, two-digit hexadecimal and 0–255 decimal. For example, capital A maps to binary 01000001, hex 41 and decimal 65, while accented letters and emoji expand to multi-byte UTF-8 sequences.'
      },
      {
        heading: 'Why does UTF-8 differ from 7-bit ASCII on international text?',
        answer: 'ASCII covers only code points 0–127 (1 byte each), whereas UTF-8 preserves ASCII byte-for-byte while encoding global scripts and symbols across 2–4 bytes without ambiguity. Check exact byte boundaries when debugging network packets or fixed-width protocols.',
        links: [
          { id: 'ascii-table', label: 'ASCII table & lookup' },
          { id: 'utf8-byte-inspector', label: 'UTF-8 byte inspector' }
        ]
      },
      {
        heading: 'Does text-to-binary encoding run offline?',
        answer: 'Yes. UTF-8 byte encoding and decoding run strictly locally in your browser with zero uploads.'
      }
    ]
  }
};

// Formatting helper matching tools/converters/*/core.js exact output behavior.
function fmtNum(n, digits = 6) {
  const c = Object.is(n, -0) || n === 0 ? 0 : n;
  if (c === 0) return '0';
  if (Math.abs(c) >= 1e12 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) {
    return Number(c.toPrecision(8)).toExponential();
  }
  const r = Number(c.toFixed(digits));
  return String(Object.is(r, -0) ? 0 : r);
}

function fmtVal(n, sym, digits = 6) {
  return `${fmtNum(n, digits)} ${sym}`;
}

function stripParens(label) {
  return label.replace(/\s*\([^)]*\)\s*/g, '').trim();
}

function unitLower(label) {
  const base = stripParens(label);
  if (/^(US|UK|PSI|BTU|RPM|CFM|GPM|ISO|CSS|ISA|mmHg|Torr|Mach|Bar|Ångströms|Newtons|Joules|Watts|Hertz|Kelvin|Celsius|Fahrenheit|Newton-meters|Mechanical HP)/.test(base)) {
    return base;
  }
  return base.charAt(0).toLowerCase() + base.slice(1);
}

// Domain-specific caveats & hub tools for linear converters.
const CONVERTER_DOMAINS = {
  length: {
    note: 'Calculations use the exact international yard-and-pound definitions (1 in = 2.54 cm, 1 ft = 0.3048 m, 1 mi = 1,609.344 m, 1 nmi = 1,852 m) locally offline in your browser.',
    hub: { id: 'units', label: 'All-in-one unit converter' }
  },
  astro: {
    note: 'Astronomical distances follow the exact IAU definitions (1 AU = 149,597,870.7 km; 1 Julian light-year = 9.4607304725808 × 10¹² km) locally offline in your browser.',
    hub: { id: 'units', label: 'All-in-one unit converter' }
  },
  mass: {
    note: 'Mass factors follow international avoirdupois standards (1 lb = 0.45359237 kg, 16 oz = 1 lb), distinct from troy ounces (31.1034768 g) used for precious metals and metric carats (0.2 g). All math runs offline.',
    hub: { id: 'units', label: 'All-in-one unit converter' }
  },
  volume: {
    note: 'Volume conversions distinguish US liquid gallons (3.785411784 L) from UK imperial gallons (4.54609 L) and use exact cubic definitions (1 m³ = 1,000 L, 1 cc = 1 mL). All calculations stay offline.',
    hub: { id: 'units', label: 'All-in-one unit converter' }
  },
  cooking: {
    note: 'Kitchen conversions use US customary liquid measures (1 US cup = 236.5882365 mL, 1 tbsp = 3 tsp); note that metric cups equal 250 mL and converting volume to weight depends on ingredient density. Runs offline.',
    hub: { id: 'units', label: 'All-in-one unit converter' }
  },
  area: {
    note: 'Area factors square exact international lengths (1 ft² = 0.09290304 m², 1 hectare = 10,000 m², 1 acre = 43,560 ft², 1 mi² = 640 acres) locally offline in your browser.',
    hub: { id: 'area', label: 'Area converter' }
  },
  'data-si': {
    note: 'SI decimal storage units scale by powers of 1,000 (KB, MB, GB, TB) as labeled on drives, with 1 byte (B) = 8 bits (b); for 1,024-based binary RAM and OS sizes, use IEC units (KiB, MiB, GiB). Runs offline.',
    hub: { id: 'data-size', label: 'Data size converter' }
  },
  'data-iec': {
    note: 'IEC binary prefixes scale by exact powers of 1,024 (1 MiB = 1,024 KiB, 1 GiB = 1,024 MiB) as reported by operating systems and memory specs, distinct from 1,000-based SI storage units. Runs offline.',
    hub: { id: 'data-size', label: 'Data size converter' }
  },
  bitrate: {
    note: 'Network speeds use decimal bits per second (kbps, Mbps, Gbps), whereas file downloads display bytes per second (1 byte = 8 bits), so divide Mbps by 8 for theoretical MB/s before protocol overhead. Runs offline.',
    hub: { id: 'bitrate-converter', label: 'Bitrate converter' }
  },
  speed: {
    note: 'Speed conversions use exact SI and nautical factors (1 m/s = 3.6 km/h, 1 mph = 1.609344 km/h, 1 knot = 1.852 km/h) and ISA sea-level Mach 1 = 340.29 m/s at 15 °C. Runs offline.',
    hub: { id: 'speed', label: 'Speed converter' }
  },
  'angular-vel': {
    note: 'Rotational frequency links revolutions per minute (RPM), Hertz (1 Hz = 60 RPM) and radians per second (1 rad/s = 30/π RPM) for motors, shafts and signal analysis locally offline.',
    hub: { id: 'frequency-converter', label: 'Frequency converter' }
  },
  accel: {
    note: 'Acceleration uses standard Earth gravity g₀ = 9.80665 m/s² for physics, aviation and automotive telemetry, running locally offline in your browser.',
    hub: { id: 'units', label: 'All-in-one unit converter' }
  },
  flow: {
    note: 'Flow rates use US liquid gallons per minute (1 US GPM = 3.785411784 L/min) and standard cubic feet per minute (1 CFM ≈ 1.69901 m³/h) for pumps, plumbing and HVAC sizing offline.',
    hub: { id: 'flow-rate', label: 'Flow rate converter' }
  },
  energy: {
    note: 'Energy factors use exact SI definitions (1 Wh = 3,600 J, 1 kWh = 3.6 MJ, 1 cal = 4.184 J, 1 IT BTU = 1,055.05585262 J, 1 eV = 1.602176634 × 10⁻¹⁹ J) locally offline in your browser.',
    hub: { id: 'energy', label: 'Energy converter' }
  },
  power: {
    note: 'Power factors use SI watts (1 kW = 1,000 W) and mechanical horsepower (1 hp = 745.69987158 W, distinct from metric horsepower PS at 735.49875 W) locally offline.',
    hub: { id: 'electrical-converter', label: 'Electrical converter' }
  },
  torque: {
    note: 'Torque conversions follow exact force-times-length standards (1 ft·lb = 1.35581795 N·m, 1 ft·lb = 12 in·lb) for fasteners, wrenches and motors locally offline.',
    hub: { id: 'torque-converter', label: 'Torque converter' }
  },
  pressure: {
    note: 'Pressure conversions reference SI pascals (1 bar = 100 kPa, 1 atm = 101.325 kPa, 1 psi ≈ 6.894757 kPa, 1 mmHg/Torr ≈ 133.322 Pa) locally offline in your browser.',
    hub: { id: 'pressure', label: 'Pressure converter' }
  },
  force: {
    note: 'Force uses exact SI newtons and pounds-force (1 lbf = 4.44822162 N, derived from 1 lb × 9.80665 m/s²) locally offline in your browser.',
    hub: { id: 'units', label: 'All-in-one unit converter' }
  },
  angle: {
    note: 'Plane angles relate a full turn as 360° = 2π radians = 400 gradians (gon) for geometry, CAD, surveying and trigonometry locally offline.',
    hub: { id: 'angle', label: 'Angle converter' }
  },
  typography: {
    note: 'CSS typography defines 1 inch = 96 CSS pixels = 72 typographic points, giving the exact 4:3 ratio (1 pt = 1.333333 px, 1 px = 0.75 pt) locally offline.',
    hub: { id: 'px-to-rem', label: 'PX to REM / EM converter' }
  }
};

// All 187 standard linear converters matching tools/converters/*/core.js exact constants.
// Tuple: [fromLabel, fromSym, fromFactor, toLabel, toSym, toFactor, toDigits, inputs, domain, reciprocalId]
const LINEAR_CONVERTERS = {
  'lbs-to-kg': ['Pounds (lb)', 'lb', 0.45359237, 'Kilograms (kg)', 'kg', 1, 6, [1, 10, 50, 150, 200], 'mass', 'kg-to-lbs'],
  'inches-to-cm': ['Inches (in)', 'in', 2.54, 'Centimeters (cm)', 'cm', 1, 6, [1, 6, 12, 24, 36], 'length', 'cm-to-inches'],
  'miles-to-km': ['Miles (mi)', 'mi', 1609.344, 'Kilometers (km)', 'km', 1000, 6, [1, 5, 10, 26.2, 100], 'length', 'km-to-miles'],
  'gallons-to-liters': ['US gallons', 'US gal', 3.785411784, 'Liters (L)', 'L', 1, 6, [1, 2, 5, 10, 20], 'volume', 'liters-to-gallons'],
  'feet-to-meters': ['Feet (ft)', 'ft', 0.3048, 'Meters (m)', 'm', 1, 6, [1, 6, 10, 50, 100], 'length', 'meters-to-feet'],
  'meters-to-feet': ['Meters (m)', 'm', 1, 'Feet (ft)', 'ft', 0.3048, 6, [1, 2, 5, 10, 100], 'length', 'feet-to-meters'],
  'oz-to-grams': ['Ounces (oz)', 'oz', 28.349523125, 'Grams (g)', 'g', 1, 4, [1, 4, 8, 16, 32], 'mass', 'grams-to-oz'],
  'grams-to-oz': ['Grams (g)', 'g', 1, 'Ounces (oz)', 'oz', 28.349523125, 6, [10, 28, 100, 250, 500], 'mass', 'oz-to-grams'],
  'cups-to-ml': ['US cups', 'US cup', 236.5882365, 'Milliliters (mL)', 'mL', 1, 4, [0.25, 0.5, 1, 2, 4], 'cooking', 'ml-to-cups'],
  'tbsp-to-tsp': ['Tablespoons (US)', 'tbsp', 14.78676478125, 'Teaspoons (US)', 'tsp', 4.92892159375, 6, [1, 2, 3, 4, 8], 'cooking', null],
  'sqm-to-sqft': ['Square meters', 'm²', 1, 'Square feet', 'ft²', 0.09290304, 6, [10, 50, 100, 150, 250], 'area', 'sqft-to-sqm'],
  'acres-to-hectares': ['Acres', 'acres', 4046.8564224, 'Hectares (ha)', 'ha', 10000, 6, [1, 2.5, 5, 10, 100], 'area', 'hectares-to-acres'],
  'mph-to-kmh': ['Miles/hour', 'mph', 0.44704, 'Kilometers/hour', 'km/h', 0.2777777777777778, 6, [10, 30, 55, 65, 100], 'speed', null],
  'knots-to-mph': ['Knots (nmi/h)', 'kn', 0.5144444444444445, 'Miles/hour', 'mph', 0.44704, 6, [5, 10, 20, 50, 100], 'speed', null],
  'psi-to-bar': ['PSI', 'psi', 6894.757293168361, 'Bar', 'bar', 100000, 6, [15, 30, 35, 50, 100], 'pressure', 'bar-to-psi'],
  'kwh-to-joules': ['Kilowatt-hours', 'kWh', 3600000, 'Joules (J)', 'J', 1, 4, [0.5, 1, 5, 10, 100], 'energy', null],
  'watts-to-hp': ['Watts (W)', 'W', 1, 'Mechanical HP', 'hp', 745.6998715822702, 6, [100, 500, 745.7, 1000, 5000], 'power', 'hp-to-watts'],
  'mm-to-inches': ['Millimeters (mm)', 'mm', 0.001, 'Inches (in)', 'in', 0.0254, 6, [10, 25, 50, 100, 500], 'length', 'inches-to-mm'],
  'inches-to-mm': ['Inches (in)', 'in', 0.0254, 'Millimeters (mm)', 'mm', 0.001, 6, [1, 2, 5, 10, 25], 'length', 'mm-to-inches'],
  'mm-to-cm': ['Millimeters (mm)', 'mm', 0.001, 'Centimeters (cm)', 'cm', 0.01, 6, [1, 5, 10, 25, 100], 'length', 'cm-to-mm'],
  'cm-to-mm': ['Centimeters (cm)', 'cm', 0.01, 'Millimeters (mm)', 'mm', 0.001, 6, [1, 5, 10, 25, 100], 'length', 'mm-to-cm'],
  'cm-to-meters': ['Centimeters (cm)', 'cm', 0.01, 'Meters (m)', 'm', 1, 6, [10, 25, 50, 100, 500], 'length', 'meters-to-cm'],
  'meters-to-cm': ['Meters (m)', 'm', 1, 'Centimeters (cm)', 'cm', 0.01, 6, [1, 2, 5, 10, 25], 'length', 'cm-to-meters'],
  'feet-to-inches': ['Feet (ft)', 'ft', 0.3048, 'Inches (in)', 'in', 0.0254, 6, [1, 3, 5, 6, 10], 'length', 'inches-to-feet'],
  'inches-to-feet': ['Inches (in)', 'in', 0.0254, 'Feet (ft)', 'ft', 0.3048, 6, [12, 24, 36, 60, 72], 'length', 'feet-to-inches'],
  'yards-to-meters': ['Yards (yd)', 'yd', 0.9144, 'Meters (m)', 'm', 1, 6, [1, 5, 10, 25, 100], 'length', 'meters-to-yards'],
  'meters-to-yards': ['Meters (m)', 'm', 1, 'Yards (yd)', 'yd', 0.9144, 6, [1, 5, 10, 25, 100], 'length', 'yards-to-meters'],
  'yards-to-feet': ['Yards (yd)', 'yd', 0.9144, 'Feet (ft)', 'ft', 0.3048, 6, [1, 5, 10, 25, 100], 'length', 'feet-to-yards'],
  'feet-to-yards': ['Feet (ft)', 'ft', 0.3048, 'Yards (yd)', 'yd', 0.9144, 6, [1, 5, 10, 25, 100], 'length', 'yards-to-feet'],
  'miles-to-feet': ['Miles (mi)', 'mi', 1609.344, 'Feet (ft)', 'ft', 0.3048, 6, [0.25, 0.5, 1, 2, 5], 'length', 'feet-to-miles'],
  'feet-to-miles': ['Feet (ft)', 'ft', 0.3048, 'Miles (mi)', 'mi', 1609.344, 6, [528, 1000, 2640, 5280, 10000], 'length', 'miles-to-feet'],
  'miles-to-yards': ['Miles (mi)', 'mi', 1609.344, 'Yards (yd)', 'yd', 0.9144, 6, [0.1, 0.5, 1, 5, 10], 'length', null],
  'km-to-meters': ['Kilometers (km)', 'km', 1000, 'Meters (m)', 'm', 1, 6, [0.1, 0.5, 1, 5, 10], 'length', 'meters-to-km'],
  'meters-to-km': ['Meters (m)', 'm', 1, 'Kilometers (km)', 'km', 1000, 6, [10, 100, 500, 1000, 5000], 'length', 'km-to-meters'],
  'nautical-miles-to-km': ['Nautical miles', 'nmi', 1852, 'Kilometers (km)', 'km', 1000, 6, [1, 5, 10, 25, 100], 'length', 'km-to-nautical-miles'],
  'km-to-nautical-miles': ['Kilometers (km)', 'km', 1000, 'Nautical miles', 'nmi', 1852, 6, [1, 5, 10, 25, 100], 'length', 'nautical-miles-to-km'],
  'nautical-miles-to-miles': ['Nautical miles', 'nmi', 1852, 'Miles (mi)', 'mi', 1609.344, 6, [1, 5, 10, 25, 100], 'length', null],
  'microns-to-mm': ['Micrometers (µm)', 'µm', 0.000001, 'Millimeters (mm)', 'mm', 0.001, 6, [10, 100, 500, 1000, 5000], 'length', null],
  'nm-to-um': ['Nanometers (nm)', 'nm', 1e-9, 'Micrometers (µm)', 'µm', 0.000001, 6, [10, 100, 500, 1000, 5000], 'length', null],
  'angstroms-to-nm': ['Ångströms (Å)', 'Å', 1e-10, 'Nanometers (nm)', 'nm', 1e-9, 6, [1, 5, 10, 25, 100], 'length', null],
  'light-years-to-km': ['Light-years (ly)', 'ly', 9460730472580800, 'Kilometers (km)', 'km', 1000, 6, [0.1, 0.5, 1, 5, 10], 'astro', null],
  'au-to-km': ['Astronomical units', 'AU', 149597870700, 'Kilometers (km)', 'km', 1000, 6, [0.1, 0.5, 1, 5, 10], 'astro', null],
  'parsecs-to-light-years': ['Parsecs (pc)', 'pc', 30856775814913670, 'Light-years (ly)', 'ly', 9460730472580800, 6, [1, 5, 10, 25, 100], 'astro', null],
  'fathoms-to-feet': ['Fathoms (ftm)', 'ftm', 1.8288, 'Feet (ft)', 'ft', 0.3048, 6, [1, 5, 10, 25, 100], 'length', null],
  'furlongs-to-miles': ['Furlongs (fur)', 'fur', 201.168, 'Miles (mi)', 'mi', 1609.344, 6, [1, 5, 10, 25, 100], 'length', null],
  'hands-to-inches': ['Hands (hh)', 'hh', 0.1016, 'Inches (in)', 'in', 0.0254, 6, [1, 5, 10, 25, 100], 'length', null],
  'mil-to-mm': ['Mils (thou)', 'mil', 0.0000254, 'Millimeters (mm)', 'mm', 0.001, 6, [10, 25, 50, 100, 500], 'length', null],
  'grams-to-kg': ['Grams (g)', 'g', 0.001, 'Kilograms (kg)', 'kg', 1, 6, [10, 100, 500, 1000, 5000], 'mass', 'kg-to-grams'],
  'kg-to-grams': ['Kilograms (kg)', 'kg', 1, 'Grams (g)', 'g', 0.001, 6, [0.1, 0.5, 1, 5, 10], 'mass', 'grams-to-kg'],
  'mg-to-grams': ['Milligrams (mg)', 'mg', 0.000001, 'Grams (g)', 'g', 0.001, 6, [10, 100, 500, 1000, 5000], 'mass', 'grams-to-mg'],
  'grams-to-mg': ['Grams (g)', 'g', 0.001, 'Milligrams (mg)', 'mg', 0.000001, 6, [0.1, 0.5, 1, 5, 10], 'mass', 'mg-to-grams'],
  'ug-to-mg': ['Micrograms (µg)', 'µg', 1e-9, 'Milligrams (mg)', 'mg', 0.000001, 6, [10, 100, 500, 1000, 5000], 'mass', null],
  'kg-to-stone': ['Kilograms (kg)', 'kg', 1, 'Stone (st)', 'st', 6.35029318, 6, [50, 60, 70, 80, 100], 'mass', 'stone-to-kg'],
  'stone-to-kg': ['Stone (st)', 'st', 6.35029318, 'Kilograms (kg)', 'kg', 1, 6, [1, 8, 10, 12, 15], 'mass', 'kg-to-stone'],
  'lbs-to-stone': ['Pounds (lb)', 'lb', 0.45359237, 'Stone (st)', 'st', 6.35029318, 6, [14, 70, 140, 168, 210], 'mass', 'stone-to-lbs'],
  'stone-to-lbs': ['Stone (st)', 'st', 6.35029318, 'Pounds (lb)', 'lb', 0.45359237, 6, [1, 5, 10, 12, 15], 'mass', 'lbs-to-stone'],
  'lbs-to-oz': ['Pounds (lb)', 'lb', 0.45359237, 'Ounces (oz)', 'oz', 0.028349523125, 6, [0.5, 1, 2, 5, 10], 'mass', 'oz-to-lbs'],
  'oz-to-lbs': ['Ounces (oz)', 'oz', 0.028349523125, 'Pounds (lb)', 'lb', 0.45359237, 6, [4, 8, 16, 24, 32], 'mass', 'lbs-to-oz'],
  'kg-to-oz': ['Kilograms (kg)', 'kg', 1, 'Ounces (oz)', 'oz', 0.028349523125, 6, [1, 2, 5, 10, 25], 'mass', 'oz-to-kg'],
  'oz-to-kg': ['Ounces (oz)', 'oz', 0.028349523125, 'Kilograms (kg)', 'kg', 1, 6, [10, 25, 50, 100, 500], 'mass', 'kg-to-oz'],
  'tonnes-to-kg': ['Metric tonnes (t)', 't', 1000, 'Kilograms (kg)', 'kg', 1, 6, [0.1, 0.5, 1, 5, 10], 'mass', 'kg-to-tonnes'],
  'kg-to-tonnes': ['Kilograms (kg)', 'kg', 1, 'Metric tonnes (t)', 't', 1000, 6, [10, 100, 500, 1000, 5000], 'mass', 'tonnes-to-kg'],
  'tonnes-to-lbs': ['Metric tonnes (t)', 't', 1000, 'Pounds (lb)', 'lb', 0.45359237, 6, [0.1, 0.5, 1, 5, 10], 'mass', 'lbs-to-tonnes'],
  'lbs-to-tonnes': ['Pounds (lb)', 'lb', 0.45359237, 'Metric tonnes (t)', 't', 1000, 6, [10, 100, 500, 1000, 5000], 'mass', 'tonnes-to-lbs'],
  'us-tons-to-lbs': ['US short tons', 'US ton', 907.18474, 'Pounds (lb)', 'lb', 0.45359237, 6, [0.1, 0.5, 1, 5, 10], 'mass', null],
  'us-tons-to-tonnes': ['US short tons', 'US ton', 907.18474, 'Metric tonnes (t)', 't', 1000, 6, [1, 5, 10, 25, 100], 'mass', null],
  'uk-tons-to-tonnes': ['UK long tons', 'UK ton', 1016.0469088, 'Metric tonnes (t)', 't', 1000, 6, [1, 5, 10, 25, 100], 'mass', null],
  'carats-to-grams': ['Carats (ct)', 'ct', 0.0002, 'Grams (g)', 'g', 0.001, 6, [1, 5, 10, 25, 100], 'mass', 'grams-to-carats'],
  'grams-to-carats': ['Grams (g)', 'g', 0.001, 'Carats (ct)', 'ct', 0.0002, 6, [1, 5, 10, 25, 100], 'mass', 'carats-to-grams'],
  'troy-oz-to-grams': ['Troy ounces (ozt)', 'ozt', 0.0311034768, 'Grams (g)', 'g', 0.001, 6, [1, 2, 5, 10, 25], 'mass', 'grams-to-troy-oz'],
  'grams-to-troy-oz': ['Grams (g)', 'g', 0.001, 'Troy ounces (ozt)', 'ozt', 0.0311034768, 6, [10, 25, 50, 100, 500], 'mass', 'troy-oz-to-grams'],
  'grains-to-grams': ['Grains (gr)', 'gr', 0.00006479891, 'Grams (g)', 'g', 0.001, 6, [1, 5, 10, 25, 100], 'mass', null],
  'ml-to-liters': ['Milliliters (mL)', 'mL', 0.001, 'Liters (L)', 'L', 1, 6, [10, 100, 500, 1000, 5000], 'volume', 'liters-to-ml'],
  'liters-to-ml': ['Liters (L)', 'L', 1, 'Milliliters (mL)', 'mL', 0.001, 6, [0.1, 0.5, 1, 5, 10], 'volume', 'ml-to-liters'],
  'ml-to-floz': ['Milliliters (mL)', 'mL', 0.001, 'US fluid oz', 'fl oz', 0.0295735295625, 6, [10, 25, 50, 100, 500], 'volume', 'floz-to-ml'],
  'floz-to-ml': ['US fluid oz', 'fl oz', 0.0295735295625, 'Milliliters (mL)', 'mL', 0.001, 6, [1, 2, 5, 10, 25], 'volume', 'ml-to-floz'],
  'ml-to-cups': ['Milliliters (mL)', 'mL', 0.001, 'US cups', 'cup', 0.2365882365, 6, [50, 100, 250, 500, 1000], 'cooking', 'cups-to-ml'],
  'cups-to-floz': ['US cups', 'cup', 0.2365882365, 'US fluid oz', 'fl oz', 0.0295735295625, 6, [1, 5, 10, 25, 100], 'cooking', 'floz-to-cups'],
  'floz-to-cups': ['US fluid oz', 'fl oz', 0.0295735295625, 'US cups', 'cup', 0.2365882365, 6, [1, 5, 10, 25, 100], 'cooking', 'cups-to-floz'],
  'pints-to-liters': ['US pints (pt)', 'pt', 0.473176473, 'Liters (L)', 'L', 1, 6, [1, 5, 10, 25, 100], 'volume', 'liters-to-pints'],
  'liters-to-pints': ['Liters (L)', 'L', 1, 'US pints (pt)', 'pt', 0.473176473, 6, [1, 5, 10, 25, 100], 'volume', 'pints-to-liters'],
  'quarts-to-liters': ['US quarts (qt)', 'qt', 0.946352946, 'Liters (L)', 'L', 1, 6, [1, 5, 10, 25, 100], 'volume', 'liters-to-quarts'],
  'liters-to-quarts': ['Liters (L)', 'L', 1, 'US quarts (qt)', 'qt', 0.946352946, 6, [1, 5, 10, 25, 100], 'volume', 'quarts-to-liters'],
  'pints-to-cups': ['US pints (pt)', 'pt', 0.473176473, 'US cups', 'cup', 0.2365882365, 6, [1, 5, 10, 25, 100], 'cooking', null],
  'quarts-to-cups': ['US quarts (qt)', 'qt', 0.946352946, 'US cups', 'cup', 0.2365882365, 6, [1, 5, 10, 25, 100], 'cooking', null],
  'gallons-to-quarts': ['US gallons (gal)', 'gal', 3.785411784, 'US quarts (qt)', 'qt', 0.946352946, 6, [1, 5, 10, 25, 100], 'volume', null],
  'gallons-to-pints': ['US gallons (gal)', 'gal', 3.785411784, 'US pints (pt)', 'pt', 0.473176473, 6, [1, 5, 10, 25, 100], 'volume', null],
  'tbsp-to-ml': ['US tablespoons', 'tbsp', 0.01478676478125, 'Milliliters (mL)', 'mL', 0.001, 6, [1, 2, 3, 4, 8], 'cooking', 'ml-to-tbsp'],
  'ml-to-tbsp': ['Milliliters (mL)', 'mL', 0.001, 'US tablespoons', 'tbsp', 0.01478676478125, 6, [5, 15, 30, 60, 120], 'cooking', 'tbsp-to-ml'],
  'tsp-to-ml': ['US teaspoons', 'tsp', 0.00492892159375, 'Milliliters (mL)', 'mL', 0.001, 6, [0.5, 1, 2, 3, 6], 'cooking', 'ml-to-tsp'],
  'ml-to-tsp': ['Milliliters (mL)', 'mL', 0.001, 'US teaspoons', 'tsp', 0.00492892159375, 6, [5, 10, 15, 30, 50], 'cooking', 'tsp-to-ml'],
  'cubic-m-to-liters': ['Cubic meters (m³)', 'm³', 1000, 'Liters (L)', 'L', 1, 6, [0.1, 0.5, 1, 5, 10], 'volume', null],
  'sqft-to-sqm': ['Square feet (ft²)', 'ft²', 0.09290304, 'Square meters (m²)', 'm²', 1, 6, [100, 500, 1000, 1500, 2500], 'area', 'sqm-to-sqft'],
  'hectares-to-acres': ['Hectares (ha)', 'ha', 10000, 'Acres', 'acres', 4046.8564224, 6, [1, 2, 5, 10, 50], 'area', 'acres-to-hectares'],
  'sqft-to-acres': ['Square feet (ft²)', 'ft²', 0.09290304, 'Acres', 'acres', 4046.8564224, 6, [1000, 5000, 10000, 43560, 100000], 'area', 'acres-to-sqft'],
  'acres-to-sqft': ['Acres', 'acres', 4046.8564224, 'Square feet (ft²)', 'ft²', 0.09290304, 6, [0.25, 0.5, 1, 2, 5], 'area', 'sqft-to-acres'],
  'bar-to-psi': ['Bar', 'bar', 100000, 'PSI', 'psi', 6894.757293168361, 6, [1, 2, 2.5, 5, 10], 'pressure', 'psi-to-bar'],
  'atm-to-psi': ['Atmospheres (atm)', 'atm', 101325, 'PSI', 'psi', 6894.757293168361, 6, [0.5, 1, 2, 5, 10], 'pressure', null],
  'kpa-to-psi': ['Kilopascals (kPa)', 'kPa', 1000, 'PSI', 'psi', 6894.757293168361, 6, [50, 100, 200, 250, 500], 'pressure', 'psi-to-kpa'],
  'newtons-to-lbf': ['Newtons (N)', 'N', 1, 'Pounds-force (lbf)', 'lbf', 4.4482216152605, 6, [1, 5, 10, 25, 100], 'force', 'lbf-to-newtons'],
  'lbf-to-newtons': ['Pounds-force (lbf)', 'lbf', 4.4482216152605, 'Newtons (N)', 'N', 1, 6, [1, 5, 10, 25, 100], 'force', 'newtons-to-lbf'],
  'kcal-to-kj': ['Kilocalories (kcal)', 'kcal', 4184, 'Kilojoules (kJ)', 'kJ', 1000, 6, [100, 250, 500, 1000, 2000], 'energy', 'kj-to-kcal'],
  'kj-to-kcal': ['Kilojoules (kJ)', 'kJ', 1000, 'Kilocalories (kcal)', 'kcal', 4184, 6, [100, 418.4, 1000, 2000, 8400], 'energy', 'kcal-to-kj'],
  'bytes-to-kb': ['Bytes (B)', 'B', 1, 'Kilobytes (KB)', 'KB', 1000, 6, [500, 1000, 4096, 10000, 100000], 'data-si', null],
  'kb-to-mb': ['Kilobytes (KB)', 'KB', 1000, 'Megabytes (MB)', 'MB', 1000000, 6, [100, 500, 1000, 2500, 10000], 'data-si', 'mb-to-kb'],
  'mb-to-gb': ['Megabytes (MB)', 'MB', 1000000, 'Gigabytes (GB)', 'GB', 1000000000, 6, [100, 500, 1000, 2000, 5000], 'data-si', 'gb-to-mb'],
  'gb-to-tb': ['Gigabytes (GB)', 'GB', 1000000000, 'Terabytes (TB)', 'TB', 1000000000000, 6, [100, 250, 500, 1000, 2000], 'data-si', 'tb-to-gb'],
  'tb-to-gb': ['Terabytes (TB)', 'TB', 1000000000000, 'Gigabytes (GB)', 'GB', 1000000000, 6, [0.5, 1, 2, 4, 10], 'data-si', 'gb-to-tb'],
  'gb-to-mb': ['Gigabytes (GB)', 'GB', 1000000000, 'Megabytes (MB)', 'MB', 1000000, 6, [0.5, 1, 2, 8, 16], 'data-si', 'mb-to-gb'],
  'mb-to-kb': ['Megabytes (MB)', 'MB', 1000000, 'Kilobytes (KB)', 'KB', 1000, 6, [0.5, 1, 5, 10, 100], 'data-si', 'kb-to-mb'],
  'kib-to-mib': ['Kibibytes (KiB)', 'KiB', 1024, 'Mebibytes (MiB)', 'MiB', 1048576, 6, [256, 512, 1024, 2048, 4096], 'data-iec', null],
  'mib-to-gib': ['Mebibytes (MiB)', 'MiB', 1048576, 'Gibibytes (GiB)', 'GiB', 1073741824, 6, [256, 512, 1024, 2048, 4096], 'data-iec', null],
  'gib-to-tib': ['Gibibytes (GiB)', 'GiB', 1073741824, 'Tebibytes (TiB)', 'TiB', 1099511627776, 6, [256, 512, 1024, 2048, 4096], 'data-iec', null],
  'bits-to-bytes': ['Bits (b)', 'b', 0.125, 'Bytes (B)', 'B', 1, 6, [8, 16, 64, 512, 1024], 'data-si', 'bytes-to-bits'],
  'bytes-to-bits': ['Bytes (B)', 'B', 1, 'Bits (b)', 'b', 0.125, 6, [1, 8, 32, 64, 256], 'data-si', 'bits-to-bytes'],
  'kbps-to-mbps': ['Kilobits/sec (kbps)', 'kbps', 1000, 'Megabits/sec (Mbps)', 'Mbps', 1000000, 6, [256, 500, 1000, 5000, 10000], 'bitrate', null],
  'mbps-to-gbps': ['Megabits/sec (Mbps)', 'Mbps', 1000000, 'Gigabits/sec (Gbps)', 'Gbps', 1000000000, 6, [100, 250, 500, 1000, 2500], 'bitrate', 'gbps-to-mbps'],
  'gbps-to-mbps': ['Gigabits/sec (Gbps)', 'Gbps', 1000000000, 'Megabits/sec (Mbps)', 'Mbps', 1000000, 6, [0.5, 1, 2.5, 10, 40], 'bitrate', 'mbps-to-gbps'],
  'mbps-to-mbs': ['Megabits/sec (Mbps)', 'Mbps', 1000000, 'Megabytes/sec (MB/s)', 'MB/s', 8000000, 6, [10, 50, 100, 500, 1000], 'bitrate', 'mbs-to-mbps'],
  'mbs-to-mbps': ['Megabytes/sec (MB/s)', 'MB/s', 8000000, 'Megabits/sec (Mbps)', 'Mbps', 1000000, 6, [1, 5, 10, 50, 125], 'bitrate', 'mbps-to-mbs'],
  'kbps-to-kbs': ['Kilobits/sec (kbps)', 'kbps', 1000, 'Kilobytes/sec (KB/s)', 'KB/s', 8000, 6, [64, 128, 512, 1000, 8000], 'bitrate', null],
  'ms-to-kmh': ['Meters/sec (m/s)', 'm/s', 1, 'Kilometers/hr (km/h)', 'km/h', 0.2777777777777778, 6, [1, 5, 10, 25, 30], 'speed', 'kmh-to-ms'],
  'kmh-to-ms': ['Kilometers/hr (km/h)', 'km/h', 0.2777777777777778, 'Meters/sec (m/s)', 'm/s', 1, 6, [10, 36, 50, 100, 120], 'speed', 'ms-to-kmh'],
  'ms-to-mph': ['Meters/sec (m/s)', 'm/s', 1, 'Miles/hr (mph)', 'mph', 0.44704, 6, [1, 5, 10, 20, 30], 'speed', 'mph-to-ms'],
  'mph-to-ms': ['Miles/hr (mph)', 'mph', 0.44704, 'Meters/sec (m/s)', 'm/s', 1, 6, [10, 30, 50, 60, 100], 'speed', 'ms-to-mph'],
  'fps-to-mph': ['Feet/sec (ft/s)', 'ft/s', 0.3048, 'Miles/hr (mph)', 'mph', 0.44704, 6, [1, 5, 10, 25, 100], 'speed', 'mph-to-fps'],
  'mph-to-fps': ['Miles/hr (mph)', 'mph', 0.44704, 'Feet/sec (ft/s)', 'ft/s', 0.3048, 6, [1, 5, 10, 25, 100], 'speed', 'fps-to-mph'],
  'knots-to-kmh': ['Knots (kn)', 'kn', 0.5144444444444445, 'Kilometers/hr (km/h)', 'km/h', 0.2777777777777778, 6, [5, 10, 20, 50, 100], 'speed', 'kmh-to-knots'],
  'kmh-to-knots': ['Kilometers/hr (km/h)', 'km/h', 0.2777777777777778, 'Knots (kn)', 'kn', 0.5144444444444445, 6, [10, 20, 50, 100, 200], 'speed', 'knots-to-kmh'],
  'mach-to-kmh': ['Mach (ISA sea lvl)', 'Mach', 340.29, 'Kilometers/hr (km/h)', 'km/h', 0.2777777777777778, 6, [0.5, 0.85, 1, 2, 3], 'speed', null],
  'mach-to-mph': ['Mach (ISA sea lvl)', 'Mach', 340.29, 'Miles/hr (mph)', 'mph', 0.44704, 6, [0.5, 0.85, 1, 2, 3], 'speed', null],
  'rpm-to-rads': ['RPM (rev/min)', 'RPM', 0.016666666666666666, 'Radians/sec (rad/s)', 'rad/s', 0.15915494309189535, 6, [60, 300, 1000, 1800, 3600], 'angular-vel', 'rads-to-rpm'],
  'rads-to-rpm': ['Radians/sec (rad/s)', 'rad/s', 0.15915494309189535, 'RPM (rev/min)', 'RPM', 0.016666666666666666, 6, [1, 10, 50, 100, 314.16], 'angular-vel', 'rpm-to-rads'],
  'rpm-to-hz': ['RPM (rev/min)', 'RPM', 0.016666666666666666, 'Hertz (Hz)', 'Hz', 1, 6, [60, 300, 1200, 1800, 3600], 'angular-vel', 'hz-to-rpm'],
  'hz-to-rpm': ['Hertz (Hz)', 'Hz', 1, 'RPM (rev/min)', 'RPM', 0.016666666666666666, 6, [1, 10, 50, 60, 100], 'angular-vel', 'rpm-to-hz'],
  'gforce-to-ms2': ['Standard g-force (g)', 'g', 9.80665, 'Meters/sec² (m/s²)', 'm/s²', 1, 6, [0.5, 1, 2, 5, 9], 'accel', 'ms2-to-gforce'],
  'ms2-to-gforce': ['Meters/sec² (m/s²)', 'm/s²', 1, 'Standard g-force (g)', 'g', 9.80665, 6, [1, 4.9, 9.80665, 19.6133, 50], 'accel', 'gforce-to-ms2'],
  'lpm-to-gpm': ['Liters/min (L/min)', 'L/min', 0.016666666666666666, 'US gal/min (GPM)', 'GPM', 0.06309019639999999, 6, [1, 5, 10, 25, 100], 'flow', 'gpm-to-lpm'],
  'gpm-to-lpm': ['US gal/min (GPM)', 'GPM', 0.06309019639999999, 'Liters/min (L/min)', 'L/min', 0.016666666666666666, 6, [1, 5, 10, 25, 100], 'flow', 'lpm-to-gpm'],
  'cfm-to-m3h': ['Cubic ft/min (CFM)', 'CFM', 0.47194744320000004, 'Cubic m/hr (m³/h)', 'm³/h', 0.2777777777777778, 6, [1, 5, 10, 25, 100], 'flow', 'm3h-to-cfm'],
  'm3h-to-cfm': ['Cubic m/hr (m³/h)', 'm³/h', 0.2777777777777778, 'Cubic ft/min (CFM)', 'CFM', 0.47194744320000004, 6, [1, 5, 10, 25, 100], 'flow', 'cfm-to-m3h'],
  'joules-to-cal': ['Joules (J)', 'J', 1, 'Calories (cal)', 'cal', 4.184, 6, [1, 4.184, 10, 100, 1000], 'energy', 'cal-to-joules'],
  'cal-to-joules': ['Calories (cal)', 'cal', 4.184, 'Joules (J)', 'J', 1, 6, [1, 10, 100, 500, 1000], 'energy', 'joules-to-cal'],
  'wh-to-joules': ['Watt-hours (Wh)', 'Wh', 3600, 'Joules (J)', 'J', 1, 6, [1, 5, 10, 50, 100], 'energy', 'joules-to-wh'],
  'joules-to-wh': ['Joules (J)', 'J', 1, 'Watt-hours (Wh)', 'Wh', 3600, 6, [360, 1000, 3600, 10000, 36000], 'energy', 'wh-to-joules'],
  'btu-to-kwh': ['BTU (IT)', 'BTU', 1055.05585262, 'Kilowatt-hours (kWh)', 'kWh', 3600000, 6, [1000, 3412, 10000, 12000, 50000], 'energy', 'kwh-to-btu'],
  'kwh-to-btu': ['Kilowatt-hours (kWh)', 'kWh', 3600000, 'BTU (IT)', 'BTU', 1055.05585262, 6, [1, 5, 10, 50, 100], 'energy', 'btu-to-kwh'],
  'btu-to-joules': ['BTU (IT)', 'BTU', 1055.05585262, 'Joules (J)', 'J', 1, 6, [1, 10, 100, 1000, 12000], 'energy', null],
  'ev-to-joules': ['Electronvolts (eV)', 'eV', 1.602176634e-19, 'Joules (J)', 'J', 1, 6, [1, 10, 100, 1000, 1000000], 'energy', 'joules-to-ev'],
  'joules-to-ev': ['Joules (J)', 'J', 1, 'Electronvolts (eV)', 'eV', 1.602176634e-19, 6, [1e-19, 1e-18, 1e-16, 1e-12, 1], 'energy', 'ev-to-joules'],
  'hp-to-watts': ['Horsepower (hp)', 'hp', 745.6998715822702, 'Watts (W)', 'W', 1, 6, [0.5, 1, 2, 5, 10], 'power', 'watts-to-hp'],
  'kw-to-hp': ['Kilowatts (kW)', 'kW', 1000, 'Horsepower (hp)', 'hp', 745.6998715822702, 6, [1, 5, 10, 50, 100], 'power', 'hp-to-kw'],
  'hp-to-kw': ['Horsepower (hp)', 'hp', 745.6998715822702, 'Kilowatts (kW)', 'kW', 1000, 6, [1, 10, 50, 100, 200], 'power', 'kw-to-hp'],
  'nm-to-ftlb': ['Newton-meters (N·m)', 'N·m', 1, 'Foot-pounds (ft·lb)', 'ft·lb', 1.3558179483314003, 6, [1, 5, 10, 25, 100], 'torque', 'ftlb-to-nm'],
  'ftlb-to-nm': ['Foot-pounds (ft·lb)', 'ft·lb', 1.3558179483314003, 'Newton-meters (N·m)', 'N·m', 1, 6, [1, 5, 10, 25, 100], 'torque', 'nm-to-ftlb'],
  'nm-to-inlb': ['Newton-meters (N·m)', 'N·m', 1, 'Inch-pounds (in·lb)', 'in·lb', 0.1129848290276167, 6, [1, 5, 10, 25, 100], 'torque', 'inlb-to-nm'],
  'inlb-to-nm': ['Inch-pounds (in·lb)', 'in·lb', 0.1129848290276167, 'Newton-meters (N·m)', 'N·m', 1, 6, [1, 5, 10, 25, 100], 'torque', 'nm-to-inlb'],
  'psi-to-kpa': ['PSI', 'psi', 6894.757293168361, 'Kilopascals (kPa)', 'kPa', 1000, 6, [15, 30, 35, 50, 100], 'pressure', 'kpa-to-psi'],
  'bar-to-kpa': ['Bar', 'bar', 100000, 'Kilopascals (kPa)', 'kPa', 1000, 6, [0.5, 1, 2, 5, 10], 'pressure', null],
  'mmhg-to-kpa': ['mmHg', 'mmHg', 133.32236842105263, 'Kilopascals (kPa)', 'kPa', 1000, 6, [80, 120, 380, 760, 1000], 'pressure', null],
  'torr-to-atm': ['Torr', 'Torr', 133.32236842105263, 'Atmospheres (atm)', 'atm', 101325, 6, [100, 380, 760, 1520, 2000], 'pressure', null],
  'sqin-to-sqcm': ['Square inches (in²)', 'in²', 0.00064516, 'Square cm (cm²)', 'cm²', 0.0001, 6, [1, 5, 10, 25, 100], 'area', 'sqcm-to-sqin'],
  'sqcm-to-sqin': ['Square cm (cm²)', 'cm²', 0.0001, 'Square inches (in²)', 'in²', 0.00064516, 6, [1, 5, 10, 25, 100], 'area', 'sqin-to-sqcm'],
  'sqft-to-sqyd': ['Square feet (ft²)', 'ft²', 0.09290304, 'Square yards (yd²)', 'yd²', 0.83612736, 6, [1, 5, 10, 25, 100], 'area', 'sqyd-to-sqft'],
  'sqyd-to-sqft': ['Square yards (yd²)', 'yd²', 0.83612736, 'Square feet (ft²)', 'ft²', 0.09290304, 6, [1, 5, 10, 25, 100], 'area', 'sqft-to-sqyd'],
  'sqkm-to-sqmi': ['Square km (km²)', 'km²', 1000000, 'Square miles (mi²)', 'mi²', 2589988.110336, 6, [1, 5, 10, 25, 100], 'area', 'sqmi-to-sqkm'],
  'sqmi-to-sqkm': ['Square miles (mi²)', 'mi²', 2589988.110336, 'Square km (km²)', 'km²', 1000000, 6, [1, 5, 10, 25, 100], 'area', 'sqkm-to-sqmi'],
  'sqkm-to-hectares': ['Square km (km²)', 'km²', 1000000, 'Hectares (ha)', 'ha', 10000, 6, [1, 2, 5, 10, 25], 'area', null],
  'sqmi-to-acres': ['Square miles (mi²)', 'mi²', 2589988.110336, 'Acres', 'acres', 4046.8564224, 6, [0.1, 0.5, 1, 5, 10], 'area', null],
  'cc-to-ml': ['Cubic cm (cc)', 'cc', 0.001, 'Milliliters (mL)', 'mL', 0.001, 6, [1, 5, 50, 250, 1000], 'volume', null],
  'cc-to-cuin': ['Cubic cm (cc)', 'cc', 0.001, 'Cubic inches (in³)', 'in³', 0.016387064, 6, [50, 500, 1000, 2000, 5000], 'volume', 'cuin-to-cc'],
  'cuin-to-cc': ['Cubic inches (in³)', 'in³', 0.016387064, 'Cubic cm (cc)', 'cc', 0.001, 6, [1, 10, 100, 350, 454], 'volume', 'cc-to-cuin'],
  'cuft-to-liters': ['Cubic feet (ft³)', 'ft³', 28.316846592, 'Liters (L)', 'L', 1, 6, [1, 2, 5, 10, 25], 'volume', 'liters-to-cuft'],
  'liters-to-cuft': ['Liters (L)', 'L', 1, 'Cubic feet (ft³)', 'ft³', 28.316846592, 6, [10, 25, 50, 100, 500], 'volume', 'cuft-to-liters'],
  'cuft-to-cum': ['Cubic feet (ft³)', 'ft³', 28.316846592, 'Cubic meters (m³)', 'm³', 1000, 6, [10, 25, 50, 100, 500], 'volume', 'cum-to-cuft'],
  'cum-to-cuft': ['Cubic meters (m³)', 'm³', 1000, 'Cubic feet (ft³)', 'ft³', 28.316846592, 6, [1, 2, 5, 10, 25], 'volume', 'cuft-to-cum'],
  'cuyd-to-cum': ['Cubic yards (yd³)', 'yd³', 764.554857984, 'Cubic meters (m³)', 'm³', 1000, 6, [1, 5, 10, 25, 100], 'volume', 'cum-to-cuyd'],
  'cum-to-cuyd': ['Cubic meters (m³)', 'm³', 1000, 'Cubic yards (yd³)', 'yd³', 764.554857984, 6, [1, 5, 10, 25, 100], 'volume', 'cuyd-to-cum'],
  'imp-gal-to-liters': ['UK imperial gal', 'UK gal', 4.54609, 'Liters (L)', 'L', 1, 6, [1, 5, 10, 25, 100], 'volume', 'liters-to-imp-gal'],
  'liters-to-imp-gal': ['Liters (L)', 'L', 1, 'UK imperial gal', 'UK gal', 4.54609, 6, [1, 5, 10, 25, 100], 'volume', 'imp-gal-to-liters'],
  'us-gal-to-imp-gal': ['US gallons', 'US gal', 3.785411784, 'UK imperial gal', 'UK gal', 4.54609, 6, [1, 5, 10, 25, 100], 'volume', null],
  'deg-to-rad': ['Degrees (°)', '°', 1, 'Radians (rad)', 'rad', 57.29577951308232, 6, [30, 45, 90, 180, 360], 'angle', 'rad-to-deg'],
  'rad-to-deg': ['Radians (rad)', 'rad', 57.29577951308232, 'Degrees (°)', '°', 1, 6, [0.5, 1, 1.570796, 3.141593, 6.283185], 'angle', 'deg-to-rad'],
  'deg-to-grad': ['Degrees (°)', '°', 1, 'Gradians (gon)', 'gon', 0.9, 6, [30, 45, 90, 180, 360], 'angle', 'grad-to-deg'],
  'grad-to-deg': ['Gradians (gon)', 'gon', 0.9, 'Degrees (°)', '°', 1, 6, [25, 50, 100, 200, 400], 'angle', 'deg-to-grad'],
  'pt-to-px': ['Points (pt)', 'pt', 1.3333333333333333, 'CSS pixels (px)', 'px', 1, 6, [8, 10, 12, 16, 24], 'typography', 'px-to-pt'],
  'px-to-pt': ['CSS pixels (px)', 'px', 1, 'Points (pt)', 'pt', 1.3333333333333333, 6, [12, 14, 16, 20, 24], 'typography', 'pt-to-px']
};

// All 19 custom *-to-* converters in tools/converters/ (including preserved Kelvin guides).
const CUSTOM_CONVERTERS = {
  'kg-to-lbs': {
    sections: [
      {
        heading: 'How to convert kilograms to pounds',
        answer: 'Divide kilograms by 0.45359237 (equivalently, multiply by 2.20462262) to get international avoirdupois pounds (1 lb = 0.45359237 kg exactly). For example, 70 kg equals 154.323584 lb, or 154 lb 5.18 oz.',
        table: {
          headers: ['Kilograms (kg)', 'Pounds (lb)'],
          rows: [
            ['1 kg', '2.204623 lb'],
            ['5 kg', '11.023113 lb'],
            ['10 kg', '22.046226 lb'],
            ['50 kg', '110.231131 lb'],
            ['70 kg', '154.323584 lb']
          ]
        }
      },
      {
        heading: 'When to use Kilograms to pounds',
        answer: 'Use this converter for body weight, luggage allowances, gym plates and international shipping labels, including instant stone-and-pounds and pounds-and-ounces readouts. Everything computes locally offline; use Pounds to kilograms for the reverse direction.',
        links: [
          { id: 'lbs-to-kg', label: 'Pounds to kilograms' },
          { id: 'units', label: 'All-in-one unit converter' }
        ]
      }
    ]
  },
  'cm-to-inches': {
    sections: [
      {
        heading: 'How to convert centimeters to inches',
        answer: 'Divide centimeters by 2.54 to convert to international inches (1 in = 2.54 cm exactly). For example, 175 cm equals 68.897638 in, or 5 ft 8.9 in.',
        table: {
          headers: ['Centimeters (cm)', 'Inches (in)'],
          rows: [
            ['1 cm', '0.393701 in'],
            ['10 cm', '3.937008 in'],
            ['30 cm', '11.811024 in'],
            ['100 cm', '39.370079 in'],
            ['175 cm', '68.897638 in']
          ]
        }
      },
      {
        heading: 'When to use Centimeters to inches',
        answer: 'Ideal for personal height, clothing sizes, luggage limits and screen diagonals, with automatic feet-and-inches formatting alongside decimal inches. All calculations run offline; switch to Inches to centimeters to convert back.',
        links: [
          { id: 'inches-to-cm', label: 'Inches to centimeters' },
          { id: 'units', label: 'All-in-one unit converter' }
        ]
      }
    ]
  },
  'km-to-miles': {
    sections: [
      {
        heading: 'How to convert kilometers to miles',
        answer: 'Divide kilometers by 1.609344 (or multiply by 0.62137119) to convert to statute miles (1 mi = 1.609344 km exactly). For example, a 10 km run equals 6.213712 mi and a 42.195 km marathon equals 26.218757 mi.',
        table: {
          headers: ['Kilometers (km)', 'Miles (mi)'],
          rows: [
            ['1 km', '0.621371 mi'],
            ['5 km', '3.106856 mi'],
            ['10 km', '6.213712 mi'],
            ['42.195 km', '26.218757 mi'],
            ['100 km', '62.137119 mi']
          ]
        }
      },
      {
        heading: 'When to use Kilometers to miles',
        answer: 'Useful for road-trip planning, running race distances and vehicle odometers, while also showing nautical miles (1 nmi = 1.852 km) for aviation and marine work. Runs locally offline; use Miles to kilometers to convert in reverse.',
        links: [
          { id: 'miles-to-km', label: 'Miles to kilometers' },
          { id: 'units', label: 'All-in-one unit converter' }
        ]
      }
    ]
  },
  'liters-to-gallons': {
    sections: [
      {
        heading: 'How to convert liters to gallons',
        answer: 'Divide liters by 3.785411784 for US liquid gallons, or divide by 4.54609 for UK imperial gallons. For example, 10 L equals 2.641721 US gal (or 2.199692 UK imperial gal).',
        table: {
          headers: ['Liters (L)', 'US gallons (US gal)'],
          rows: [
            ['1 L', '0.264172 US gal'],
            ['2 L', '0.528344 US gal'],
            ['5 L', '1.32086 US gal'],
            ['10 L', '2.641721 US gal'],
            ['20 L', '5.283441 US gal']
          ]
        }
      },
      {
        heading: 'When to use Liters to gallons',
        answer: 'Because a UK imperial gallon is roughly 20% larger than a US liquid gallon, this converter displays both alongside milliliters and fluid ounces so fuel, aquarium and container calculations never mix standards. Runs offline; use Gallons to liters for the reverse conversion.',
        links: [
          { id: 'gallons-to-liters', label: 'Gallons to liters' },
          { id: 'units', label: 'All-in-one unit converter' }
        ]
      }
    ]
  },
  'celsius-to-fahrenheit': {
    sections: [
      {
        heading: 'How to convert Celsius to Fahrenheit',
        answer: 'Multiply the Celsius temperature by 1.8 (9/5) and add 32: °F = (°C × 9/5) + 32. Freezing water (0 °C) equals 32 °F, body temperature (37 °C) equals 98.6 °F, and boiling water (100 °C) equals 212 °F.',
        table: {
          headers: ['Celsius (°C)', 'Fahrenheit (°F)'],
          rows: [
            ['-40 °C', '-40 °F'],
            ['0 °C', '32 °F'],
            ['20 °C', '68 °F'],
            ['37 °C', '98.6 °F'],
            ['100 °C', '212 °F']
          ]
        }
      },
      {
        heading: 'When to use Celsius to Fahrenheit',
        answer: 'Use this converter for weather forecasts, fever thermometers, oven recipes and lab work—it also displays Kelvin and enforces the physical lower bound at absolute zero (-273.15 °C). Runs offline; switch to Fahrenheit to Celsius for the inverse.',
        links: [
          { id: 'fahrenheit-to-celsius', label: 'Fahrenheit to Celsius' },
          { id: 'units', label: 'All-in-one unit converter' }
        ]
      }
    ]
  },
  'fahrenheit-to-celsius': {
    sections: [
      {
        heading: 'How to convert Fahrenheit to Celsius',
        answer: 'Subtract 32 from the Fahrenheit reading and multiply by 5/9 (divide by 1.8): °C = (°F − 32) × 5/9. For example, 68 °F equals 20 °C and 98.6 °F equals 37 °C.',
        table: {
          headers: ['Fahrenheit (°F)', 'Celsius (°C)'],
          rows: [
            ['-40 °F', '-40 °C'],
            ['32 °F', '0 °C'],
            ['68 °F', '20 °C'],
            ['98.6 °F', '37 °C'],
            ['212 °F', '100 °C']
          ]
        }
      },
      {
        heading: 'When to use Fahrenheit to Celsius',
        answer: 'Handy for converting US weather, cooking temperatures and medical readings into metric degrees Celsius, while also reporting Kelvin and validating against absolute zero (-459.67 °F). Runs offline; use Celsius to Fahrenheit to go the other way.',
        links: [
          { id: 'celsius-to-fahrenheit', label: 'Celsius to Fahrenheit' },
          { id: 'units', label: 'All-in-one unit converter' }
        ]
      }
    ]
  },
  'celsius-to-kelvin': {
    sections: [
      {
        heading: 'How to convert Celsius to Kelvin',
        answer: 'Add 273.15 to the Celsius temperature: K = °C + 273.15. Because one kelvin equals the same temperature interval as one degree Celsius, 0 °C equals 273.15 K and 25 °C equals 298.15 K.',
        table: {
          headers: ['Celsius (°C)', 'Kelvin (K)'],
          rows: [
            ['-273.15 °C', '0 K'],
            ['0 °C', '273.15 K'],
            ['20 °C', '293.15 K'],
            ['25 °C', '298.15 K'],
            ['100 °C', '373.15 K']
          ]
        }
      },
      {
        heading: 'When to use Celsius to Kelvin',
        answer: 'Essential for thermodynamics, gas laws, chemistry and LED color-temperature specs where absolute temperature (zero at 0 K, with no degree symbol) is required. Runs offline; use Kelvin to Celsius to convert back.',
        links: [
          { id: 'kelvin-to-celsius', label: 'Kelvin to Celsius' },
          { id: 'units', label: 'All-in-one unit converter' }
        ]
      }
    ]
  },
  'kelvin-to-celsius': {
    sections: [
      {
        heading: 'How to convert Kelvin to Celsius',
        answer: 'Subtract 273.15 from the temperature in kelvins: °C = K − 273.15. A reading of 300 K gives 26.85 °C, and the size of a one-kelvin change equals a one-degree change on the Celsius scale.',
        table: {
          headers: ['Kelvin (K)', 'Celsius (°C)'],
          rows: [
            ['0 K', '-273.15 °C'],
            ['273.15 K', '0 °C'],
            ['293.15 K', '20 °C'],
            ['300 K', '26.85 °C'],
            ['373.15 K', '100 °C']
          ]
        }
      },
      {
        heading: 'When to use Kelvin to Celsius',
        answer: 'Use this converter to translate scientific absolute temperatures into everyday Celsius readings; inputs below 0 K are rejected because negative kelvins are below absolute zero. Runs locally offline; switch to Celsius to Kelvin for the inverse.',
        links: [
          { id: 'celsius-to-kelvin', label: 'Celsius to Kelvin' },
          { id: 'units', label: 'All-in-one unit converter' }
        ]
      }
    ]
  },
  'fahrenheit-to-kelvin': {
    sections: [
      {
        heading: 'How to convert Fahrenheit to Kelvin',
        answer: 'Add 459.67 to the Fahrenheit temperature and divide by 1.8 (equivalently, (°F − 32) × 5/9 + 273.15). At 32 °F the result is 273.15 K, and 77 °F equals 298.15 K.',
        table: {
          headers: ['Fahrenheit (°F)', 'Kelvin (K)'],
          rows: [
            ['-459.67 °F', '0 K'],
            ['32 °F', '273.15 K'],
            ['68 °F', '293.15 K'],
            ['77 °F', '298.15 K'],
            ['212 °F', '373.15 K']
          ]
        }
      },
      {
        heading: 'When to use Fahrenheit to Kelvin',
        answer: 'Helpful when converting US engineering or HVAC measurements directly into absolute SI kelvins for thermodynamic formulas. Everything calculates offline; use Kelvin to Fahrenheit for the reverse conversion.',
        links: [
          { id: 'kelvin-to-fahrenheit', label: 'Kelvin to Fahrenheit' },
          { id: 'units', label: 'All-in-one unit converter' }
        ]
      }
    ]
  },
  'kelvin-to-fahrenheit': {
    sections: [
      {
        heading: 'How to convert Kelvin to Fahrenheit',
        answer: 'Multiply the temperature in kelvins by 1.8, then subtract 459.67: °F = K × 1.8 − 459.67. At 273.15 K the result is 32 °F, and each additional kelvin increases the reading by 1.8 °F.',
        table: {
          headers: ['Kelvin (K)', 'Fahrenheit (°F)'],
          rows: [
            ['0 K', '-459.67 °F'],
            ['273.15 K', '32 °F'],
            ['293.15 K', '68 °F'],
            ['300 K', '80.33 °F'],
            ['373.15 K', '212 °F']
          ]
        }
      },
      {
        heading: 'When to use Kelvin to Fahrenheit',
        answer: 'Use this converter to express physics, chemistry or sensor readings in Fahrenheit while keeping Celsius visible alongside. All calculations run offline in your browser; use Fahrenheit to Kelvin for the reverse direction.',
        links: [
          { id: 'fahrenheit-to-kelvin', label: 'Fahrenheit to Kelvin' },
          { id: 'units', label: 'All-in-one unit converter' }
        ]
      }
    ]
  },
  'px-to-rem': {
    sections: [
      {
        heading: 'How to convert CSS pixels (px) to REM',
        answer: 'Divide pixels by the root HTML font size: rem = px / root_px. Using the standard browser default root size of 16px, 24px equals 1.5rem; pass a custom base like 24 @ 10 to compute against a 10px root.',
        table: {
          headers: ['Pixels (px @ 16px root)', 'REM (rem)'],
          rows: [
            ['12px', '0.75rem'],
            ['14px', '0.875rem'],
            ['16px', '1rem'],
            ['24px', '1.5rem'],
            ['32px', '2rem']
          ]
        }
      },
      {
        heading: 'When to use PX to REM / EM converter',
        answer: 'Using rem units lets typography and spacing scale cleanly when visitors change their browser default font size for accessibility, avoiding cascading multiplication issues that nested em units can cause. Runs locally offline.',
        links: [
          { id: 'css-unit-px-to-rem', label: 'CSS px ↔ rem batch converter' },
          { id: 'px-to-em', label: 'PX to EM converter' }
        ]
      }
    ]
  },
  'em-to-px': {
    sections: [
      {
        heading: 'How to convert CSS EM to pixels (px)',
        answer: 'Multiply the em value by the parent element’s font size in pixels: px = em × parent_px. At the standard 16px base, 1.5em equals 24px (and 18pt); specify another parent size with @, such as 1.5 @ 20.',
        table: {
          headers: ['EM (@ 16px parent)', 'Pixels (px)'],
          rows: [
            ['0.75em', '12px'],
            ['1em', '16px'],
            ['1.25em', '20px'],
            ['1.5em', '24px'],
            ['2em', '32px']
          ]
        }
      },
      {
        heading: 'When to use EM to PX converter',
        answer: 'Unlike rem (which always reads the root html element), em inherits from the nearest parent font size and compounds inside nested components. Use PX to EM converter for the reverse calculation; everything runs offline.',
        links: [
          { id: 'px-to-em', label: 'PX to EM converter' },
          { id: 'px-to-rem', label: 'PX to REM / EM converter' }
        ]
      }
    ]
  },
  'px-to-em': {
    sections: [
      {
        heading: 'How to convert CSS pixels (px) to EM',
        answer: 'Divide pixels by the parent font size: em = px / parent_px. With a 16px parent font size, 24px equals 1.5em (150%); append @ followed by another base size (e.g., 24 @ 18) for nested containers.',
        table: {
          headers: ['Pixels (px @ 16px parent)', 'EM (em)'],
          rows: [
            ['12px', '0.75em'],
            ['14px', '0.875em'],
            ['16px', '1em'],
            ['24px', '1.5em'],
            ['32px', '2em']
          ]
        }
      },
      {
        heading: 'When to use PX to EM converter',
        answer: 'EM works well for padding, button spacing and icon alignment that should scale proportionally with a specific component’s own text size. Switch to EM to PX converter for the reverse direction; runs offline.',
        links: [
          { id: 'em-to-px', label: 'EM to PX converter' },
          { id: 'px-to-rem', label: 'PX to REM / EM converter' }
        ]
      }
    ]
  },
  'mm-to-px-print': {
    sections: [
      {
        heading: 'How to convert millimeters to print pixels',
        answer: 'Divide millimeters by 25.4 to get inches, then multiply by your print resolution in DPI: px = (mm / 25.4) × DPI. At standard 300 DPI print resolution, an A4 width of 210 mm requires 2480 px (exact 2480.31 px).',
        table: {
          headers: ['Millimeters (mm @ 300 DPI)', 'Print pixels (px)'],
          rows: [
            ['25.4 mm', '300 px'],
            ['100 mm', '1181 px'],
            ['148 mm', '1748 px'],
            ['210 mm', '2480 px'],
            ['297 mm', '3508 px']
          ]
        }
      },
      {
        heading: 'When to use Millimeters to print pixels',
        answer: 'Use this converter when preparing ISO paper layouts (A4, A5, business cards) for 300 DPI commercial printing or comparing against CSS 96 DPI screen pixels. Append @ followed by any custom DPI; runs offline.',
        links: [
          { id: 'in-to-px-print', label: 'Inches to print pixels' },
          { id: 'dpi-ppi', label: 'DPI / PPI calculator' }
        ]
      }
    ]
  },
  'in-to-px-print': {
    sections: [
      {
        heading: 'How to convert inches to print pixels',
        answer: 'Multiply physical inches by the print resolution in dots per inch: px = inches × DPI. At standard 300 DPI, an 8.5 × 11 in US Letter page requires 2550 × 3300 px; specify another resolution like 8.5 @ 150 for draft prints.',
        table: {
          headers: ['Inches (in @ 300 DPI)', 'Print pixels (px)'],
          rows: [
            ['1 in', '300 px'],
            ['4 in', '1200 px'],
            ['6 in', '1800 px'],
            ['8.5 in', '2550 px'],
            ['11 in', '3300 px']
          ]
        }
      },
      {
        heading: 'When to use Inches to print pixels',
        answer: 'Essential for sizing photo prints (4×6, 8×10), flyers and US Letter artwork before exporting from a design app, while also displaying CSS 96 DPI screen dimensions. Runs locally offline.',
        links: [
          { id: 'mm-to-px-print', label: 'Millimeters to print pixels' },
          { id: 'photo-print-sizes', label: 'Photo print sizes chart' }
        ]
      }
    ]
  },
  'deg-to-dms': {
    sections: [
      {
        heading: 'How to convert decimal degrees to DMS',
        answer: 'Take the integer part as degrees (°), multiply the fractional remainder by 60 for whole arcminutes (\'), and multiply the remaining fraction by 60 for arcseconds ("). For example, 37.7749° equals 37° 46\' 29.64".',
        table: {
          headers: ['Decimal degrees (°)', 'Degrees Minutes Seconds (DMS)'],
          rows: [
            ['0.5°', '0° 30\' 0"'],
            ['30.25°', '30° 15\' 0"'],
            ['37.7749°', '37° 46\' 29.64"'],
            ['45.5°', '45° 30\' 0"'],
            ['-33.8688°', '-33° 52\' 7.68"']
          ]
        }
      },
      {
        heading: 'When to use Decimal degrees to DMS',
        answer: 'GPS receivers, GIS tools and maps often export decimal latitude/longitude, while aviation charts, marine navigation and land surveys use degrees-minutes-seconds. Runs offline; use DMS to decimal degrees for the inverse.',
        links: [
          { id: 'dms-to-deg', label: 'DMS to decimal degrees' },
          { id: 'angle', label: 'Angle converter' }
        ]
      }
    ]
  },
  'dms-to-deg': {
    sections: [
      {
        heading: 'How to convert DMS to decimal degrees',
        answer: 'Add whole degrees, minutes divided by 60, and seconds divided by 3,600, applying a negative sign for South (S) or West (W) hemispheres: DD = ±(D + M/60 + S/3600). For example, 37° 46\' 29.64" N equals 37.7749°.',
        table: {
          headers: ['Degrees Minutes Seconds (DMS)', 'Decimal degrees (°)'],
          rows: [
            ['0° 30\' 0"', '0.5°'],
            ['30° 15\' 0"', '30.25°'],
            ['37° 46\' 29.64" N', '37.7749°'],
            ['45° 30\' 0"', '45.5°'],
            ['33° 52\' 7.68" S', '-33.8688°']
          ]
        }
      },
      {
        heading: 'When to use DMS to decimal degrees',
        answer: 'Converts traditional map, maritime and survey coordinates into signed decimal degrees (and radians) ready for GeoJSON, mapping APIs or spreadsheets. Runs locally offline; use Decimal degrees to DMS to reverse.',
        links: [
          { id: 'deg-to-dms', label: 'Decimal degrees to DMS' },
          { id: 'deg-to-rad', label: 'Degrees to radians' }
        ]
      }
    ]
  },
  'pps-to-bps': {
    sections: [
      {
        heading: 'How to convert packets per second (PPS) to bits per second',
        answer: 'Multiply packets per second by packet size in bytes and by 8 bits per byte: bps = PPS × packet_bytes × 8. With standard 1,500-byte Ethernet frames, 10,000 pps equals 120 Mbps payload (121.6 Mbps L1 wire rate including 20 bytes of preamble, SFD and interframe gap).',
        table: {
          headers: ['Rate (PPS @ 1500 B/pkt)', 'Payload bitrate'],
          rows: [
            ['1000 pps', '12 Mbps'],
            ['10000 pps', '120 Mbps'],
            ['81274 pps', '975.288 Mbps'],
            ['100000 pps', '1200 Mbps'],
            ['1000000 pps', '12000 Mbps']
          ]
        }
      },
      {
        heading: 'When to use Packets/sec to bps',
        answer: 'Useful for sizing firewalls, NICs, DDoS mitigation thresholds and VoIP/gaming flows where small 64-byte packets stress packet-forwarding rates long before saturating Gigabit bandwidth. Pass a custom packet size after a comma; runs offline.',
        links: [
          { id: 'bitrate-converter', label: 'Bitrate converter' },
          { id: 'bandwidth-transfer', label: 'Bandwidth transfer time' }
        ]
      }
    ]
  },
  'dbm-to-watts': {
    sections: [
      {
        heading: 'How to convert dBm to Watts and milliwatts',
        answer: 'Convert decibel-milliwatts (dBm) to milliwatts with P(mW) = 10^(dBm / 10), then divide by 1,000 for Watts: P(W) = 10^((dBm − 30) / 10). Thus 0 dBm equals 1 mW (0.001 W), 30 dBm equals 1 W, and every +10 dBm multiplies power by 10.',
        table: {
          headers: ['Power (dBm)', 'Watts (W)'],
          rows: [
            ['0 dBm', '0.001 W'],
            ['10 dBm', '0.01 W'],
            ['20 dBm', '0.1 W'],
            ['30 dBm', '1 W'],
            ['40 dBm', '10 W']
          ]
        }
      },
      {
        heading: 'When to use dBm to Watts / mW converter',
        answer: 'Essential for Wi-Fi transmit power, RF amplifiers, cellular link budgets and fiber-optic receivers, also displaying dBW (dBm − 30) and milliwatts simultaneously. Runs locally offline.',
        links: [
          { id: 'decibel-calculator', label: 'Decibel calculator' },
          { id: 'electrical-converter', label: 'Electrical converter' }
        ]
      }
    ]
  }
};

// Reciprocal pairs outside tools/converters/ (22 pairs = 44 tools) so all 101 pairs cross-link cleanly.
const OTHER_RECIPROCALS = {
  'unix-to-utc': ['utc-to-unix', 'UTC date to Unix timestamp'],
  'utc-to-unix': ['unix-to-utc', 'Unix timestamp to UTC date'],
  'seconds-to-hms': ['hms-to-seconds', 'HH:MM:SS to total seconds'],
  'hms-to-seconds': ['seconds-to-hms', 'Seconds to HH:MM:SS converter'],
  'date-to-ordinal': ['ordinal-to-date', 'Day-of-year to calendar date'],
  'ordinal-to-date': ['date-to-ordinal', 'Calendar date to day-of-year'],
  'ascii-to-hex': ['hex-to-ascii', 'Hex to ASCII & UTF-8 decoder'],
  'hex-to-ascii': ['ascii-to-hex', 'ASCII & UTF-8 to Hex converter'],
  'base64-to-hex': ['hex-to-base64', 'Hex to Base64 byte converter'],
  'hex-to-base64': ['base64-to-hex', 'Base64 to Hex byte converter'],
  'dec-to-bin': ['bin-to-dec', 'Binary to decimal converter'],
  'bin-to-dec': ['dec-to-bin', 'Decimal to binary converter'],
  'dec-to-hex': ['hex-to-dec', 'Hex to decimal converter'],
  'hex-to-dec': ['dec-to-hex', 'Decimal to hex converter'],
  'bin-to-hex': ['hex-to-bin', 'Hex to binary converter'],
  'hex-to-bin': ['bin-to-hex', 'Binary to hex converter'],
  'oct-to-dec': ['dec-to-oct', 'Decimal to octal converter'],
  'dec-to-oct': ['oct-to-dec', 'Octal to decimal converter'],
  'hex-to-utf8': ['utf8-to-hex', 'UTF-8 text to hex bytes'],
  'utf8-to-hex': ['hex-to-utf8', 'Hex bytes to UTF-8 text'],
  'base64-to-ascii': ['ascii-to-base64', 'ASCII / UTF-8 to Base64 encoder'],
  'ascii-to-base64': ['base64-to-ascii', 'Base64 to ASCII / UTF-8 decoder'],
  'ipv4-to-hex': ['hex-to-ipv4', 'Hexadecimal to IPv4 converter'],
  'hex-to-ipv4': ['ipv4-to-hex', 'IPv4 to hexadecimal converter'],
  'ipv4-to-binary': ['binary-to-ipv4', '32-bit binary to IPv4 converter'],
  'binary-to-ipv4': ['ipv4-to-binary', 'IPv4 to 32-bit binary converter'],
  'ipv6-to-int': ['int-to-ipv6', '128-bit integer to IPv6 converter'],
  'int-to-ipv6': ['ipv6-to-int', 'IPv6 to 128-bit integer converter'],
  'csv-to-tsv': ['tsv-to-csv', 'TSV to CSV converter'],
  'tsv-to-csv': ['csv-to-tsv', 'CSV to TSV converter'],
  'csv-to-html-table': ['html-table-to-csv', 'HTML table to CSV extractor'],
  'html-table-to-csv': ['csv-to-html-table', 'CSV to HTML table'],
  'tsv-to-json': ['json-to-tsv', 'JSON to TSV exporter'],
  'json-to-tsv': ['tsv-to-json', 'TSV to JSON converter'],
  'json-to-xml': ['xml-to-json', 'XML to JSON converter'],
  'xml-to-json': ['json-to-xml', 'JSON to XML converter'],
  'ndjson-to-csv': ['csv-to-ndjson', 'CSV to NDJSON converter'],
  'csv-to-ndjson': ['ndjson-to-csv', 'NDJSON to CSV converter'],
  'apr-to-apy': ['apy-to-apr', 'APY to APR calculator'],
  'apy-to-apr': ['apr-to-apy', 'APR to APY calculator'],
  'tabs-to-spaces': ['spaces-to-tabs', 'Spaces to tabs converter'],
  'spaces-to-tabs': ['tabs-to-spaces', 'Tabs to spaces converter'],
  'crlf-to-lf': ['lf-to-crlf', 'LF to CRLF line endings'],
  'lf-to-crlf': ['crlf-to-lf', 'CRLF to LF line endings']
};

function buildLinearConverterGuide(id, meta) {
  const [fromLabel, fromSym, fromFactor, toLabel, toSym, toFactor, toDigits, inputs, domainKey, revId] = LINEAR_CONVERTERS[id];
  const domain = CONVERTER_DOMAINS[domainKey];
  const ratio = fromFactor / toFactor;
  const inv = toFactor / fromFactor;
  const fromWord = unitLower(fromLabel);
  const toWord = unitLower(toLabel);

  const sampleIn = inputs[2] ?? inputs[0];
  const sampleOut = (sampleIn * fromFactor) / toFactor;

  let formulaSentence;
  if (Math.abs(ratio - 1) < 1e-12) {
    formulaSentence = `${stripParens(fromLabel)} (${fromSym}) and ${toWord} (${toSym}) are equal 1-to-1 volumes, so multiply by 1 (1 ${fromSym} = 1 ${toSym}).`;
  } else if (ratio >= 2 && Math.abs(ratio - Math.round(ratio)) < 1e-9) {
    const exact = Math.round(ratio).toLocaleString('en-US');
    formulaSentence = `Multiply ${fromWord} by ${exact} to convert to ${toWord} (1 ${fromSym} = ${exact} ${toSym}).`;
  } else if (inv >= 2 && Math.abs(inv - Math.round(inv)) < 1e-9) {
    const exactDiv = Math.round(inv).toLocaleString('en-US');
    formulaSentence = `Divide ${fromWord} by ${exactDiv} to convert to ${toWord} (1 ${toSym} = ${exactDiv} ${fromSym}, or 1 ${fromSym} = ${fmtNum(ratio, 8)} ${toSym}).`;
  } else {
    formulaSentence = `Multiply ${fromWord} by ${fmtNum(ratio, 6)} to convert to ${toWord} (1 ${fromSym} = ${fmtNum(ratio, 6)} ${toSym}).`;
  }
  const exampleSentence = `For example, ${fmtVal(sampleIn, fromSym, 6)} equals ${fmtVal(sampleOut, toSym, toDigits)}.`;

  const rows = inputs.map(v => [
    fmtVal(v, fromSym, 6),
    fmtVal((v * fromFactor) / toFactor, toSym, toDigits)
  ]);

  const links = [];
  if (revId && revId !== id) {
    const revSpec = LINEAR_CONVERTERS[revId];
    const revLabel = revSpec
      ? `${stripParens(revSpec[0])} to ${unitLower(revSpec[3])}`
      : revId.replace(/-/g, ' ');
    links.push({ id: revId, label: revLabel });
  }
  if (domain.hub && domain.hub.id !== id && domain.hub.id !== revId) {
    links.push(domain.hub);
  }

  const reverseNote = revId
    ? ` Need the reverse direction? Switch to the reciprocal converter below or enter values with a unit suffix directly.`
    : ` You can also type a value with a unit suffix directly in the input box to switch directions quickly.`;

  return {
    sections: [
      {
        heading: `How to convert ${fromWord} to ${toWord}`,
        answer: `${formulaSentence} ${exampleSentence}`,
        table: {
          headers: [fromLabel, toLabel],
          rows
        }
      },
      {
        heading: `When to use ${meta.name}`,
        answer: `${domain.note}${reverseNote}`,
        ...(links.length ? { links } : {})
      }
    ]
  };
}

function formatByteLimit(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return null;
  if (bytes >= 1048576 && bytes % 1048576 === 0) return `${bytes / 1048576} MiB`;
  if (bytes >= 1000000 && bytes % 1000000 === 0) return `${bytes / 1000000} MB`;
  if (bytes >= 1024 && bytes % 1024 === 0) return `${bytes / 1024} KiB`;
  if (bytes >= 1000 && bytes % 1000 === 0) return `${bytes / 1000} KB`;
  return `${bytes} bytes`;
}

const CATEGORY_NOTES = {
  PDF: 'Keep your original PDF copy whenever a document contains fillable forms, bookmarks or digital signatures, and inspect the downloaded file in a viewer before sharing.',
  Images: 'Compare sharp lettering and edges at 100% zoom before saving, and choose PNG or WebP whenever transparent backgrounds need to stay clear.',
  Developer: 'Verify encoding boundaries, escaping rules and trailing whitespace on a small sample before pasting output into production code or configuration files.',
  'Security & Crypto': 'Confirm algorithm names, hex vs Base64 encodings and line endings using synthetic test inputs before comparing against production integrations.',
  Text: 'Review line endings, punctuation and special characters after transformation so formatting stays consistent in your destination editor.',
  Calculators: 'Confirm input units, sign conventions and rounding precision before quoting calculated figures in financial, academic or engineering documents.',
  'Time & Date': 'Verify whether your inputs use UTC or a local timezone offset, and check leap-year or Daylight Saving boundaries when comparing dates.',
  'Data & Web': 'Validate delimiters, character escaping and structural syntax on a representative sample before importing generated output into downstream tools.',
  Converters: 'Check unit symbols, prefix conventions (decimal vs binary or US vs UK standards) and rounding precision before applying converted measurements.'
};

function buildGeneralGuide(meta) {
  const limit = formatByteLimit(meta.maxInputBytes);
  const limitPhrase = limit ? ` up to ${limit}` : '';
  const catNote = CATEGORY_NOTES[meta.category] || 'Review the output on a small synthetic sample before using it in downstream workflows.';

  const rec = Object.hasOwn(OTHER_RECIPROCALS, meta.id) ? OTHER_RECIPROCALS[meta.id] : null;
  if (rec) {
    const [revId, revLabel] = rec;
    return {
      sections: [
        {
          heading: `How ${meta.name} works locally`,
          answer: `${meta.name} processes inputs${limitPhrase} directly inside your browser tab with zero uploads or network calls. ${catNote} Use ${revLabel} whenever you need to convert back in the opposite direction.`,
          links: [{ id: revId, label: revLabel }]
        }
      ]
    };
  }

  const note = Object.hasOwn(toolNotes, meta.id) ? '' : ' ' + catNote;
  return {
    sections: [{
      heading: 'Input limits and privacy',
      answer: `This tool runs locally in your browser.${limit ? ' The input limit is ' + limit + '.' : ''}${note}`
    }]
  };
}

function baseGuide(meta) {
  if (Object.hasOwn(FLAGSHIP_GUIDES, meta.id)) return FLAGSHIP_GUIDES[meta.id];
  if (Object.hasOwn(CUSTOM_CONVERTERS, meta.id)) return CUSTOM_CONVERTERS[meta.id];
  if (Object.hasOwn(LINEAR_CONVERTERS, meta.id)) return buildLinearConverterGuide(meta.id, meta);
  return buildGeneralGuide(meta);
}

export function toolGuide(record) {
  const meta = record?.meta || record;
  if (!meta?.id) return null;
  const guide = baseGuide(meta);
  const sections = [];
  if (Object.hasOwn(toolNotes, meta.id)) {
    sections.push({ heading: 'Check the result', answer: toolNotes[meta.id] });
  }
  const caution = cautionFor(meta);
  if (caution) sections.push({ heading: 'Before you rely on this result', answer: caution });
  return { sections: [...sections, ...guide.sections] };
}
