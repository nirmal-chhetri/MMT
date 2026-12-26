(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  // Synthetic HS256 example token (header: {"alg":"HS256","typ":"JWT"}, payload: {"sub":"1234567890","name":"Ada Lovelace","iat":1700000000,"exp":1900000000}).
  const SAMPLE_JWT =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
    'eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxOTAwMDAwMDAwfQ.' +
    'synthetic-example-signature-unverified';

  window.MMT.panels['jwt'] = {
    template: 'custom',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['jwt']);
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });
      const copyResult = ctx.copyResult;
      const showValues = ctx.showValues;

      const banner = document.createElement('p');
      banner.className = 'description';
      banner.style.marginBottom = '14px';
      banner.textContent = core.VERIFICATION_NOTICE;

      const editors = document.createElement('div');
      editors.className = 'editors';

      const inBox = document.createElement('div');
      inBox.className = 'box';
      const inTop = document.createElement('div');
      inTop.className = 'box-top';
      const inLbl = document.createElement('label');
      inLbl.htmlFor = 'input';
      inLbl.textContent = 'Encoded JWT';
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'link';
      sampleBtn.textContent = 'Try example';
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'link';
      clearBtn.textContent = 'Clear';
      clearBtn.hidden = true;
      inTop.append(inLbl, sampleBtn, clearBtn);

      const inCanvas = document.createElement('div');
      inCanvas.className = 'canvas';
      const tokenInput = document.createElement('textarea');
      tokenInput.id = 'input';
      tokenInput.className = 'large';
      tokenInput.spellcheck = false;
      tokenInput.placeholder = 'Paste a JWT (header.payload.signature)…';
      inCanvas.append(tokenInput);
      inBox.append(inTop, inCanvas);

      const outWrap = document.createElement('div');
      outWrap.style.display = 'grid';
      outWrap.style.gap = '16px';

      function makeJsonOut(id, title) {
        const box = document.createElement('div');
        box.className = 'box';
        const top = document.createElement('div');
        top.className = 'box-top';
        const lbl = document.createElement('label');
        lbl.htmlFor = id;
        lbl.textContent = title;
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'primary';
        copyBtn.textContent = 'Copy';
        copyBtn.disabled = true;
        top.append(lbl, copyBtn);

        const canvas = document.createElement('div');
        canvas.className = 'canvas';
        canvas.style.minHeight = '130px';
        const area = document.createElement('textarea');
        area.id = id;
        area.readOnly = true;
        area.spellcheck = false;
        canvas.append(area);
        box.append(top, canvas);
        return { box, area, copyBtn };
      }

      const headerOut = makeJsonOut('jwt-header', 'Header');
      const payloadOut = makeJsonOut('jwt-payload', 'Payload (claims)');
      outWrap.append(headerOut.box, payloadOut.box);

      editors.append(inBox, outWrap);

      const readings = document.createElement('dl');
      readings.className = 'readings';
      readings.setAttribute('aria-live', 'polite');

      workspaceEl.append(banner, editors, readings);

      function render() {
        const text = tokenInput.value;
        clearBtn.hidden = !text;
        sampleBtn.hidden = Boolean(text);
        setNotice('');

        if (!text.trim()) {
          headerOut.area.value = '';
          payloadOut.area.value = '';
          headerOut.copyBtn.disabled = true;
          payloadOut.copyBtn.disabled = true;
          if (showValues) showValues({});
          return;
        }

        try {
          const decoded = core.decodeJwt(text);
          headerOut.area.value = JSON.stringify(decoded.header, null, 2);
          payloadOut.area.value = JSON.stringify(decoded.payload, null, 2);
          headerOut.copyBtn.disabled = false;
          payloadOut.copyBtn.disabled = false;
          if (showValues) showValues(decoded.claims);
          setNotice(decoded.verificationNotice);
        } catch (error) {
          headerOut.area.value = '';
          payloadOut.area.value = '';
          headerOut.copyBtn.disabled = true;
          payloadOut.copyBtn.disabled = true;
          if (showValues) showValues({});
          setNotice(error.message);
        }
      }

      tokenInput.addEventListener('input', render, { signal: ctx.signal });
      sampleBtn.addEventListener('click', () => {
        tokenInput.value = SAMPLE_JWT;
        render();
        tokenInput.focus();
      }, { signal: ctx.signal });
      clearBtn.addEventListener('click', () => {
        tokenInput.value = '';
        render();
        tokenInput.focus();
      }, { signal: ctx.signal });
      headerOut.copyBtn.addEventListener('click', () => copyResult && copyResult(headerOut.area), { signal: ctx.signal });
      payloadOut.copyBtn.addEventListener('click', () => copyResult && copyResult(payloadOut.area), { signal: ctx.signal });

      render();

      return () => {
        tokenInput.value = '';
        headerOut.area.value = '';
        payloadOut.area.value = '';
      };
    }
  };
}());
