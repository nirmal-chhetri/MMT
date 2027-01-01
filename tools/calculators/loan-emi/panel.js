(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['loan-emi'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['loan-emi']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';

      const fmtMoney = n => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

      const topPair = document.createElement('div');
      topPair.className = 'pair';
      topPair.style.marginTop = '0';

      const pLbl = document.createElement('label');
      pLbl.textContent = 'Loan amount (principal)';
      const pInput = document.createElement('input');
      pInput.id = 'first';
      pInput.type = 'number';
      pInput.step = 'any';
      pInput.min = '1';
      pInput.value = '250000';
      pLbl.append(pInput);

      const rLbl = document.createElement('label');
      rLbl.textContent = 'Annual interest rate (%)';
      const rInput = document.createElement('input');
      rInput.id = 'second';
      rInput.type = 'number';
      rInput.step = 'any';
      rInput.min = '0';
      rInput.max = '100';
      rInput.value = '6.5';
      rLbl.append(rInput);
      topPair.append(pLbl, rLbl);

      const termPair = document.createElement('div');
      termPair.className = 'pair';

      const tLbl = document.createElement('label');
      tLbl.textContent = 'Loan tenure';
      const tInput = document.createElement('input');
      tInput.type = 'number';
      tInput.step = 'any';
      tInput.min = '1';
      tInput.value = '30';
      tLbl.append(tInput);

      const uLbl = document.createElement('label');
      uLbl.textContent = 'Tenure unit';
      const uSelect = document.createElement('select');
      uSelect.append(new Option('Years', 'years'), new Option('Months', 'months'));
      uLbl.append(uSelect);
      termPair.append(tLbl, uLbl);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(topPair, termPair, readings);
      const history = window.MMT.history(workspaceEl, 'Payment = principal × r ÷ (1 − (1 + r)^(−n)), where r = annual rate (%) ÷ 1200 and n = months. At 0%, divide principal by n.');

      function render() {
        setNotice('');
        history.update(false);
        try {
          const res = core.calculateLoanEmi({
            principal: pInput.value,
            annualRate: rInput.value,
            tenure: tInput.value,
            tenureUnit: uSelect.value
          });
          if (showValues) {
            showValues({
              'Monthly EMI': fmtMoney(res.monthlyEmi),
              'Total interest': fmtMoney(res.totalInterest),
              'Total payment': fmtMoney(res.totalPayment),
              'Payments': res.months.toLocaleString() + (res.months === 1 ? ' month' : ' months')
            }, true);
            history.update(true);
          }
        } catch (error) {
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      for (const el of [pInput, rInput, tInput]) {
        el.addEventListener('input', render, { signal: ctx.signal });
      }
      uSelect.addEventListener('change', render, { signal: ctx.signal });

      render();

      return () => {
        pInput.value = rInput.value = tInput.value = '';
      };
    }
  };
}());
