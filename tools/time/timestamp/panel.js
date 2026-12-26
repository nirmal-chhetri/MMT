(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['timestamp'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['timestamp']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';

      const bar = document.createElement('div');
      bar.className = 'pair';
      bar.style.marginTop = '0';

      const inputLbl = document.createElement('label');
      inputLbl.textContent = 'Timestamp or ISO date';
      const input = document.createElement('input');
      input.id = 'first';
      input.type = 'text';
      input.spellcheck = false;
      input.autocomplete = 'off';
      input.placeholder = '1700000000 or 2026-01-15T12:00:00Z';
      input.value = String(Math.floor(Date.now() / 1000));
      inputLbl.append(input);

      const unitLbl = document.createElement('label');
      unitLbl.textContent = 'Interpret numbers as';
      unitLbl.style.flex = '0 0 180px';
      const unitSelect = document.createElement('select');
      for (const [val, text] of [['auto', 'Auto (s / ms)'], ['seconds', 'Seconds'], ['milliseconds', 'Milliseconds']]) {
        unitSelect.append(new Option(text, val));
      }
      unitLbl.append(unitSelect);

      const nowBtn = document.createElement('button');
      nowBtn.type = 'button';
      nowBtn.className = 'primary';
      nowBtn.textContent = 'Now';

      bar.append(inputLbl, unitLbl, nowBtn);

      const readings = document.createElement('dl');
      readings.className = 'readings color-workspace';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(bar, readings);

      function render() {
        setNotice('');
        try {
          const res = core.parseTimestamp(input.value, unitSelect.value);
          const localStr = new Date(res.epochMs).toLocaleString(undefined, {
            dateStyle: 'medium',
            timeStyle: 'long'
          });
          if (showValues) {
            showValues({
              'Unix (seconds)': String(res.epochSeconds),
              'Unix (milliseconds)': String(res.epochMs),
              'ISO 8601 (UTC)': res.isoUtc,
              'UTC': res.utcString,
              'Local time': localStr,
              'Detected input': res.detectedUnit
            }, true);
          }
        } catch (error) {
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      input.addEventListener('input', render, { signal: ctx.signal });
      unitSelect.addEventListener('change', render, { signal: ctx.signal });
      nowBtn.addEventListener('click', () => {
        input.value = unitSelect.value === 'milliseconds' ? String(Date.now()) : String(Math.floor(Date.now() / 1000));
        render();
      }, { signal: ctx.signal });

      render();

      return () => {
        input.value = '';
      };
    }
  };
}());
