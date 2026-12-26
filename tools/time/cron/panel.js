(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['cron'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['cron']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';

      const exprLbl = document.createElement('label');
      exprLbl.textContent = 'Cron expression (5 fields, UTC)';
      const exprInput = document.createElement('input');
      exprInput.id = 'first';
      exprInput.type = 'text';
      exprInput.spellcheck = false;
      exprInput.autocomplete = 'off';
      exprInput.value = '*/15 * * * *';
      exprLbl.append(exprInput);

      const presets = document.createElement('div');
      presets.className = 'panel-bar';
      presets.style.flexWrap = 'wrap';
      presets.style.gap = '10px';
      presets.style.marginTop = '12px';

      for (const [label, val] of [
        ['Every 15 min', '*/15 * * * *'],
        ['Daily 09:00 UTC', '0 9 * * *'],
        ['Weekdays 08:30 UTC', '30 8 * * MON-FRI'],
        ['Monthly 1st', '0 0 1 * *'],
        ['Feb 29 (leap)', '0 0 29 2 *']
      ]) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'link';
        btn.textContent = label;
        btn.addEventListener('click', () => {
          exprInput.value = val;
          render();
        }, { signal: ctx.signal });
        presets.append(btn);
      }

      const summaryBox = document.createElement('div');
      summaryBox.className = 'box';
      summaryBox.style.padding = '16px 18px';
      summaryBox.style.marginTop = '12px';
      const summaryLabel = document.createElement('div');
      summaryLabel.className = 'description';
      summaryLabel.style.marginTop = '0';
      summaryLabel.textContent = 'Schedule summary';
      const summaryText = document.createElement('p');
      summaryText.style.fontWeight = '580';
      summaryText.style.marginTop = '4px';
      summaryBox.append(summaryLabel, summaryText);

      const readings = document.createElement('dl');
      readings.className = 'readings color-workspace';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(exprLbl, presets, summaryBox, readings);

      function render() {
        setNotice('');
        try {
          const info = core.explainCron(exprInput.value);
          const runs = core.nextCronRuns(exprInput.value, new Date(), 5);
          summaryText.textContent = info.summary;
          const display = {};
          runs.forEach((iso, idx) => {
            display['Next run #' + (idx + 1) + ' (UTC)'] = iso;
          });
          if (showValues) showValues(display, true);
          if (runs.length < 5) {
            setNotice(`Found ${runs.length} matching UTC ${runs.length === 1 ? 'run' : 'runs'} within the 8-year search horizon.`);
          }
        } catch (error) {
          summaryText.textContent = '—';
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      exprInput.addEventListener('input', render, { signal: ctx.signal });
      render();

      return () => {
        exprInput.value = '';
      };
    }
  };
}());
