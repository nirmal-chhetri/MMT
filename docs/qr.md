# Offline QR code generator

The browser loads `tools/data/qr-code/core.js` on the QR route only. This 11.5 KiB file includes the MIT license for [uqr 0.1.3](https://www.npmjs.com/package/uqr/v/0.1.3) and credits Project Nayuki and Anthony Fu. The encoder avoids an external QR service and keeps URLs and text local. MMT draws the module matrix directly to a canvas with a four-module quiet zone and exports a PNG at an integer pixel scale. The input limit is 512 UTF-8 bytes.

## Rebuild the encoder

Use a clean temporary directory with Node.js and npm. Run `npm pack uqr@0.1.3 --ignore-scripts`, then `tar -xf uqr-0.1.3.tgz`. The package integrity recorded for this version is `sha512-0rjE8iEJe4YmT9TOhwsZtqCMRLc5DXZUI2UEYUUg63ikBkqqE5EYWaI0etFe/5KUcmcYwLih2RND1kq+hrUJXA==`.

Save the following adapter as `entry.js` alongside the extracted `package` directory.

```js
import { encode } from './package/dist/index.mjs'
function matrix(text) {
  if (!text.trim() || new TextEncoder().encode(text).length > 512) throw Error("Enter 1 to 512 bytes of text.")
  return encode(text, { border: 4, ecc: 'M' }).data
}
if (typeof window === 'undefined') module.exports = { matrix }
else ((window.MMT ??= {}).cores ??= {})['qr-code'] = { matrix }
```

Run the following commands in that temporary directory.

```sh
npm exec --yes --package=esbuild@0.25.12 -- esbuild entry.js --bundle --minify --format=iife --outfile=qr.js
node -e "const fs=require('node:fs');fs.writeFileSync('core.js','/*! uqr 0.1.3 - see docs/qr.md\\n'+fs.readFileSync('package/LICENSE','utf8')+'*/\\n'+fs.readFileSync('qr.js','utf8'))"
```

Review the diff against `tools/data/qr-code/core.js` before updating it. Keep the full license header. Neither the build tool nor package manager is needed to run MMT.

## Check the output

Run `node --test tests/utilities.test.js` and the full browser suite. Decode a URL, a multilingual string and a 512-byte payload with an independent scanner. For this release, jsQR 1.4.0 in a separate temporary directory recovered all three payloads exactly. Check that changing the input disables download until the new code is generated.
