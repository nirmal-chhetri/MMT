(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['lorem'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['lorem']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const copyResult = ctx.copyResult;

      let mode = 'paragraphs';

      const bar = document.createElement('div');
      bar.className = 'panel-bar';
      bar.style.flexWrap = 'wrap';
      bar.style.gap = '12px';

      const modeGroup = document.createElement('div');
      modeGroup.className = 'format';
      modeGroup.setAttribute('role', 'group');
      modeGroup.setAttribute('aria-label', 'Output unit');

      const modeBtns = new Map();
      for (const [id, label] of [['paragraphs', 'Paragraphs'], ['sentences', 'Sentences'], ['words', 'Words']]) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = label;
        btn.setAttribute('aria-pressed', String(id === mode));
        modeBtns.set(id, btn);
        modeGroup.append(btn);
      }

      const countLbl = document.createElement('label');
      countLbl.style.display = 'inline-flex';
      countLbl.style.alignItems = 'center';
      countLbl.style.gap = '8px';
      countLbl.textContent = 'Count';
      const countInput = document.createElement('input');
      countInput.id = 'first';
      countInput.type = 'number';
      countInput.min = '1';
      countInput.max = String(core.LIMITS[mode].max);
      countInput.value = '3';
      countInput.style.width = '88px';
      countInput.style.margin = '0';
      countLbl.append(countInput);

      const classicLbl = document.createElement('label');
      classicLbl.style.display = 'inline-flex';
      classicLbl.style.alignItems = 'center';
      classicLbl.style.gap = '6px';
      classicLbl.style.minHeight = '28px';
      classicLbl.style.cursor = 'pointer';
      const classicCb = document.createElement('input');
      classicCb.type = 'checkbox';
      classicCb.checked = true;
      classicLbl.append(classicCb, 'Start with "Lorem ipsum…"');

      bar.append(modeGroup, countLbl, classicLbl);

      const box = document.createElement('div');
      box.className = 'box';
      const boxTop = document.createElement('div');
      boxTop.className = 'box-top';
      const outLbl = document.createElement('label');
      outLbl.htmlFor = 'lorem-output';
      outLbl.textContent = 'Generated text';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'primary';
      copyBtn.textContent = 'Copy text';
      boxTop.append(outLbl, copyBtn);

      const canvas = document.createElement('div');
      canvas.className = 'canvas';
      const outArea = document.createElement('textarea');
      outArea.id = 'lorem-output';
      outArea.readOnly = true;
      canvas.append(outArea);

      const boxBottom = document.createElement('div');
      boxBottom.className = 'box-bottom';
      const statsSpan = document.createElement('span');
      const limitSpan = document.createElement('span');
      boxBottom.append(statsSpan, limitSpan);
      box.append(boxTop, canvas, boxBottom);

      workspaceEl.append(bar, box);

      function render() {
        setNotice('');
        const lim = core.LIMITS[mode];
        countInput.max = String(lim.max);
        limitSpan.textContent = `1–${lim.max} ${mode}`;
        try {
          const rawCount = countInput.value === '' ? NaN : countInput.valueAsNumber;
          const res = core.generateLorem({
            mode,
            count: rawCount,
            startClassic: classicCb.checked
          });
          outArea.value = res.text;
          copyBtn.disabled = false;
          statsSpan.textContent = `${res.words.toLocaleString()} words · ${res.characters.toLocaleString()} chars`;
        } catch (error) {
          outArea.value = '';
          statsSpan.textContent = '';
          copyBtn.disabled = true;
          setNotice(error.message);
        }
      }

      for (const [id, btn] of modeBtns) {
        btn.addEventListener('click', () => {
          mode = id;
          for (const [otherId, otherBtn] of modeBtns) {
            otherBtn.setAttribute('aria-pressed', String(otherId === mode));
          }
          countInput.value = mode === 'words' ? '50' : mode === 'sentences' ? '5' : '3';
          render();
        }, { signal: ctx.signal });
      }

      countInput.addEventListener('input', render, { signal: ctx.signal });
      classicCb.addEventListener('change', render, { signal: ctx.signal });
      copyBtn.addEventListener('click', () => copyResult && copyResult(outArea), { signal: ctx.signal });

      render();

      return () => {
        outArea.value = '';
      };
    }
  };
}());
