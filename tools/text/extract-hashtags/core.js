(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["extract-hashtags"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function dedupe(list) {
    const out = [], seen = new Set();
    for (const item of list) {
      const k = item.toLowerCase();
      if (!seen.has(k)) { seen.add(k); out.push(item); }
    }
    return out;
  }
  function run(input, mode = 'Hashtags & mentions') {
    assertInput(input);
    const tags = dedupe([...input.matchAll(/(?<![\p{L}\p{N}_])#([\p{L}\p{N}_]{1,64})/gu)].map(m => '#' + m[1]));
    const mentions = dedupe([...input.matchAll(/(?<![\p{L}\p{N}._+-])@([A-Za-z0-9_.-]{1,64})/gu)].map(m => '@' + m[1].replace(/[.-]+$/, '')));
    if (mode === 'Hashtags only') return tags.length ? tags.join('\n') : 'No hashtags found.';
    if (mode === 'Mentions only') return mentions.length ? mentions.join('\n') : 'No mentions found.';
    const secs = [];
    if (tags.length) secs.push('Hashtags (' + tags.length + '):\n' + tags.join('\n'));
    if (mentions.length) secs.push('Mentions (' + mentions.length + '):\n' + mentions.join('\n'));
    return secs.length ? secs.join('\n\n') : 'No hashtags or mentions found.';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Shipping #MMT #offline_tools with @ada and @lin! Repeat #mmt #WebDev.",
      modes: ["Hashtags & mentions","Hashtags only","Mentions only"],
      code: true,
      placeholder: "Paste posts or notes containing #hashtags or @mentions…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
