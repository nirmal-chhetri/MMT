(() => {
  const mmt = window.MMT;
  const { element, field, button } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    let mode = 'fd';

    const modeBar = element('div', '', 'panel-actions');
    const fdBtn = button('Fixed Deposit (FD)', () => setMode('fd'), true);
    const rdBtn = button('Recurring Deposit (RD)', () => setMode('rd'), false);
    modeBar.append(fdBtn, rdBtn);

    const fields = element('div', '', 'fields');
    const amtIn = field(fields, 'Principal amount', { type: 'number', min: '1', step: 'any', value: '100000' });
    const rateIn = field(fields, 'Annual interest rate (%)', { type: 'number', min: '0', max: '50', step: '0.05', value: '7.1' });
    const tenureIn = field(fields, 'Tenure (years)', { type: 'number', min: '0.25', max: '50', step: 'any', value: '5' });
    const compSel = field(fields, 'Compounding (FD)', {}, 'select');
    [['Quarterly (4/yr)', '4'], ['Half-yearly (2/yr)', '2'], ['Annually (1/yr)', '1'], ['Monthly (12/yr)', '12']].forEach(([l, v]) => {
      compSel.add(new Option(l, v, v === '4', v === '4'));
    });

    const readings = element('dl', '', 'readings');
    readings.style.display = 'grid';
    readings.style.gridTemplateColumns = 'repeat(auto-fit, minmax(135px, 1fr))';
    readings.style.gap = '10px';
    readings.style.margin = '0';

    function makeReading(label, initial) {
      const wrap = element('div');
      wrap.style.padding = '10px';
      wrap.style.background = 'var(--surface)';
      wrap.style.border = '1px solid var(--line)';
      wrap.style.borderRadius = '10px';
      const dt = element('dt', label);
      dt.style.fontSize = '0.78rem';
      dt.style.color = 'var(--secondary)';
      const dd = element('dd', initial);
      dd.style.margin = '4px 0 0';
      dd.style.fontSize = '1.1rem';
      dd.style.fontWeight = '700';
      dd.style.fontVariantNumeric = 'tabular-nums';
      wrap.append(dt, dd);
      readings.append(wrap);
      return dd;
    }

    const invOut = makeReading('Total invested', '—');
    const intOut = makeReading('Interest earned', '—');
    const matOut = makeReading('Maturity value', '—');
    const effOut = makeReading('Effective yield', '—');

    const copyTarget = element('span', '');
    copyTarget.hidden = true;
    const actions = element('div', '', 'panel-actions');
    const copyBtn = button('Copy summary', () => ctx.copyResult(copyTarget));
    actions.append(copyBtn);

    const tableWrap = element('div');
    tableWrap.style.overflowX = 'auto';
    tableWrap.style.maxWidth = '100%';
    const table = element('table');
    tableWrap.append(table);

    function fmt(n) {
      return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function update() {
      try {
        let res;
        if (mode === 'fd') {
          res = core.calculateFD({
            principal: amtIn.valueAsNumber,
            annualRate: rateIn.valueAsNumber,
            years: tenureIn.valueAsNumber,
            compoundingPerYear: Number(compSel.value)
          });
          effOut.textContent = res.effectiveYieldPct.toFixed(2) + '%';
        } else {
          res = core.calculateRD({
            monthlyDeposit: amtIn.valueAsNumber,
            annualRate: rateIn.valueAsNumber,
            months: tenureIn.valueAsNumber
          });
          effOut.textContent = 'Quarterly';
        }
        invOut.textContent = fmt(res.invested);
        intOut.textContent = fmt(res.interest);
        matOut.textContent = fmt(res.maturity);
        copyTarget.textContent = (mode === 'fd' ? 'FD' : 'RD')
          + ' Invested: ' + fmt(res.invested)
          + ' | Interest: ' + fmt(res.interest)
          + ' | Maturity: ' + fmt(res.maturity);
        copyBtn.disabled = false;

        table.replaceChildren();
        const thead = element('thead');
        const htr = element('tr');
        ['Year', 'Invested', 'Interest', 'Balance'].forEach(h => htr.append(element('th', h)));
        thead.append(htr);
        const tbody = element('tbody');
        for (const row of res.schedule) {
          const tr = element('tr');
          tr.append(
            element('td', String(row.year)),
            element('td', fmt(row.invested)),
            element('td', fmt(row.interest)),
            element('td', fmt(row.balance))
          );
          tbody.append(tr);
        }
        table.append(thead, tbody);
        ctx.setNotice('Estimate excludes TDS/income tax and bank-specific rounding rules.');
      } catch (err) {
        copyBtn.disabled = true;
        invOut.textContent = intOut.textContent = matOut.textContent = effOut.textContent = '—';
        table.replaceChildren();
        ctx.setNotice(err.message);
      }
    }

    function setMode(next) {
      mode = next;
      fdBtn.className = mode === 'fd' ? 'primary' : 'link';
      rdBtn.className = mode === 'rd' ? 'primary' : 'link';
      fdBtn.setAttribute('aria-pressed', String(mode === 'fd'));
      rdBtn.setAttribute('aria-pressed', String(mode === 'rd'));
      compSel.parentElement.hidden = mode !== 'fd';
      if (mode === 'fd') {
        amtIn.parentElement.firstChild.textContent = 'Principal amount';
        amtIn.value = '100000';
        tenureIn.parentElement.firstChild.textContent = 'Tenure (years)';
        tenureIn.value = '5';
        tenureIn.step = 'any';
      } else {
        amtIn.parentElement.firstChild.textContent = 'Monthly deposit';
        amtIn.value = '5000';
        tenureIn.parentElement.firstChild.textContent = 'Tenure (months)';
        tenureIn.value = '36';
        tenureIn.step = '1';
      }
      update();
    }

    amtIn.oninput = update;
    rateIn.oninput = update;
    tenureIn.oninput = update;
    compSel.onchange = update;

    root.append(modeBar, fields, readings, actions, copyTarget, tableWrap);
    setMode('fd');
  }

  (mmt.panels ??= {})['fd-rd-calc'] = { mount };
})();
