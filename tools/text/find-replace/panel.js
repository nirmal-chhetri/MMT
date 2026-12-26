(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  const SAMPLE_TEXT = 'MMT runs locally. Local tools keep local data private on your device.';

  window.MMT.panels['find-replace'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['find-replace']);
      const setNotice = ctx.setNotice || (m => { if (ctx.noticeEl) ctx.noticeEl.textContent = m; });
      const copyResult = ctx.copyResult;

      const pair = document.createElement('div');
      pair.className = 'pair';
      pair.style.marginTop = '0';

      const findLbl = document.createElement('label');
      findLbl.textContent = 'Find';
      const findInput = document.createElement('input');
      findInput.id = 'first';
      findInput.type = 'text';
      findInput.spellcheck = false;
      findInput.autocomplete = 'off';
      findInput.placeholder = 'Text to find…';
      findLbl.append(findInput);

      const repLbl = document.createElement('label');
      repLbl.textContent = 'Replace with';
      const repInput = document.createElement('input');
      repInput.id = 'second';
      repInput.type = 'text';
      repInput.spellcheck = false;
      repInput.autocomplete = 'off';
      repInput.placeholder = 'Replacement text…';
      repLbl.append(repInput);

      pair.append(findLbl, repLbl);

      const opts = document.createElement('div');
      opts.className = 'panel-bar';
      opts.style.flexWrap = 'wrap';
      opts.style.gap = '14px';
      opts.style.marginTop = '12px';

      function makeCheck(labelText) {
        const lbl = document.createElement('label');
        lbl.className = 'check-row';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        lbl.append(cb, labelText);
        return { lbl, cb };
      }
      const matchCase = makeCheck('Case sensitive');
      const wholeWord = makeCheck('Whole word');

      const actions = document.createElement('div');
      actions.className = 'panel-actions';
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'link';
      sampleBtn.textContent = 'Try example';
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'link';
      clearBtn.textContent = 'Clear';
      clearBtn.hidden = true;
      actions.append(sampleBtn, clearBtn);
      opts.append(matchCase.lbl, wholeWord.lbl, actions);

      const editors = document.createElement('div');
      editors.className = 'editors';

      const inBox = document.createElement('div');
      inBox.className = 'box';
      const inTop = document.createElement('div');
      inTop.className = 'box-top';
      const inLbl = document.createElement('label');
      inLbl.htmlFor = 'input';
      inLbl.textContent = 'Source text';
      inTop.append(inLbl);
      const inCanvas = document.createElement('div');
      inCanvas.className = 'canvas';
      const srcArea = document.createElement('textarea');
      srcArea.id = 'input';
      srcArea.spellcheck = false;
      srcArea.placeholder = 'Paste source text here…';
      inCanvas.append(srcArea);
      const inBottom = document.createElement('div');
      inBottom.className = 'box-bottom';
      const matchSpan = document.createElement('span');
      matchSpan.setAttribute('aria-live', 'polite');
      const limitSpan = document.createElement('span');
      limitSpan.textContent = 'Up to 400,000 bytes';
      inBottom.append(matchSpan, limitSpan);
      inBox.append(inTop, inCanvas, inBottom);

      const outBox = document.createElement('div');
      outBox.className = 'box';
      const outTop = document.createElement('div');
      outTop.className = 'box-top';
      const outLbl = document.createElement('label');
      outLbl.htmlFor = 'result';
      outLbl.textContent = 'Result';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'primary';
      copyBtn.textContent = 'Copy result';
      copyBtn.disabled = true;
      outTop.append(outLbl, copyBtn);
      const outCanvas = document.createElement('div');
      outCanvas.className = 'canvas';
      const outArea = document.createElement('textarea');
      outArea.id = 'result';
      outArea.readOnly = true;
      outArea.placeholder = 'Replaced text will appear here…';
      outCanvas.append(outArea);
      outBox.append(outTop, outCanvas);

      editors.append(inBox, outBox);
      workspaceEl.append(pair, opts, editors);

      function render() {
        setNotice('');
        const text = srcArea.value;
        const find = findInput.value;
        const hasAny = Boolean(text || find || repInput.value);
        clearBtn.hidden = !hasAny;
        sampleBtn.hidden = hasAny;

        if (!text) {
          outArea.value = '';
          matchSpan.textContent = '';
          copyBtn.disabled = true;
          return;
        }
        try {
          const res = core.findAndReplace(text, find, repInput.value, {
            caseSensitive: matchCase.cb.checked,
            wholeWord: wholeWord.cb.checked
          });
          outArea.value = res.output;
          matchSpan.textContent = find
            ? `${res.count.toLocaleString()} ${res.count === 1 ? 'match' : 'matches'} replaced`
            : 'Enter a search term to replace';
          copyBtn.disabled = !outArea.value;
        } catch (err) {
          outArea.value = '';
          matchSpan.textContent = '';
          copyBtn.disabled = true;
          setNotice(err.message);
        }
      }

      for (const el of [findInput, repInput, srcArea]) {
        el.addEventListener('input', render, { signal: ctx.signal });
      }
      for (const cb of [matchCase.cb, wholeWord.cb]) {
        cb.addEventListener('change', render, { signal: ctx.signal });
      }
      sampleBtn.addEventListener('click', () => {
        findInput.value = 'local';
        repInput.value = 'offline';
        srcArea.value = SAMPLE_TEXT;
        render();
        findInput.focus();
      }, { signal: ctx.signal });
      clearBtn.addEventListener('click', () => {
        findInput.value = '';
        repInput.value = '';
        srcArea.value = '';
        render();
        findInput.focus();
      }, { signal: ctx.signal });
      copyBtn.addEventListener('click', () => copyResult && copyResult(outArea), { signal: ctx.signal });

      render();
      return () => {
        findInput.value = '';
        repInput.value = '';
        srcArea.value = '';
        outArea.value = '';
      };
    }
  };
}());
