(() => {
  function element(tag, text = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
  }

  function button(label, action, primary = false) {
    const node = element('button', label, primary ? 'primary' : 'link');
    node.onclick = action;
    return node;
  }

  function field(parent, label, props, tag = 'input') {
    const wrap = element('label', label);
    const node = Object.assign(element(tag), { autocomplete: 'off' }, props);
    wrap.append(node);
    parent.append(wrap);
    return node;
  }

  function download(blob, name) {
    if (!blob) return;
    const a = element('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  // Reject the incomplete final interval so every possible outcome is equally likely.
  function integer(min, max, draw = () => crypto.getRandomValues(new Uint32Array(1))[0]) {
    if (![min, max].every(Number.isInteger) || min < -1e9 || max > 1e9 || min > max) {
      throw Error('Use whole numbers from −1 billion to 1 billion. Minimum cannot exceed maximum.');
    }
    const range = max - min + 1;
    const limit = 2 ** 32 - (2 ** 32 % range);
    let value;
    do { value = draw(); } while (value >= limit);
    return min + value % range;
  }

  function duration(ms, precise = false) {
    const s = precise ? Math.floor(ms / 1000) : Math.ceil(ms / 1000);
    const pad = n => String(n).padStart(2, '0');
    return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(pad).join(':')
      + (precise ? '.' + pad(Math.floor(ms / 10) % 100) : '');
  }

  // A delayed callback must never accumulate clock drift.
  function clock(now) {
    let start = null, total = 0;
    const elapsed = () => total + (start === null ? 0 : Math.max(0, now() - start));
    return {
      elapsed,
      resume() { start ??= now(); },
      pause() { total = elapsed(); start = null; },
      reset() { total = 0; start = null; }
    };
  }

  const api = { element, field, button, download, integer, duration, clock };
  if (typeof module === 'object') module.exports = api;
  else (window.MMT ??= {}).utilities = api;
})();
