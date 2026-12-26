(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['date-diff'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['date-diff']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;
      const icon = ctx.icon;

      workspaceEl.className = 'numbers-workspace';

      const pair = document.createElement('div');
      pair.className = 'pair';
      pair.style.marginTop = '0';

      const fmtLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const now = new Date();
      const todayIso = fmtLocal(now);
      const nextMonth = fmtLocal(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30));

      const startLbl = document.createElement('label');
      startLbl.textContent = 'Start date';
      const startInput = document.createElement('input');
      startInput.id = 'first';
      startInput.type = 'date';
      startInput.value = todayIso;
      startLbl.append(startInput);

      const swapBtn = document.createElement('button');
      swapBtn.type = 'button';
      swapBtn.id = 'swap';
      swapBtn.className = 'icon-button';
      swapBtn.setAttribute('aria-label', 'Swap start and end dates');
      if (icon) swapBtn.append(icon('swap'));
      else swapBtn.textContent = '⇄';

      const endLbl = document.createElement('label');
      endLbl.textContent = 'End date';
      const endInput = document.createElement('input');
      endInput.id = 'second';
      endInput.type = 'date';
      endInput.value = nextMonth;
      endLbl.append(endInput);

      pair.append(startLbl, swapBtn, endLbl);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(pair, readings);

      function render() {
        setNotice('');
        if (!startInput.value || !endInput.value) {
          if (showValues) showValues({});
          setNotice('Choose both a start date and an end date.');
          return;
        }
        try {
          const res = core.dateDiff(startInput.value, endInput.value);
          if (showValues) {
            showValues({
              'Calendar difference': res.calendarText,
              'Total days': res.totalDays.toLocaleString(),
              'Weeks & days': res.totalWeeksText,
              'Total hours': res.totalHours.toLocaleString()
            }, true);
          }
        } catch (error) {
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      startInput.addEventListener('input', render, { signal: ctx.signal });
      endInput.addEventListener('input', render, { signal: ctx.signal });
      swapBtn.addEventListener('click', () => {
        const tmp = startInput.value;
        startInput.value = endInput.value;
        endInput.value = tmp;
        render();
      }, { signal: ctx.signal });

      render();

      return () => {
        startInput.value = '';
        endInput.value = '';
      };
    }
  };
}());
