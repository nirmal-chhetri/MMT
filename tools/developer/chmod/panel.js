(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['chmod'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['chmod']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      workspaceEl.className = 'numbers-workspace';

      const pair = document.createElement('div');
      pair.className = 'pair';
      pair.style.marginTop = '0';

      const octLbl = document.createElement('label');
      octLbl.textContent = 'Octal (000–777)';
      const octInput = document.createElement('input');
      octInput.id = 'first';
      octInput.type = 'text';
      octInput.spellcheck = false;
      octInput.autocomplete = 'off';
      octInput.value = '755';
      octLbl.append(octInput);

      const symLbl = document.createElement('label');
      symLbl.textContent = 'Symbolic (rwxr-xr-x)';
      const symInput = document.createElement('input');
      symInput.id = 'second';
      symInput.type = 'text';
      symInput.spellcheck = false;
      symInput.autocomplete = 'off';
      symInput.value = 'rwxr-xr-x';
      symLbl.append(symInput);

      pair.append(octLbl, symLbl);

      const presets = document.createElement('div');
      presets.className = 'panel-bar';
      presets.style.flexWrap = 'wrap';
      presets.style.gap = '10px';
      presets.style.marginTop = '12px';

      const grid = document.createElement('div');
      grid.className = 'chmod-grid';

      const boxes = {};
      const roleLabels = [['owner', 'Owner'], ['group', 'Group'], ['other', 'Other']];
      const permLabels = [['r', 'Read (4)'], ['w', 'Write (2)'], ['x', 'Execute (1)']];

      for (const [role, title] of roleLabels) {
        const fs = document.createElement('fieldset');
        fs.className = 'chmod-col';
        const leg = document.createElement('legend');
        leg.textContent = title;
        fs.append(leg);
        boxes[role] = {};
        for (const [perm, labelText] of permLabels) {
          const lbl = document.createElement('label');
          lbl.className = 'chmod-check';
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.setAttribute('aria-label', `${title} ${labelText}`);
          lbl.append(cb, labelText);
          fs.append(lbl);
          boxes[role][perm] = cb;
        }
        grid.append(fs);
      }

      const readings = document.createElement('dl');
      readings.className = 'readings color-workspace';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(pair, presets, grid, readings);

      function applyState(res, source) {
        if (source !== 'octal') octInput.value = res.octal;
        if (source !== 'symbolic') symInput.value = res.symbolic;
        for (const role of core.ROLES) {
          boxes[role].r.checked = res.bits[role].r;
          boxes[role].w.checked = res.bits[role].w;
          boxes[role].x.checked = res.bits[role].x;
        }
        setNotice('');
        if (showValues) {
          showValues({
            'Octal': res.octal,
            'Symbolic': res.symbolic,
            'Command': res.command
          }, true);
        }
      }

      function onError(err) {
        if (showValues) showValues({});
        setNotice(err.message);
      }

      for (const p of core.PRESETS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'link';
        btn.textContent = p;
        btn.setAttribute('aria-label', `Set chmod preset ${p}`);
        btn.addEventListener('click', () => {
          applyState(core.fromOctal(p), 'preset');
        }, { signal: ctx.signal });
        presets.append(btn);
      }

      octInput.addEventListener('input', () => {
        try { applyState(core.fromOctal(octInput.value), 'octal'); }
        catch (e) { onError(e); }
      }, { signal: ctx.signal });

      symInput.addEventListener('input', () => {
        try { applyState(core.fromSymbolic(symInput.value), 'symbolic'); }
        catch (e) { onError(e); }
      }, { signal: ctx.signal });

      for (const role of core.ROLES) {
        for (const perm of ['r', 'w', 'x']) {
          boxes[role][perm].addEventListener('change', () => {
            const bits = {};
            for (const r of core.ROLES) {
              bits[r] = { r: boxes[r].r.checked, w: boxes[r].w.checked, x: boxes[r].x.checked };
            }
            applyState(core.fromBits(bits), 'boxes');
          }, { signal: ctx.signal });
        }
      }

      applyState(core.fromOctal('755'), 'init');

      return () => {
        octInput.value = '';
        symInput.value = '';
      };
    }
  };
}());
