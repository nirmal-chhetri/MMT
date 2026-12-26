(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['hmac'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['hmac']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const showValues = ctx.showValues;

      let version = 0;

      const bar = document.createElement('div');
      bar.className = 'panel-bar';
      bar.style.flexWrap = 'wrap';
      bar.style.gap = '14px';

      const algLbl = document.createElement('label');
      algLbl.style.display = 'inline-flex';
      algLbl.style.alignItems = 'center';
      algLbl.style.gap = '8px';
      algLbl.textContent = 'Algorithm';
      const algSel = document.createElement('select');
      algSel.style.width = 'auto';
      algSel.style.margin = '0';
      for (const alg of core.ALGORITHMS) algSel.append(new Option('HMAC-' + alg, alg));
      algLbl.append(algSel);

      const upperLbl = document.createElement('label');
      upperLbl.style.display = 'inline-flex';
      upperLbl.style.alignItems = 'center';
      upperLbl.style.gap = '6px';
      upperLbl.style.minHeight = '28px';
      upperLbl.style.cursor = 'pointer';
      const upperCb = document.createElement('input');
      upperCb.type = 'checkbox';
      upperLbl.append(upperCb, 'Uppercase hex');
      bar.append(algLbl, upperLbl);

      const keyRow = document.createElement('div');
      keyRow.className = 'pair';
      keyRow.style.marginTop = '0';
      keyRow.style.marginBottom = '14px';

      const keyLbl = document.createElement('label');
      keyLbl.textContent = 'Secret key';
      const keyInput = document.createElement('input');
      keyInput.id = 'first';
      keyInput.type = 'password';
      keyInput.spellcheck = false;
      keyInput.autocomplete = 'off';
      keyInput.placeholder = 'Enter secret key…';
      keyLbl.append(keyInput);

      const toggleKeyBtn = document.createElement('button');
      toggleKeyBtn.type = 'button';
      toggleKeyBtn.className = 'link';
      toggleKeyBtn.textContent = 'Show key';
      toggleKeyBtn.setAttribute('aria-pressed', 'false');
      keyRow.append(keyLbl, toggleKeyBtn);

      const box = document.createElement('div');
      box.className = 'box';
      const boxTop = document.createElement('div');
      boxTop.className = 'box-top';
      const msgLbl = document.createElement('label');
      msgLbl.htmlFor = 'input';
      msgLbl.textContent = 'Message';
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'link';
      sampleBtn.textContent = 'Try example';
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'link';
      clearBtn.textContent = 'Clear';
      clearBtn.hidden = true;
      boxTop.append(msgLbl, sampleBtn, clearBtn);

      const canvas = document.createElement('div');
      canvas.className = 'canvas';
      canvas.style.minHeight = '140px';
      const msgArea = document.createElement('textarea');
      msgArea.id = 'input';
      msgArea.placeholder = 'Type or paste message to sign…';
      msgArea.spellcheck = false;
      canvas.append(msgArea);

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

      workspaceEl.append(bar, keyRow, box, readings);

      async function render() {
        const current = ++version;
        const msg = msgArea.value;
        const key = keyInput.value;
        const hasAny = Boolean(msg || key);
        clearBtn.hidden = !hasAny;
        sampleBtn.hidden = hasAny;
        setNotice('');
        byteSpan.textContent = '';
        if (showValues) showValues({});

        try {
          const res = await core.computeHmac(msg, key, {
            algorithm: algSel.value,
            uppercase: upperCb.checked
          });
          if (current !== version || ctx.signal.aborted) return;
          byteSpan.textContent = `${res.messageBytes.toLocaleString()} B message · ${res.keyBytes.toLocaleString()} B key`;
          if (showValues) {
            showValues({
              [`HMAC-${res.algorithm} (Hex)`]: res.hex,
              [`HMAC-${res.algorithm} (Base64)`]: res.base64
            }, true);
          }
          if (!res.webCryptoAvailable) {
            setNotice('Pure-JS RFC 2104 HMAC-SHA256 fallback active (WebCrypto unavailable on non-secure file:// origins).');
          }
        } catch (error) {
          if (current !== version || ctx.signal.aborted) return;
          byteSpan.textContent = '';
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      keyInput.addEventListener('input', render, { signal: ctx.signal });
      msgArea.addEventListener('input', render, { signal: ctx.signal });
      algSel.addEventListener('change', render, { signal: ctx.signal });
      upperCb.addEventListener('change', render, { signal: ctx.signal });
      toggleKeyBtn.addEventListener('click', () => {
        const show = keyInput.type === 'password';
        keyInput.type = show ? 'text' : 'password';
        toggleKeyBtn.textContent = show ? 'Hide key' : 'Show key';
        toggleKeyBtn.setAttribute('aria-pressed', String(show));
      }, { signal: ctx.signal });
      sampleBtn.addEventListener('click', () => {
        keyInput.value = 'synthetic-demo-key';
        msgArea.value = 'The quick brown fox jumps over the lazy dog';
        render();
        msgArea.focus();
      }, { signal: ctx.signal });
      clearBtn.addEventListener('click', () => {
        keyInput.value = '';
        msgArea.value = '';
        render();
        keyInput.focus();
      }, { signal: ctx.signal });

      render();

      return () => {
        version++;
        keyInput.value = '';
        msgArea.value = '';
      };
    }
  };
}());
