(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['uuid'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['uuid']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const copyResult = ctx.copyResult;
      const showValues = ctx.showValues;

      let version = 'v4';

      const bar = document.createElement('div');
      bar.className = 'panel-bar';

      const formatGroup = document.createElement('div');
      formatGroup.className = 'format';
      formatGroup.setAttribute('role', 'group');
      formatGroup.setAttribute('aria-label', 'Identifier format');

      const modes = [
        ['v4', 'UUID v4'],
        ['v7', 'UUID v7'],
        ['ulid', 'ULID']
      ];
      const modeBtns = new Map();
      for (const [id, label] of modes) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = label;
        btn.setAttribute('aria-pressed', id === version ? 'true' : 'false');
        modeBtns.set(id, btn);
        formatGroup.append(btn);
      }

      const controls = document.createElement('div');
      controls.className = 'pair';
      controls.style.marginTop = '0';

      const countLbl = document.createElement('label');
      countLbl.textContent = 'Count';
      countLbl.style.width = '90px';
      const countInput = document.createElement('input');
      countInput.type = 'number';
      countInput.id = 'first';
      countInput.min = '1';
      countInput.max = String(core.MAX_COUNT);
      countInput.value = '5';
      countInput.style.marginTop = '0';
      countLbl.append(countInput);

      function makeToggle(text) {
        const lbl = document.createElement('label');
        lbl.style.display = 'inline-flex';
        lbl.style.alignItems = 'center';
        lbl.style.gap = '6px';
        lbl.style.cursor = 'pointer';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.style.width = 'auto';
        cb.style.margin = '0';
        lbl.append(cb, text);
        return { lbl, cb };
      }
      const upper = makeToggle('Uppercase');
      const noHyphens = makeToggle('No hyphens');

      const genBtn = document.createElement('button');
      genBtn.type = 'button';
      genBtn.className = 'primary';
      genBtn.textContent = 'Generate';

      bar.append(formatGroup, countLbl, upper.lbl, noHyphens.lbl, genBtn);

      const editors = document.createElement('div');
      editors.className = 'editors';

      const outBox = document.createElement('div');
      outBox.className = 'box';
      const outTop = document.createElement('div');
      outTop.className = 'box-top';
      const outLabel = document.createElement('label');
      outLabel.htmlFor = 'uuid-output';
      outLabel.textContent = 'Generated IDs';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'primary';
      copyBtn.textContent = 'Copy all';
      outTop.append(outLabel, copyBtn);

      const outCanvas = document.createElement('div');
      outCanvas.className = 'canvas';
      const outArea = document.createElement('textarea');
      outArea.id = 'uuid-output';
      outArea.readOnly = true;
      outArea.className = 'large';
      outCanvas.append(outArea);
      outBox.append(outTop, outCanvas);

      const inspectBox = document.createElement('div');
      inspectBox.className = 'box';
      const inspectTop = document.createElement('div');
      inspectTop.className = 'box-top';
      const inspectLabel = document.createElement('label');
      inspectLabel.htmlFor = 'uuid-inspect';
      inspectLabel.textContent = 'Inspect UUID / ULID';
      inspectTop.append(inspectLabel);

      const inspectCanvas = document.createElement('div');
      inspectCanvas.className = 'canvas';
      inspectCanvas.style.minHeight = '90px';
      const inspectInput = document.createElement('textarea');
      inspectInput.id = 'uuid-inspect';
      inspectInput.placeholder = 'Paste a UUID or ULID to inspect its version and timestamp…';
      inspectInput.spellcheck = false;
      inspectCanvas.append(inspectInput);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');
      readings.style.padding = '16px';
      readings.style.marginTop = '0';
      inspectBox.append(inspectTop, inspectCanvas, readings);

      editors.append(outBox, inspectBox);
      workspaceEl.append(bar, editors);

      function renderBatch() {
        setNotice('');
        const isUlid = version === 'ulid';
        upper.cb.disabled = isUlid;
        noHyphens.cb.disabled = isUlid;
        try {
          const items = core.generateBatch({
            version,
            count: countInput.value.trim() === '' ? NaN : countInput.valueAsNumber,
            uppercase: upper.cb.checked,
            noHyphens: noHyphens.cb.checked
          });
          outArea.value = items.join('\n');
          copyBtn.disabled = false;
          if (!inspectInput.value.trim()) {
            inspectInput.value = items[0];
            renderInspect();
          }
        } catch (error) {
          outArea.value = '';
          copyBtn.disabled = true;
          setNotice(error.message);
        }
      }

      function renderInspect() {
        const val = inspectInput.value.trim();
        if (!val) {
          if (showValues) showValues({});
          return;
        }
        try {
          const info = core.inspectId(val);
          if (showValues) showValues(info, true);
        } catch (error) {
          if (showValues) showValues({ Status: error.message });
        }
      }

      for (const [id, btn] of modeBtns) {
        btn.addEventListener('click', () => {
          version = id;
          for (const [otherId, otherBtn] of modeBtns) {
            otherBtn.setAttribute('aria-pressed', otherId === version ? 'true' : 'false');
          }
          inspectInput.value = '';
          renderBatch();
        }, { signal: ctx.signal });
      }

      for (const el of [countInput, upper.cb, noHyphens.cb]) {
        el.addEventListener('input', renderBatch, { signal: ctx.signal });
      }
      genBtn.addEventListener('click', () => {
        inspectInput.value = '';
        renderBatch();
      }, { signal: ctx.signal });
      inspectInput.addEventListener('input', renderInspect, { signal: ctx.signal });
      copyBtn.addEventListener('click', () => copyResult && copyResult(outArea), { signal: ctx.signal });

      renderBatch();

      return () => {
        outArea.value = '';
        inspectInput.value = '';
      };
    }
  };
}());
