(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['regex'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['regex']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const isFileMode = Boolean(ctx.isFileMode) || (typeof Worker !== 'function');
      const workerUrl = ctx.workerPath || './tools/developer/regex/regex.worker.js';
      const encoder = new TextEncoder();

      let version = 0;
      let activeWorker = null;
      let workerBusy = false;
      let timeoutId = null;

      function clearTimer() {
        if (timeoutId !== null) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
      }

      function teardownWorker() {
        clearTimer();
        workerBusy = false;
        if (activeWorker) {
          activeWorker.terminate();
          activeWorker = null;
        }
      }

      const topBar = document.createElement('div');
      topBar.className = 'regex-top';

      const patWrap = document.createElement('label');
      patWrap.className = 'regex-pattern-wrap';
      patWrap.textContent = 'Pattern';
      const patInput = document.createElement('input');
      patInput.id = 'first';
      patInput.type = 'text';
      patInput.spellcheck = false;
      patInput.autocomplete = 'off';
      patInput.placeholder = '(\\d{4})-(\\d{2})-(\\d{2})';
      patInput.value = '(\\d{4})-(\\d{2})-(\\d{2})';
      patWrap.append(patInput);

      const flagsWrap = document.createElement('div');
      flagsWrap.className = 'regex-flags';
      flagsWrap.setAttribute('role', 'group');
      flagsWrap.setAttribute('aria-label', 'Regex flags');

      const flagBoxes = {};
      for (const [flag, title, checked] of [
        ['g', 'Global', true],
        ['i', 'Case-insensitive', false],
        ['m', 'Multiline', false],
        ['s', 'DotAll', false],
        ['u', 'Unicode', false]
      ]) {
        const lbl = document.createElement('label');
        lbl.className = 'regex-flag';
        lbl.title = title;
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = checked;
        lbl.append(cb, flag);
        flagsWrap.append(lbl);
        flagBoxes[flag] = cb;
      }

      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'link';
      sampleBtn.textContent = 'Try example';

      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'link';
      clearBtn.textContent = 'Clear';

      topBar.append(patWrap, flagsWrap, sampleBtn, clearBtn);

      const editors = document.createElement('div');
      editors.className = 'editors';

      const inBox = document.createElement('div');
      inBox.className = 'box';
      const inTop = document.createElement('div');
      inTop.className = 'box-top';
      const inLbl = document.createElement('label');
      inLbl.htmlFor = 'input';
      inLbl.textContent = 'Test string';
      const modeTag = document.createElement('span');
      modeTag.className = 'description';
      modeTag.style.marginTop = '0';
      modeTag.textContent = isFileMode ? 'file:// safe mode (10,000 chars)' : 'Web Worker (1,000 ms guard)';
      inTop.append(inLbl, modeTag);

      const inCanvas = document.createElement('div');
      inCanvas.className = 'canvas';
      const textArea = document.createElement('textarea');
      textArea.id = 'input';
      textArea.spellcheck = false;
      textArea.placeholder = 'Enter text to test against the pattern…';
      textArea.value = 'Release dates: 2026-01-15 and 2026-12-22.';
      inCanvas.append(textArea);
      inBox.append(inTop, inCanvas);

      const outBox = document.createElement('div');
      outBox.className = 'box';
      const outTop = document.createElement('div');
      outTop.className = 'box-top';
      const outTitle = document.createElement('span');
      outTitle.textContent = 'Matches';
      outTitle.style.fontWeight = '570';
      const countSpan = document.createElement('span');
      countSpan.className = 'description';
      countSpan.style.marginTop = '0';
      outTop.append(outTitle, countSpan);

      const preview = document.createElement('div');
      preview.className = 'regex-preview';
      preview.setAttribute('aria-live', 'polite');

      const matchList = document.createElement('ul');
      matchList.className = 'regex-list';

      outBox.append(outTop, preview, matchList);
      editors.append(inBox, outBox);
      workspaceEl.append(topBar, editors);

      function renderMatches(text, res) {
        const frag = document.createDocumentFragment();
        let cursor = 0;
        for (const m of res.matches) {
          if (m.index > cursor) {
            frag.append(text.slice(cursor, m.index));
          }
          if (m.end > m.index) {
            const mark = document.createElement('mark');
            mark.textContent = text.slice(m.index, m.end);
            frag.append(mark);
          }
          cursor = Math.max(cursor, m.end);
        }
        if (cursor < text.length) {
          frag.append(text.slice(cursor));
        }
        preview.replaceChildren(frag);

        const listFrag = document.createDocumentFragment();
        for (let i = 0; i < res.matches.length; i++) {
          const m = res.matches[i];
          const li = document.createElement('li');
          const meta = document.createElement('span');
          meta.className = 'regex-meta';
          meta.textContent = `#${i + 1} [${m.index}..${m.end}]`;
          li.append(meta, JSON.stringify(m.match));
          if (m.groups.length) {
            const grp = document.createElement('span');
            grp.className = 'regex-meta';
            grp.textContent = ' groups: ' + JSON.stringify(m.groups);
            li.append(grp);
          }
          listFrag.append(li);
        }
        matchList.replaceChildren(listFrag);

        countSpan.textContent = res.count + (res.count === 1 ? ' match' : ' matches') + (res.truncated ? ' (capped at 250)' : '');
      }

      function currentFlags() {
        return Object.entries(flagBoxes)
          .filter(([, cb]) => cb.checked)
          .map(([flag]) => flag)
          .join('');
      }

      function clearResults() {
        preview.replaceChildren();
        matchList.replaceChildren();
        countSpan.textContent = '';
      }

      function runSafeFallback(requestId, pattern, flags, text) {
        try {
          const res = core.runRegex(pattern, flags, text, {
            fileMode: true,
            strictGuard: true,
            maxMatches: core.MAX_MATCHES
          });
          if (requestId !== version || ctx.signal.aborted) return;
          renderMatches(text, res);
        } catch (error) {
          if (requestId !== version || ctx.signal.aborted) return;
          clearResults();
          setNotice(error.message);
        }
      }

      function evaluate() {
        const requestId = ++version;
        clearTimer();
        setNotice('');

        const pattern = patInput.value;
        const flags = currentFlags();
        const text = textArea.value;

        if (!pattern) {
          if (workerBusy) teardownWorker();
          clearResults();
          setNotice('Enter a regular expression pattern.');
          return;
        }

        const maxPatternBytes = core.MAX_PATTERN_BYTES || 2048;
        if (encoder.encode(pattern).length > maxPatternBytes) {
          if (workerBusy) teardownWorker();
          clearResults();
          setNotice(`Pattern exceeds the ${maxPatternBytes.toLocaleString()} byte limit.`);
          return;
        }

        const maxInputBytes = core.MAX_INPUT_BYTES || 100000;
        if (encoder.encode(text).length > maxInputBytes) {
          if (workerBusy) teardownWorker();
          clearResults();
          setNotice(`Test text exceeds the ${maxInputBytes.toLocaleString()} byte limit.`);
          return;
        }

        if (isFileMode) {
          runSafeFallback(requestId, pattern, flags, text);
          return;
        }

        // Clear stale matches immediately before async worker evaluation.
        clearResults();

        if (workerBusy) teardownWorker();

        if (!activeWorker) {
          try {
            activeWorker = new Worker(workerUrl);
          } catch {
            modeTag.textContent = 'Safe fallback mode (10,000 chars)';
            runSafeFallback(requestId, pattern, flags, text);
            return;
          }
        }

        const worker = activeWorker;
        workerBusy = true;
        timeoutId = setTimeout(() => {
          if (requestId !== version) return;
          teardownWorker();
          clearResults();
          setNotice('Regex timed out after 1,000 ms (possible catastrophic backtracking). Worker terminated.');
        }, 1000);

        worker.onmessage = event => {
          const data = event.data || {};
          if (data.id !== version || requestId !== version || ctx.signal.aborted) return;
          clearTimer();
          workerBusy = false;
          if (data.ok) {
            renderMatches(text, data.result);
          } else {
            clearResults();
            setNotice(data.error || 'Invalid regular expression.');
          }
        };

        worker.onerror = event => {
          if (requestId !== version || ctx.signal.aborted) return;
          if (event && typeof event.preventDefault === 'function') event.preventDefault();
          teardownWorker();
          modeTag.textContent = 'Safe fallback mode (10,000 chars)';
          runSafeFallback(requestId, pattern, flags, text);
        };

        worker.postMessage({
          id: requestId,
          pattern,
          flags,
          text,
          maxMatches: core.MAX_MATCHES
        });
      }

      patInput.addEventListener('input', evaluate, { signal: ctx.signal });
      textArea.addEventListener('input', evaluate, { signal: ctx.signal });
      for (const cb of Object.values(flagBoxes)) {
        cb.addEventListener('change', evaluate, { signal: ctx.signal });
      }
      sampleBtn.addEventListener('click', () => {
        patInput.value = '(\\d{4})-(\\d{2})-(\\d{2})';
        textArea.value = 'Release dates: 2026-01-15 and 2026-12-22.';
        flagBoxes.g.checked = true;
        evaluate();
      }, { signal: ctx.signal });
      clearBtn.addEventListener('click', () => {
        patInput.value = '';
        textArea.value = '';
        evaluate();
        patInput.focus();
      }, { signal: ctx.signal });

      evaluate();

      return () => {
        version++;
        teardownWorker();
        textArea.value = '';
      };
    }
  };
}());
