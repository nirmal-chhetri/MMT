(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['passphrase'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['passphrase']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const copyResult = ctx.copyResult;
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';

      const wLbl = document.createElement('label');
      wLbl.textContent = 'Words ';
      const wOut = document.createElement('output');
      wOut.textContent = '5';
      wLbl.append(wOut);
      const wRange = document.createElement('input');
      wRange.type = 'range';
      wRange.id = 'pp-words';
      wRange.min = String(core.MIN_WORDS);
      wRange.max = String(core.MAX_WORDS);
      wRange.value = '5';
      wLbl.append(wRange);

      const pair = document.createElement('div');
      pair.className = 'pair';

      const sepLbl = document.createElement('label');
      sepLbl.textContent = 'Separator';
      const sepSel = document.createElement('select');
      for (const [v, t] of [['-', 'Hyphen (-)'], [' ', 'Space'], ['_', 'Underscore (_)'], ['.', 'Period (.)'], ['', 'None']]) {
        sepSel.append(new Option(t, v));
      }
      sepLbl.append(sepSel);

      const cntLbl = document.createElement('label');
      cntLbl.textContent = 'Count';
      const cntInput = document.createElement('input');
      cntInput.id = 'first';
      cntInput.type = 'number';
      cntInput.min = '1';
      cntInput.max = String(core.MAX_COUNT);
      cntInput.value = '1';
      cntLbl.append(cntInput);

      const genBtn = document.createElement('button');
      genBtn.type = 'button';
      genBtn.className = 'primary';
      genBtn.textContent = 'Generate';
      pair.append(sepLbl, cntLbl, genBtn);

      const toggles = document.createElement('div');
      toggles.className = 'panel-bar';
      toggles.style.flexWrap = 'wrap';
      toggles.style.gap = '14px';
      toggles.style.marginTop = '16px';

      function mkCheck(text, checked) {
        const l = document.createElement('label');
        l.style.display = 'inline-flex';
        l.style.alignItems = 'center';
        l.style.gap = '6px';
        l.style.minHeight = '28px';
        l.style.cursor = 'pointer';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = checked;
        l.append(cb, text);
        toggles.append(l);
        return cb;
      }
      const cbTitle = mkCheck('Title Case', false);
      const cbNum = mkCheck('Include 2-digit number', true);

      const box = document.createElement('div');
      box.className = 'box';
      box.style.marginTop = '16px';
      const top = document.createElement('div');
      top.className = 'box-top';
      const outLbl = document.createElement('label');
      outLbl.htmlFor = 'pp-result';
      outLbl.textContent = 'Generated passphrase';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'primary';
      copyBtn.textContent = 'Copy';
      top.append(outLbl, copyBtn);

      const canvas = document.createElement('div');
      canvas.className = 'canvas';
      canvas.style.minHeight = '110px';
      const outArea = document.createElement('textarea');
      outArea.id = 'pp-result';
      outArea.readOnly = true;
      outArea.className = 'large';
      canvas.append(outArea);
      box.append(top, canvas);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(wLbl, pair, toggles, box, readings);

      function render() {
        setNotice('');
        const words = Number(wRange.value);
        wOut.textContent = String(words);
        try {
          const count = cntInput.value === '' ? NaN : cntInput.valueAsNumber;
          const res = core.generatePassphrases({
            words,
            count,
            separator: sepSel.value,
            titleCase: cbTitle.checked,
            includeNumber: cbNum.checked
          });
          outArea.value = res.passphrases.join('\n');
          copyBtn.disabled = false;
          if (showValues) {
            showValues({
              'Entropy': res.bits + ' bits',
              'Strength': res.strength,
              'Word list': res.wordlistSize + ' words'
            });
          }
        } catch (error) {
          outArea.value = '';
          copyBtn.disabled = true;
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      for (const el of [wRange, cntInput, sepSel, cbTitle, cbNum]) {
        el.addEventListener(el === sepSel || el.type === 'checkbox' ? 'change' : 'input', render, { signal: ctx.signal });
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
