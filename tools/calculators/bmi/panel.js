(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['bmi'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['bmi']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';
      let mode = 'metric';

      const bar = document.createElement('div');
      bar.className = 'panel-bar';
      const toggle = document.createElement('div');
      toggle.className = 'format';
      toggle.setAttribute('role', 'group');
      toggle.setAttribute('aria-label', 'Unit system');

      const btnMetric = document.createElement('button');
      btnMetric.type = 'button';
      btnMetric.textContent = 'Metric (cm, kg)';
      btnMetric.setAttribute('aria-pressed', 'true');

      const btnImperial = document.createElement('button');
      btnImperial.type = 'button';
      btnImperial.textContent = 'Imperial (ft/in, lb)';
      btnImperial.setAttribute('aria-pressed', 'false');

      toggle.append(btnMetric, btnImperial);
      bar.append(toggle);

      const metricPair = document.createElement('div');
      metricPair.className = 'pair';
      metricPair.style.marginTop = '0';

      const cmLbl = document.createElement('label');
      cmLbl.textContent = 'Height (cm)';
      const cmInput = document.createElement('input');
      cmInput.id = 'first';
      cmInput.type = 'number';
      cmInput.step = 'any';
      cmInput.min = '30';
      cmInput.max = '300';
      cmInput.value = '175';
      cmLbl.append(cmInput);

      const kgLbl = document.createElement('label');
      kgLbl.textContent = 'Weight (kg)';
      const kgInput = document.createElement('input');
      kgInput.id = 'second';
      kgInput.type = 'number';
      kgInput.step = 'any';
      kgInput.min = '1';
      kgInput.max = '700';
      kgInput.value = '70';
      kgLbl.append(kgInput);
      metricPair.append(cmLbl, kgLbl);

      const impPair = document.createElement('div');
      impPair.className = 'pair';
      impPair.style.marginTop = '0';
      impPair.hidden = true;

      const ftLbl = document.createElement('label');
      ftLbl.textContent = 'Feet (ft)';
      const ftInput = document.createElement('input');
      ftInput.type = 'number';
      ftInput.step = '1';
      ftInput.min = '1';
      ftInput.max = '9';
      ftInput.value = '5';
      ftLbl.append(ftInput);

      const inLbl = document.createElement('label');
      inLbl.textContent = 'Inches (in)';
      const inInput = document.createElement('input');
      inInput.type = 'number';
      inInput.step = 'any';
      inInput.min = '0';
      inInput.max = '11.9';
      inInput.value = '9';
      inLbl.append(inInput);

      const lbLbl = document.createElement('label');
      lbLbl.textContent = 'Weight (lb)';
      const lbInput = document.createElement('input');
      lbInput.type = 'number';
      lbInput.step = 'any';
      lbInput.min = '2';
      lbInput.max = '1545';
      lbInput.value = '154';
      lbLbl.append(lbInput);
      impPair.append(ftLbl, inLbl, lbLbl);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(bar, metricPair, impPair, readings);
      const history = window.MMT.history(workspaceEl, 'BMI = weight in kg ÷ (height in meters)².');

      function render() {
        setNotice('');
        history.update(false);
        try {
          const res = mode === 'metric'
            ? core.calculateBmiMetric(cmInput.value, kgInput.value)
            : core.calculateBmiImperial(ftInput.value, inInput.value, lbInput.value);
          if (showValues) {
            showValues({
              'BMI': res.bmiText,
              'Category (WHO)': res.category,
              'Healthy weight range': res.healthyRangeText,
              'Height (m)': res.heightMeters + ' m'
            }, true);
            history.update(true);
          }
        } catch (error) {
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      function setMode(next) {
        mode = next;
        const isMetric = mode === 'metric';
        btnMetric.setAttribute('aria-pressed', String(isMetric));
        btnImperial.setAttribute('aria-pressed', String(!isMetric));
        metricPair.hidden = !isMetric;
        impPair.hidden = isMetric;
        render();
      }

      btnMetric.addEventListener('click', () => setMode('metric'), { signal: ctx.signal });
      btnImperial.addEventListener('click', () => setMode('imperial'), { signal: ctx.signal });
      for (const el of [cmInput, kgInput, ftInput, inInput, lbInput]) {
        el.addEventListener('input', render, { signal: ctx.signal });
      }

      render();

      return () => {
        cmInput.value = kgInput.value = ftInput.value = inInput.value = lbInput.value = '';
      };
    }
  };
}());
