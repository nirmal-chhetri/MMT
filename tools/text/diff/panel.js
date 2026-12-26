(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['diff'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['diff']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const copyResult = ctx.copyResult;

      const toolbar = document.createElement('div');
      toolbar.className = 'diff-toolbar';

      const toggles = document.createElement('div');
      toggles.className = 'diff-toggles';
      function makeToggle(label) {
        const lbl = document.createElement('label');
        lbl.className = 'diff-toggle';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        lbl.append(cb, label);
        toggles.append(lbl);
        return cb;
      }
      const ignoreWs = makeToggle('Ignore whitespace');
      const ignoreCase = makeToggle('Ignore case');

      const actions = document.createElement('div');
      actions.className = 'diff-actions';
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'link';
      sampleBtn.textContent = 'Try example';
      const swapBtn = document.createElement('button');
      swapBtn.type = 'button';
      swapBtn.className = 'link';
      swapBtn.textContent = 'Swap';
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'link';
      clearBtn.textContent = 'Clear';
      actions.append(sampleBtn, swapBtn, clearBtn);

      toolbar.append(toggles, actions);

      const editors = document.createElement('div');
      editors.className = 'editors';

      function makeEditorBox(id, title, placeholder) {
        const box = document.createElement('div');
        box.className = 'box';
        const top = document.createElement('div');
        top.className = 'box-top';
        const lbl = document.createElement('label');
        lbl.htmlFor = id;
        lbl.textContent = title;
        const count = document.createElement('span');
        count.className = 'description';
        count.style.marginTop = '0';
        top.append(lbl, count);

        const canvas = document.createElement('div');
        canvas.className = 'canvas';
        canvas.style.minHeight = '200px';
        const area = document.createElement('textarea');
        area.id = id;
        area.placeholder = placeholder;
        area.spellcheck = false;
        canvas.append(area);
        box.append(top, canvas);
        return { box, area, count };
      }

      const left = makeEditorBox('input', 'Original', 'Paste original text…');
      const right = makeEditorBox('diff-modified', 'Modified', 'Paste modified text…');
      editors.append(left.box, right.box);

      const resultBox = document.createElement('div');
      resultBox.className = 'box diff-panel';
      const resTop = document.createElement('div');
      resTop.className = 'box-top';
      const resTitle = document.createElement('span');
      resTitle.textContent = 'Differences';
      resTitle.style.fontWeight = '570';
      const statsSpan = document.createElement('span');
      statsSpan.className = 'description';
      statsSpan.style.marginTop = '0';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'primary';
      copyBtn.textContent = 'Copy diff';
      copyBtn.disabled = true;
      resTop.append(resTitle, statsSpan, copyBtn);

      const diffOut = document.createElement('div');
      diffOut.className = 'diff-output';
      diffOut.setAttribute('aria-live', 'polite');

      const hiddenCopy = document.createElement('textarea');
      hiddenCopy.hidden = true;
      hiddenCopy.readOnly = true;
      hiddenCopy.setAttribute('aria-label', 'Unified diff text for manual copy');

      resultBox.append(resTop, diffOut, hiddenCopy);
      workspaceEl.append(toolbar, editors, resultBox);

      function render() {
        setNotice('');
        hiddenCopy.hidden = true;
        const a = left.area.value;
        const b = right.area.value;
        clearBtn.hidden = !a && !b;
        left.count.textContent = a ? a.split(/\r\n?|\n/).length + ' lines' : '';
        right.count.textContent = b ? b.split(/\r\n?|\n/).length + ' lines' : '';

        if (!a && !b) {
          diffOut.replaceChildren();
          statsSpan.textContent = '';
          hiddenCopy.value = '';
          copyBtn.disabled = true;
          return;
        }

        try {
          const res = core.diffLines(a, b, {
            ignoreWhitespace: ignoreWs.checked,
            ignoreCase: ignoreCase.checked
          });
          const frag = document.createDocumentFragment();
          for (const h of res.hunks) {
            const row = document.createElement('div');
            row.className = 'diff-line diff-' + h.type;

            const nA = document.createElement('span');
            nA.className = 'diff-num';
            nA.textContent = h.lineA !== null ? String(h.lineA) : '';

            const nB = document.createElement('span');
            nB.className = 'diff-num';
            nB.textContent = h.lineB !== null ? String(h.lineB) : '';

            const sign = document.createElement('span');
            sign.className = 'diff-sign';
            sign.textContent = h.type === 'add' ? '+' : h.type === 'remove' ? '-' : ' ';

            const content = document.createElement('span');
            content.textContent = h.text || ' ';

            row.append(nA, nB, sign, content);
            frag.append(row);
          }
          diffOut.replaceChildren(frag);
          statsSpan.textContent = `+${res.summary.added} added · -${res.summary.removed} removed · ${res.summary.unchanged} unchanged`;
          hiddenCopy.value = core.formatUnifiedText(res.hunks);
          copyBtn.disabled = !hiddenCopy.value;
        } catch (error) {
          diffOut.replaceChildren();
          statsSpan.textContent = '';
          hiddenCopy.value = '';
          copyBtn.disabled = true;
          setNotice(error.message);
        }
      }

      left.area.addEventListener('input', render, { signal: ctx.signal });
      right.area.addEventListener('input', render, { signal: ctx.signal });
      ignoreWs.addEventListener('change', render, { signal: ctx.signal });
      ignoreCase.addEventListener('change', render, { signal: ctx.signal });
      swapBtn.addEventListener('click', () => {
        const tmp = left.area.value;
        left.area.value = right.area.value;
        right.area.value = tmp;
        render();
      }, { signal: ctx.signal });
      sampleBtn.addEventListener('click', () => {
        left.area.value = 'server: local\nport: 8080\ncache: disabled\n# end';
        right.area.value = 'server: local\nport: 8443\ncache: memory\ntls: strict\n# end';
        render();
      }, { signal: ctx.signal });
      clearBtn.addEventListener('click', () => {
        left.area.value = '';
        right.area.value = '';
        render();
        left.area.focus();
      }, { signal: ctx.signal });
      copyBtn.addEventListener('click', async () => {
        if (!copyResult) return;
        hiddenCopy.hidden = false;
        await copyResult(hiddenCopy);
        if (!ctx.noticeEl || !ctx.noticeEl.textContent.includes('selected')) {
          hiddenCopy.hidden = true;
        }
      }, { signal: ctx.signal });

      render();

      return () => {
        left.area.value = '';
        right.area.value = '';
        hiddenCopy.value = '';
        diffOut.replaceChildren();
      };
    }
  };
}());
