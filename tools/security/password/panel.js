(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['password'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['password']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const copyResult = ctx.copyResult;
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';

      const lenLabel = document.createElement('label');
      lenLabel.textContent = 'Length ';
      const lenOut = document.createElement('output');
      lenOut.textContent = '16';
      lenLabel.append(lenOut);
      const lenRange = document.createElement('input');
      lenRange.type = 'range';
      lenRange.id = 'pw-length';
      lenRange.min = String(core.MIN_LENGTH);
      lenRange.max = String(core.MAX_LENGTH);
      lenRange.value = '16';
      lenLabel.append(lenRange);

      const pair = document.createElement('div');
      pair.className = 'pair';

      const countLabel = document.createElement('label');
      countLabel.textContent = 'Count';
      const countInput = document.createElement('input');
      countInput.type = 'number';
      countInput.id = 'first';
      countInput.min = '1';
      countInput.max = String(core.MAX_COUNT);
      countInput.value = '1';
      countLabel.append(countInput);

      const genBtn = document.createElement('button');
      genBtn.type = 'button';
      genBtn.className = 'primary';
      genBtn.textContent = 'Generate';
      pair.append(countLabel, genBtn);

      const checksWrap = document.createElement('div');
      checksWrap.className = 'panel-bar';
      checksWrap.style.flexWrap = 'wrap';
      checksWrap.style.gap = '12px';
      checksWrap.style.marginTop = '16px';

      function makeCheck(labelText, checked) {
        const lbl = document.createElement('label');
        lbl.style.display = 'inline-flex';
        lbl.style.alignItems = 'center';
        lbl.style.gap = '6px';
        lbl.style.cursor = 'pointer';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = checked;
        cb.style.width = 'auto';
        cb.style.margin = '0';
        lbl.append(cb, labelText);
        checksWrap.append(lbl);
        return cb;
      }

      const cbUpper = makeCheck('Uppercase (A-Z)', true);
      const cbLower = makeCheck('Lowercase (a-z)', true);
      const cbDigits = makeCheck('Numbers (0-9)', true);
      const cbSymbols = makeCheck('Symbols (!@#…)', true);
      const cbAmbiguous = makeCheck('Exclude ambiguous (0O1lI)', false);

      const box = document.createElement('div');
      box.className = 'box';
      box.style.marginTop = '18px';
      const boxTop = document.createElement('div');
      boxTop.className = 'box-top';
      const outLabel = document.createElement('label');
      outLabel.htmlFor = 'pw-result';
      outLabel.textContent = 'Generated password';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'primary';
      copyBtn.textContent = 'Copy';
      boxTop.append(outLabel, copyBtn);

      const canvas = document.createElement('div');
      canvas.className = 'canvas';
      canvas.style.minHeight = '120px';
      const outArea = document.createElement('textarea');
      outArea.id = 'pw-result';
      outArea.readOnly = true;
      outArea.rows = 4;
      outArea.className = 'large';
      canvas.append(outArea);
      box.append(boxTop, canvas);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(lenLabel, pair, checksWrap, box, readings);

      function render() {
        setNotice('');
        const len = Number(lenRange.value);
        lenOut.textContent = String(len);
        try {
          const res = core.generatePasswords({
            length: len,
            count: countInput.value.trim() === '' ? NaN : countInput.valueAsNumber,
            uppercase: cbUpper.checked,
            lowercase: cbLower.checked,
            digits: cbDigits.checked,
            symbols: cbSymbols.checked,
            excludeAmbiguous: cbAmbiguous.checked
          });
          outArea.value = res.passwords.join('\n');
          copyBtn.disabled = false;
          if (showValues) {
            showValues({
              'Entropy': res.bits + ' bits',
              'Strength': res.strength,
              'Character pool': res.poolSize + ' chars'
            });
          }
        } catch (error) {
          outArea.value = '';
          copyBtn.disabled = true;
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      for (const el of [lenRange, countInput, cbUpper, cbLower, cbDigits, cbSymbols, cbAmbiguous]) {
        el.addEventListener('input', render, { signal: ctx.signal });
      }
      genBtn.addEventListener('click', render, { signal: ctx.signal });
      copyBtn.addEventListener('click', () => copyResult && copyResult(outArea), { signal: ctx.signal });

      render();

      return () => {
        outArea.value = '';
      };
    }
  };
}());
