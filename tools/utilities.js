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


  function register(ids, mount) {
    if (typeof window === 'undefined') return;
    for (const id of ids.split(' ')) {
      (window.MMT.panels ??= {})[id] = { mount(root, ctx) {
        root.classList.add('utility');
        return mount(root, ctx);
      }};
    }
  }

  function choice(root, label, values) {
    const select = field(root, label, {}, 'select');
    for (const v of values) select.add(new Option(v, v));
    return select;
  }

  function requireValue(ok, message) {
    if (!ok) throw Error(message);
  }
  function num(v) {
    requireValue(Number.isFinite(v), 'Check the input range and divisors.');
    return String(+v.toPrecision(12));
  }

  // Each operation supplies field labels, initial values and a pure calculation.
  function calculator(ids, definitions, formulas) {
    register(ids, (root, ctx) => {
      const operations = definitions[ctx.id];
      const keys = Object.keys(operations);
      const mode = keys.length > 1 ? choice(root, 'Calculation', keys) : null;
      const controls = element('div', '', 'fields');
      const result = element('pre', '', 'answer');
      result.setAttribute('role', 'status');
      let fields = [], solve, formula;
      const copy = button('Copy result', () => ctx.copyResult(result));
      function update() {
        result.textContent = '';
        copy.disabled = true;
        history?.update(false, formula);
        try {
          const values = fields.map(input => {
            if (ctx.id === 'line-count') return input.value;
            requireValue(input.value.trim() && input.validity.valid, 'Complete each field with a valid value.');
            return input.type === 'number' ? input.valueAsNumber : input.value.trim();
          });
          result.textContent = solve(...values);
          copy.disabled = false;
          history?.update(true, formula);
          ctx.setNotice('');
        } catch (error) { ctx.setNotice(error.message); }
      }
      function build() {
        const [spec, fn] = operations[mode?.value || keys[0]];
        formula = formulas?.[ctx.id] || formulas?.[mode?.value];
        solve = fn;
        controls.replaceChildren();
        fields = Object.entries(spec).map(([key,v]) => {
          if (Array.isArray(v)) return choice(controls,key,v);
          if (typeof v === 'number') return field(controls,key,{type:'number',step:'any',value:v});
          return field(controls,key,{rows:3,value:v,maxLength:8000,spellcheck:false},'textarea');
        });
        update();
      }
      if (mode) mode.onchange = build;
      controls.oninput = update;
      root.append(controls,result,copy);
      const history = formulas && window.MMT.history(root);
      build();
    });
  }

  const api = { register, choice, calculator, requireValue, num, element, field, button, download, integer, duration, clock };
  if (typeof module === 'object') module.exports = api;
  else (window.MMT ??= {}).utilities = api;
})();
