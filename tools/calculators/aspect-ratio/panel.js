(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['aspect-ratio'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['aspect-ratio']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';

      const basePair = document.createElement('div');
      basePair.className = 'pair';
      basePair.style.marginTop = '0';

      const wLbl = document.createElement('label');
      wLbl.textContent = 'Width (W1)';
      const wInput = document.createElement('input');
      wInput.id = 'first';
      wInput.type = 'number';
      wInput.min = '1';
      wInput.step = 'any';
      wInput.value = '1920';
      wLbl.append(wInput);

      const hLbl = document.createElement('label');
      hLbl.textContent = 'Height (H1)';
      const hInput = document.createElement('input');
      hInput.id = 'second';
      hInput.type = 'number';
      hInput.min = '1';
      hInput.step = 'any';
      hInput.value = '1080';
      hLbl.append(hInput);

      basePair.append(wLbl, hLbl);

      const presets = document.createElement('div');
      presets.className = 'panel-bar';
      presets.style.flexWrap = 'wrap';
      presets.style.gap = '10px';
      presets.style.marginTop = '12px';

      for (const [ratio] of core.PRESETS) {
        const [rw, rh] = ratio.split(':').map(Number);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'link';
        btn.textContent = ratio;
        btn.addEventListener('click', () => {
          const factor = ratio === '16:9' ? 120 : ratio === '9:16' ? 120 : 200;
          wInput.value = String(rw * factor);
          hInput.value = String(rh * factor);
          syncTargetFromWidth();
        }, { signal: ctx.signal });
        presets.append(btn);
      }

      const scalePair = document.createElement('div');
      scalePair.className = 'pair';

      const twLbl = document.createElement('label');
      twLbl.textContent = 'Scaled width (W2)';
      const twInput = document.createElement('input');
      twInput.type = 'number';
      twInput.min = '1';
      twInput.step = 'any';
      twInput.value = '1280';
      twLbl.append(twInput);

      const thLbl = document.createElement('label');
      thLbl.textContent = 'Scaled height (H2)';
      const thInput = document.createElement('input');
      thInput.type = 'number';
      thInput.min = '1';
      thInput.step = 'any';
      thInput.value = '720';
      thLbl.append(thInput);

      scalePair.append(twLbl, thLbl);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(basePair, presets, scalePair, readings);
      const history = window.MMT.history(workspaceEl, 'W1 ÷ H1 = W2 ÷ H2 before rounding the scaled dimensions.');

      let scaleError = '';

      function renderReadings() {
        setNotice('');
        history.update(false);
        try {
          const info = core.simplifyRatio(wInput.valueAsNumber, hInput.valueAsNumber);
          const values = {
            'Aspect ratio': info.ratioText,
            'Decimal ratio': String(info.decimal),
            'Orientation': info.orientation,
            'Preset': info.preset
          };
          if (!scaleError && twInput.value && thInput.value) {
            values['Scaled size'] = `${twInput.value} × ${thInput.value}`;
          }
          if (showValues) showValues(values, true);
          history.update(!scaleError);
          if (scaleError) setNotice(scaleError);
        } catch (error) {
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      function syncTargetFromWidth() {
        if (!twInput.value.trim()) {
          thInput.value = '';
          scaleError = '';
          renderReadings();
          return;
        }
        try {
          thInput.value = String(core.scaleHeight(wInput.valueAsNumber, hInput.valueAsNumber, twInput.valueAsNumber));
          scaleError = '';
        } catch (error) {
          thInput.value = '';
          scaleError = error.message;
        }
        renderReadings();
      }

      function syncTargetFromHeight() {
        if (!thInput.value.trim()) {
          twInput.value = '';
          scaleError = '';
          renderReadings();
          return;
        }
        try {
          twInput.value = String(core.scaleWidth(wInput.valueAsNumber, hInput.valueAsNumber, thInput.valueAsNumber));
          scaleError = '';
        } catch (error) {
          twInput.value = '';
          scaleError = error.message;
        }
        renderReadings();
      }

      wInput.addEventListener('input', syncTargetFromWidth, { signal: ctx.signal });
      hInput.addEventListener('input', syncTargetFromWidth, { signal: ctx.signal });
      twInput.addEventListener('input', syncTargetFromWidth, { signal: ctx.signal });
      thInput.addEventListener('input', syncTargetFromHeight, { signal: ctx.signal });

      renderReadings();

      return () => {
        wInput.value = '';
        hInput.value = '';
        twInput.value = '';
        thInput.value = '';
      };
    }
  };
}());
