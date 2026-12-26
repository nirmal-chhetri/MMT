(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['hash'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['hash']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      let version = 0;

      const bar = document.createElement('div');
      bar.className = 'panel-bar';
      const upperLbl = document.createElement('label');
      upperLbl.style.display = 'inline-flex';
      upperLbl.style.alignItems = 'center';
      upperLbl.style.gap = '6px';
      upperLbl.style.cursor = 'pointer';
      const upperCb = document.createElement('input');
      upperCb.type = 'checkbox';
      upperCb.style.width = 'auto';
      upperCb.style.margin = '0';
      upperLbl.append(upperCb, 'Uppercase hex');
      bar.append(upperLbl);

      const box = document.createElement('div');
      box.className = 'box';
      const boxTop = document.createElement('div');
      boxTop.className = 'box-top';
      const lbl = document.createElement('label');
      lbl.htmlFor = 'input';
      lbl.textContent = 'Input text';
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'link';
      sampleBtn.textContent = 'Try example';
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'link';
      clearBtn.textContent = 'Clear';
      clearBtn.hidden = true;
      boxTop.append(lbl, sampleBtn, clearBtn);

      const canvas = document.createElement('div');
      canvas.className = 'canvas';
      canvas.style.minHeight = '160px';
      const textarea = document.createElement('textarea');
      textarea.id = 'input';
      textarea.placeholder = 'Type or paste text to hash…';
      textarea.spellcheck = false;
      canvas.append(textarea);

      const boxBottom = document.createElement('div');
      boxBottom.className = 'box-bottom';
      const byteSpan = document.createElement('span');
      const limitSpan = document.createElement('span');
      limitSpan.textContent = 'Up to 1,000,000 bytes';
      boxBottom.append(byteSpan, limitSpan);
      box.append(boxTop, canvas, boxBottom);

      const readings = document.createElement('dl');
      readings.className = 'readings color-workspace';
      readings.setAttribute('aria-live', 'polite');
      readings.style.maxWidth = 'none';

      workspaceEl.append(bar, box, readings);

      async function render() {
        const current = ++version;
        const text = textarea.value;
        clearBtn.hidden = !text;
        sampleBtn.hidden = Boolean(text);
        setNotice('');
        byteSpan.textContent = '';
        if (showValues) showValues({});
        try {
          const res = await core.computeDigests(text, { uppercase: upperCb.checked });
          if (current !== version || ctx.signal.aborted) return;
          byteSpan.textContent = res.byteLength.toLocaleString() + ' bytes';
          if (showValues) showValues(res.digests, true);
          if (!res.webCryptoAvailable) {
            setNotice('Pure-JS SHA-256 fallback active (WebCrypto subtle.digest is unavailable on non-secure file:// origins, so SHA-1/384/512 are unavailable here).');
          }
        } catch (error) {
          if (current !== version || ctx.signal.aborted) return;
          byteSpan.textContent = '';
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      textarea.addEventListener('input', render, { signal: ctx.signal });
      upperCb.addEventListener('change', render, { signal: ctx.signal });
      sampleBtn.addEventListener('click', () => {
        textarea.value = 'Hello, MMT!';
        render();
        textarea.focus();
      }, { signal: ctx.signal });
      clearBtn.addEventListener('click', () => {
        textarea.value = '';
        render();
        textarea.focus();
      }, { signal: ctx.signal });

      render();

      return () => {
        version++;
        textarea.value = '';
      };
    }
  };
}());
