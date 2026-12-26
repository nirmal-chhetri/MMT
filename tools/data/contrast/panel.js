(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['contrast'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['contrast']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;
      const icon = ctx.icon;

      workspaceEl.className = 'color-workspace';

      const controls = document.createElement('div');
      controls.className = 'pair';
      controls.style.marginTop = '0';

      function makeColorInput(id, labelText, initial) {
        const wrap = document.createElement('div');
        wrap.style.flex = '1';
        const lbl = document.createElement('label');
        lbl.htmlFor = id;
        lbl.textContent = labelText;

        const row = document.createElement('div');
        row.className = 'color-row';
        row.style.marginTop = '6px';

        const picker = document.createElement('input');
        picker.type = 'color';
        picker.value = initial;
        picker.setAttribute('aria-label', 'Pick ' + labelText.toLowerCase());
        picker.style.flex = 'none';
        picker.style.width = '56px';
        picker.style.height = '44px';
        picker.style.padding = '3px';
        picker.style.margin = '0';

        const text = document.createElement('input');
        text.id = id;
        text.type = 'text';
        text.value = initial;
        text.spellcheck = false;
        text.autocomplete = 'off';
        text.style.margin = '0';

        row.append(picker, text);
        wrap.append(lbl, row);
        return { wrap, picker, text };
      }

      const fg = makeColorInput('hex', 'Foreground', '#191B21');
      const bg = makeColorInput('contrast-bg', 'Background', '#FFFFFF');

      const swapBtn = document.createElement('button');
      swapBtn.type = 'button';
      swapBtn.id = 'swap';
      swapBtn.className = 'icon-button';
      swapBtn.setAttribute('aria-label', 'Swap foreground and background colors');
      if (icon) swapBtn.append(icon('swap'));
      else swapBtn.textContent = '⇄';

      controls.append(fg.wrap, swapBtn, bg.wrap);

      const sampleCard = document.createElement('div');
      sampleCard.className = 'box';
      sampleCard.style.marginTop = '20px';
      sampleCard.style.padding = '20px';
      const sampleHeading = document.createElement('strong');
      sampleHeading.style.fontSize = '1.25rem';
      sampleHeading.textContent = 'Large text sample (18pt / 14pt bold)';
      const sampleBody = document.createElement('p');
      sampleBody.style.marginTop = '8px';
      sampleBody.textContent = 'Normal body text sample (16px) — verify readability offline.';
      sampleCard.append(sampleHeading, sampleBody);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(controls, sampleCard, readings);

      function render() {
        setNotice('');
        try {
          const res = core.evaluateContrast(fg.text.value, bg.text.value);
          fg.picker.value = res.foreground;
          bg.picker.value = res.background;
          sampleCard.style.color = res.foreground;
          sampleCard.style.backgroundColor = res.background;
          const badge = ok => (ok ? 'Pass' : 'Fail');
          if (showValues) {
            showValues({
              'Contrast ratio': res.ratioText,
              'WCAG AA Normal (>= 4.5:1)': badge(res.aaNormal),
              'WCAG AAA Normal (>= 7.0:1)': badge(res.aaaNormal),
              'WCAG AA Large (>= 3.0:1)': badge(res.aaLarge),
              'WCAG AAA Large (>= 4.5:1)': badge(res.aaaLarge),
              'UI Components (>= 3.0:1)': badge(res.aaUi)
            }, true);
          }
        } catch (error) {
          sampleCard.style.color = '';
          sampleCard.style.backgroundColor = '';
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      fg.text.addEventListener('input', render, { signal: ctx.signal });
      bg.text.addEventListener('input', render, { signal: ctx.signal });
      fg.picker.addEventListener('input', () => {
        fg.text.value = fg.picker.value.toUpperCase();
        render();
      }, { signal: ctx.signal });
      bg.picker.addEventListener('input', () => {
        bg.text.value = bg.picker.value.toUpperCase();
        render();
      }, { signal: ctx.signal });
      swapBtn.addEventListener('click', () => {
        const tmp = fg.text.value;
        fg.text.value = bg.text.value;
        bg.text.value = tmp;
        render();
      }, { signal: ctx.signal });

      render();

      return () => {
        fg.text.value = '';
        bg.text.value = '';
      };
    }
  };
}());
