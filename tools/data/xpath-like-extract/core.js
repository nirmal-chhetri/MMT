(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["xpath-like-extract"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 250000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 250,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function run(input, mode = 'Text values (one per line)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    if (sep === -1) throw new Error('Line 1: path like "/root/item" or "//item", then "---", then XML.');
    const query = norm.slice(0, sep).trim();
    if (!query) throw new Error('Enter a path on line 1.');
    const xml = norm.slice(sep + 5).replace(/<!--[\s\S]*?-->/g, '').replace(/<\?[\s\S]*?\?>/g, '');
    const isDesc = query.startsWith('//');
    const wanted = query.replace(/^\/+/, '').split('/').filter(Boolean);
    const stack = [], hits = [];
    let i = 0;
    while (i < xml.length) {
      const lt = xml.indexOf('<', i);
      if (lt === -1) break;
      const gt = xml.indexOf('>', lt + 1);
      if (gt === -1) break;
      const textBefore = xml.slice(i, lt).trim();
      if (textBefore && stack.length) stack[stack.length - 1].txt += textBefore;
      const raw = xml.slice(lt + 1, gt).trim();
      i = gt + 1;
      if (raw.startsWith('/')) {
        const popped = stack.pop();
        if (popped) {
          const curPath = [...stack.map(x => x.tag), popped.tag];
          const match = isDesc
            ? curPath.length >= wanted.length && wanted.every((w, wi) => curPath[curPath.length - wanted.length + wi] === w)
            : curPath.length === wanted.length && wanted.every((w, wi) => curPath[wi] === w);
          if (match) hits.push(popped.txt.trim());
        }
      } else if (!raw.endsWith('/')) {
        const tag = /^([A-Za-z_][\w:.-]*)/.exec(raw)?.[1];
        if (tag) stack.push({ tag, txt: '' });
      }
    }
    if (!hits.length) return 'No matching nodes found.';
    return mode === 'JSON array' ? JSON.stringify(hits, null, 2) : hits.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "/catalog/tool/name\n---\n<catalog><tool><name>JSON</name></tool><tool><name>CSV</name></tool></catalog>",
      modes: ["Text values (one per line)","JSON array"],
      code: true,
      placeholder: "Line 1: path (/a/b or //tag), Line 2: ---, Lines below: XML…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
