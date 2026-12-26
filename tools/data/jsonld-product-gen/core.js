(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["jsonld-product-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 65,536 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const safeScriptJson = obj => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c').replace(/-->/g, '--\\u003e');
  function run(input, mode = 'Product (<script> tag)') {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\r\n?/g, '\n').split('\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k && v && !['__proto__','constructor','prototype'].includes(k)) kv[k] = v;
    }
    if (!kv.name) throw new Error('Include a "name:" line.');
    for (const u of ['url', 'image']) {
      if (kv[u] && !/^https?:\/\//i.test(kv[u])) throw new Error(u + ' must start with http:// or https://.');
    }
    const doc = { '@context': 'https://schema.org', '@type': 'Product', name: kv.name };
    if (kv.description) doc.description = kv.description;
    if (kv.sku) doc.sku = kv.sku;
    if (kv.image) doc.image = [kv.image];
    if (kv.brand) doc.brand = { '@type': 'Brand', name: kv.brand };
    if (kv.price) {
      doc.offers = {
        '@type': 'Offer',
        price: kv.price,
        priceCurrency: (kv.currency || 'USD').toUpperCase(),
        availability: 'https://schema.org/' + (kv.availability || 'InStock').replace(/[^A-Za-z]/g, '')
      };
      if (kv.url) doc.offers.url = kv.url;
    }
    if (kv.rating && kv.reviews) {
      doc.aggregateRating = { '@type': 'AggregateRating', ratingValue: kv.rating, reviewCount: kv.reviews };
    }
    const json = safeScriptJson(doc);
    if (mode === 'Raw JSON-LD only') return json;
    return '<script type="application/ld+json">\n' + json + '\n</script>';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "name: Mechanical Keypad\nbrand: MMT Hardware\nsku: MMT-KP-01\nprice: 79.00\ncurrency: USD\navailability: InStock\nurl: https://example.invalid/keypad\nrating: 4.9\nreviews: 42",
      modes: ["Product (<script> tag)","Raw JSON-LD only"],
      code: true,
      placeholder: "Enter name, brand, sku, price, currency, availability, url, rating, reviews…",
      limitText: 'Up to 65,536 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
