(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['compound-interest'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['compound-interest']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';
      const fmtMoney = n => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

      const row1 = document.createElement('div');
      row1.className = 'pair';
      row1.style.marginTop = '0';

      const pLbl = document.createElement('label');
      pLbl.textContent = 'Initial principal';
      const pInput = document.createElement('input');
      pInput.id = 'first';
      pInput.type = 'number';
      pInput.step = 'any';
      pInput.min = '0';
      pInput.value = '10000';
      pLbl.append(pInput);

      const rLbl = document.createElement('label');
      rLbl.textContent = 'Annual rate (%)';
      const rInput = document.createElement('input');
      rInput.id = 'second';
      rInput.type = 'number';
      rInput.step = 'any';
      rInput.min = '0';
      rInput.max = '100';
      rInput.value = '7';
      rLbl.append(rInput);
      row1.append(pLbl, rLbl);

      const row2 = document.createElement('div');
      row2.className = 'pair';

      const yLbl = document.createElement('label');
      yLbl.textContent = 'Years';
      const yInput = document.createElement('input');
      yInput.type = 'number';
      yInput.step = 'any';
      yInput.min = '0.5';
      yInput.max = '100';
      yInput.value = '10';
      yLbl.append(yInput);

      const fLbl = document.createElement('label');
      fLbl.textContent = 'Compounding';
      const fSelect = document.createElement('select');
      for (const [val, text] of [
        ['monthly', 'Monthly (12/yr)'],
        ['daily', 'Daily (365/yr)'],
        ['quarterly', 'Quarterly (4/yr)'],
        ['annually', 'Annually (1/yr)']
      ]) {
        fSelect.append(new Option(text, val));
      }
      fLbl.append(fSelect);
      row2.append(yLbl, fLbl);

      const cLbl = document.createElement('label');
      cLbl.textContent = 'Monthly contribution (optional)';
      cLbl.style.display = 'block';
      cLbl.style.marginTop = '18px';
      const cInput = document.createElement('input');
      cInput.type = 'number';
      cInput.step = 'any';
      cInput.min = '0';
      cInput.value = '200';
      cLbl.append(cInput);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(row1, row2, cLbl, readings);
      const history = window.MMT.history(workspaceEl, 'For n months and monthly growth factor g = (1 + annual rate (%) ÷ 100 ÷ periods per year)^(periods per year ÷ 12), value = principal × g^n + monthly deposit × (g^n − 1) ÷ (g − 1). At 0%, add the deposits to principal.');

      function render() {
        setNotice('');
        history.update(false);
        try {
          const res = core.calculateCompoundInterest({
            principal: pInput.value,
            annualRate: rInput.value,
            years: yInput.value,
            frequency: fSelect.value,
            monthlyContribution: cInput.value
          });
          if (showValues) {
            showValues({
              'Future value': fmtMoney(res.futureValue),
              'Total contributed': fmtMoney(res.totalContributed),
              'Interest earned': fmtMoney(res.interestEarned),
              'Effective APY': res.effectiveAnnualRate.toFixed(2) + '%'
            }, true);
            history.update(true);
          }
        } catch (error) {
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      for (const el of [pInput, rInput, yInput, cInput]) {
        el.addEventListener('input', render, { signal: ctx.signal });
      }
      fSelect.addEventListener('change', render, { signal: ctx.signal });

      render();

      return () => {
        pInput.value = rInput.value = yInput.value = cInput.value = '';
      };
    }
  };
}());
