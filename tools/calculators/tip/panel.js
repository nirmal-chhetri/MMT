(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['tip'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['tip']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';

      const pair = document.createElement('div');
      pair.className = 'pair';
      pair.style.marginTop = '0';

      const billLbl = document.createElement('label');
      billLbl.textContent = 'Bill amount';
      const billInput = document.createElement('input');
      billInput.id = 'first';
      billInput.type = 'number';
      billInput.step = '0.01';
      billInput.min = '0';
      billInput.value = '85.00';
      billLbl.append(billInput);

      const tipLbl = document.createElement('label');
      tipLbl.textContent = 'Tip (%)';
      const tipInput = document.createElement('input');
      tipInput.id = 'second';
      tipInput.type = 'number';
      tipInput.step = 'any';
      tipInput.min = '0';
      tipInput.max = '1000';
      tipInput.value = '18';
      tipLbl.append(tipInput);

      const splitLbl = document.createElement('label');
      splitLbl.textContent = 'Split (people)';
      const splitInput = document.createElement('input');
      splitInput.type = 'number';
      splitInput.step = '1';
      splitInput.min = '1';
      splitInput.max = String(core.MAX_PEOPLE);
      splitInput.value = '2';
      splitLbl.append(splitInput);

      pair.append(billLbl, tipLbl, splitLbl);

      const presets = document.createElement('div');
      presets.className = 'panel-bar';
      presets.style.flexWrap = 'wrap';
      presets.style.gap = '10px';
      presets.style.marginTop = '12px';

      for (const pct of core.PRESETS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'link';
        btn.textContent = pct + '%';
        btn.setAttribute('aria-label', `Set tip to ${pct} percent`);
        btn.addEventListener('click', () => {
          tipInput.value = String(pct);
          render();
        }, { signal: ctx.signal });
        presets.append(btn);
      }

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(pair, presets, readings);
      const history = window.MMT.history(workspaceEl, 'Tip = bill × tip rate ÷ 100. Per person = (bill + tip) ÷ people. Amounts round to cents.');

      function render() {
        setNotice('');
        history.update(false);
        try {
          const res = core.calculateTip(billInput.value, tipInput.value, splitInput.value);
          if (showValues) {
            showValues({
              'Tip amount': res.tip.toFixed(2),
              'Total bill': res.total.toFixed(2),
              'Per person': res.perPerson.toFixed(2),
              'Tip per person': res.tipPerPerson.toFixed(2)
            }, true);
            history.update(true);
          }
        } catch (error) {
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      for (const el of [billInput, tipInput, splitInput]) {
        el.addEventListener('input', render, { signal: ctx.signal });
      }

      render();

      return () => {
        billInput.value = tipInput.value = splitInput.value = '';
      };
    }
  };
}());
