(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['age'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['age']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';

      const fmtLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const todayIso = () => fmtLocal(new Date());

      const pair = document.createElement('div');
      pair.className = 'pair';
      pair.style.marginTop = '0';

      const dobLbl = document.createElement('label');
      dobLbl.textContent = 'Date of birth';
      const dobInput = document.createElement('input');
      dobInput.id = 'first';
      dobInput.type = 'date';
      dobInput.value = '1995-06-15';
      dobLbl.append(dobInput);

      const asOfLbl = document.createElement('label');
      asOfLbl.textContent = 'Age as of date';
      const asOfInput = document.createElement('input');
      asOfInput.id = 'second';
      asOfInput.type = 'date';
      asOfInput.value = todayIso();
      asOfLbl.append(asOfInput);

      const todayBtn = document.createElement('button');
      todayBtn.type = 'button';
      todayBtn.className = 'link';
      todayBtn.textContent = 'Today';
      todayBtn.setAttribute('aria-label', 'Reset target date to today');

      pair.append(dobLbl, asOfLbl, todayBtn);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(pair, readings);

      function render() {
        setNotice('');
        if (!dobInput.value || !asOfInput.value) {
          if (showValues) showValues({});
          setNotice('Choose both a date of birth and a target date.');
          return;
        }
        try {
          const res = core.calculateAge(dobInput.value, asOfInput.value);
          if (showValues) {
            showValues({
              'Exact age': res.ageText,
              'Next birthday': res.nextBirthdayText,
              'Total days': res.totalDays.toLocaleString(),
              'Total weeks': res.totalWeeksText,
              'Total months': res.totalMonths.toLocaleString(),
              'Born on': res.bornWeekday
            }, true);
          }
        } catch (error) {
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      dobInput.addEventListener('input', render, { signal: ctx.signal });
      asOfInput.addEventListener('input', render, { signal: ctx.signal });
      todayBtn.addEventListener('click', () => {
        asOfInput.value = todayIso();
        render();
      }, { signal: ctx.signal });

      render();

      return () => {
        dobInput.value = '';
        asOfInput.value = '';
      };
    }
  };
}());
