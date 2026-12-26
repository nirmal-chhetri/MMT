(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['totp'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['totp']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';

      const keyRow = document.createElement('div');
      keyRow.className = 'pair';
      keyRow.style.marginTop = '0';

      const secLbl = document.createElement('label');
      secLbl.textContent = 'Base32 secret key';
      const secInput = document.createElement('input');
      secInput.id = 'first';
      secInput.type = 'password';
      secInput.spellcheck = false;
      secInput.autocomplete = 'off';
      secInput.placeholder = 'e.g., JBSWY3DPEHPK3PXP';
      secLbl.append(secInput);

      const showBtn = document.createElement('button');
      showBtn.type = 'button';
      showBtn.className = 'link';
      showBtn.textContent = 'Show';
      showBtn.setAttribute('aria-pressed', 'false');

      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'link';
      sampleBtn.textContent = 'Try example';

      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'link';
      clearBtn.textContent = 'Clear';
      clearBtn.hidden = true;

      keyRow.append(secLbl, showBtn, sampleBtn, clearBtn);

      const opts = document.createElement('div');
      opts.className = 'pair';

      const algLbl = document.createElement('label');
      algLbl.textContent = 'Algorithm';
      const algSel = document.createElement('select');
      algSel.append(new Option('SHA-1 (standard)', 'SHA-1'), new Option('SHA-256', 'SHA-256'));
      algLbl.append(algSel);

      const digLbl = document.createElement('label');
      digLbl.textContent = 'Digits';
      const digSel = document.createElement('select');
      digSel.append(new Option('6 digits', '6'), new Option('8 digits', '8'));
      digLbl.append(digSel);

      const perLbl = document.createElement('label');
      perLbl.textContent = 'Period (s)';
      const perInput = document.createElement('input');
      perInput.type = 'number';
      perInput.min = '10';
      perInput.max = '120';
      perInput.value = '30';
      perLbl.append(perInput);

      opts.append(algLbl, digLbl, perLbl);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(keyRow, opts, readings);

      function render() {
        const val = secInput.value;
        clearBtn.hidden = !val;
        sampleBtn.hidden = Boolean(val);
        setNotice('');
        if (!val.trim()) {
          if (showValues) showValues({});
          return;
        }
        try {
          const period = perInput.value === '' ? NaN : perInput.valueAsNumber;
          const res = core.generateTotp(val, {
            algorithm: algSel.value,
            digits: Number(digSel.value),
            period
          });
          if (showValues) {
            showValues({
              'Current TOTP code': res.code,
              'Valid for': res.remainingSeconds + ' s',
              'Algorithm': `HMAC-${res.algorithm}`,
              'Period': res.period + ' s'
            }, true);
          }
        } catch (error) {
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      const timer = setInterval(() => {
        if (!ctx.signal.aborted && secInput.value.trim()) render();
      }, 1000);

      secInput.addEventListener('input', render, { signal: ctx.signal });
      perInput.addEventListener('input', render, { signal: ctx.signal });
      algSel.addEventListener('change', render, { signal: ctx.signal });
      digSel.addEventListener('change', render, { signal: ctx.signal });
      showBtn.addEventListener('click', () => {
        const reveal = secInput.type === 'password';
        secInput.type = reveal ? 'text' : 'password';
        showBtn.textContent = reveal ? 'Hide' : 'Show';
        showBtn.setAttribute('aria-pressed', String(reveal));
      }, { signal: ctx.signal });
      sampleBtn.addEventListener('click', () => {
        secInput.value = 'JBSWY3DPEHPK3PXP';
        render();
        secInput.focus();
      }, { signal: ctx.signal });
      clearBtn.addEventListener('click', () => {
        secInput.value = '';
        render();
        secInput.focus();
      }, { signal: ctx.signal });

      render();

      return () => {
        clearInterval(timer);
        secInput.value = '';
      };
    }
  };
}());
