(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["filter-lines"] = factory();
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

function run(input, mode = 'Keep matching (case-insensitive)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const norm = input.replace(/\r\n?/g, '\n');
    const sep = norm.indexOf('\n---\n');
    if (sep === -1) throw new Error('Put the search phrase on line 1, then "---" on its own line, then the text below.');
    const needle = norm.slice(0, sep);
    if (!needle) throw new Error('Enter a non-empty search phrase on line 1.');
    const lines = norm.slice(sep + 5).split('\n');
    const cs = mode.includes('case-sensitive');
    const keep = mode.startsWith('Keep');
    const q = cs ? needle : needle.toLowerCase();
    const out = lines.filter(l => {
      const hit = (cs ? l : l.toLowerCase()).includes(q);
      return keep ? hit : !hit;
    });
    return out.length ? out.join(eol) : 'No matching lines.';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "ERROR\n---\nINFO server started\nERROR failed to read config\nWARN retrying\nERROR connection refused",
      modes: ["Keep matching (case-insensitive)","Remove matching (case-insensitive)","Keep matching (case-sensitive)","Remove matching (case-sensitive)"],
      code: true,
      placeholder: "Line 1: search text, Line 2: ---, Lines below: text to filter…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
