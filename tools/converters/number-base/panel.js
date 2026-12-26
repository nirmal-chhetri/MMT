(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['number-base'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['number-base']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';

      const pair = document.createElement('div');
      pair.className = 'pair';
      pair.style.marginTop = '0';

      const baseLbl = document.createElement('label');
      baseLbl.textContent = 'Input base';
      baseLbl.style.flex = '0 0 180px';
      const baseSelect = document.createElement('select');
      for (const [val, label] of [
        ['10', 'Decimal (10)'],
        ['16', 'Hexadecimal (16)'],
        ['2', 'Binary (2)'],
        ['8', 'Octal (8)']
      ]) {
        baseSelect.append(new Option(label, val));
      }
      baseLbl.append(baseSelect);

      const valLbl = document.createElement('label');
      valLbl.textContent = 'Integer value';
      const input = document.createElement('input');
      input.id = 'first';
      input.type = 'text';
      input.spellcheck = false;
      input.autocomplete = 'off';
      input.placeholder = 'e.g. 255, 0xFF, or 1111_1111';
      input.value = '255';
      valLbl.append(input);

      pair.append(baseLbl, valLbl);

      const readings = document.createElement('dl');
      readings.className = 'readings color-workspace';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(pair, readings);

      function render() {
        setNotice('');
        try {
          const res = core.convertBase(input.value, Number(baseSelect.value));
          if (showValues) showValues(res, true);
        } catch (error) {
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      input.addEventListener('input', render, { signal: ctx.signal });
      baseSelect.addEventListener('change', render, { signal: ctx.signal });

      render();

      return () => {
        input.value = '';
      };
    }
  };
}());
