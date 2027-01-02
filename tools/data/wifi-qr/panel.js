(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const qrCore = mmt.cores?.['qr-code'];

    const ssidInput = field(root, 'Network name (SSID)', { type: 'text', maxLength: 64, placeholder: 'HomeWiFi' });
    const encSelect = field(root, 'Security', {}, 'select');
    [
      ['WPA / WPA2 / WPA3', 'WPA'],
      ['WEP', 'WEP'],
      ['Open (no password)', 'nopass']
    ].forEach(([label, value]) => encSelect.add(new Option(label, value)));

    const pwRow = element('div', '', 'panel-actions');
    const pwInput = field(pwRow, 'Password (stays in this browser)', { type: 'password', maxLength: 128, placeholder: 'Enter Wi-Fi password' });
    const togglePw = button('Show password', () => {
      const showing = pwInput.type === 'text';
      pwInput.type = showing ? 'password' : 'text';
      togglePw.textContent = showing ? 'Show password' : 'Hide password';
    });
    pwRow.append(togglePw);

    const flagsRow = element('div', '', 'panel-actions');
    const hiddenWrap = element('label', '');
    hiddenWrap.style.display = 'inline-flex';
    hiddenWrap.style.alignItems = 'center';
    hiddenWrap.style.gap = '6px';
    const hiddenBox = Object.assign(element('input'), { type: 'checkbox' });
    hiddenWrap.append(hiddenBox, document.createTextNode('Hidden network'));

    const showPwWrap = element('label', '');
    showPwWrap.style.display = 'inline-flex';
    showPwWrap.style.alignItems = 'center';
    showPwWrap.style.gap = '6px';
    const showPwBox = Object.assign(element('input'), { type: 'checkbox', checked: false });
    showPwWrap.append(showPwBox, document.createTextNode('Print password text on card'));
    flagsRow.append(hiddenWrap, showPwWrap);

    const canvas = element('canvas');
    canvas.setAttribute('aria-label', 'Generated Wi-Fi QR code');
    canvas.setAttribute('role', 'img');
    canvas.style.maxWidth = '100%';
    canvas.style.height = 'auto';
    canvas.style.borderRadius = '8px';
    canvas.style.border = '1px solid var(--border, #cbd5e1)';
    canvas.style.display = 'block';
    canvas.hidden = true;

    const actions = element('div', '', 'panel-actions');
    let lastMatrix = null;

    const genBtn = button('Generate Wi-Fi QR', () => generate(), true);
    const pngBtn = button('Download QR PNG', () => exportQrPng(), false);
    const cardPngBtn = button('Download Card PNG', () => exportCardPng(), false);
    const cardSvgBtn = button('Download Card SVG', () => exportCardSvg(), false);
    actions.append(genBtn, pngBtn, cardPngBtn, cardSvgBtn);

    function setExportsEnabled(ready) {
      pngBtn.disabled = !ready;
      cardPngBtn.disabled = !ready;
      cardSvgBtn.disabled = !ready;
      canvas.hidden = !ready;
    }

    function invalidate() {
      lastMatrix = null;
      canvas.width = canvas.height = 0;
      setExportsEnabled(false);
    }

    function drawMatrix(targetCanvas, matrix) {
      const scale = Math.ceil(600 / matrix.length);
      targetCanvas.width = targetCanvas.height = matrix.length * scale;
      const pen = targetCanvas.getContext('2d');
      pen.fillStyle = '#ffffff';
      pen.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
      pen.fillStyle = '#111827';
      matrix.forEach((row, y) => row.forEach((dark, x) => {
        if (dark) pen.fillRect(x * scale, y * scale, scale, scale);
      }));
    }

    function generate() {
      invalidate();
      if (!qrCore) {
        ctx.setNotice('QR encoder failed to load. Reload the page.');
        return;
      }
      try {
        const payload = core.buildWifiPayload({
          ssid: ssidInput.value,
          password: pwInput.value,
          encryption: encSelect.value,
          hidden: hiddenBox.checked
        });
        lastMatrix = qrCore.matrix(payload);
        drawMatrix(canvas, lastMatrix);
        setExportsEnabled(true);
        ctx.setNotice('Wi-Fi QR ready locally. Scan with a phone camera to verify before printing.');
      } catch (err) {
        ctx.setNotice(err.message);
      }
    }

    function exportQrPng() {
      if (!lastMatrix) return;
      canvas.toBlob(blob => download(blob, 'wifi-qr.png'), 'image/png');
    }

    function exportCardSvg() {
      if (!lastMatrix) return;
      const svg = core.wifiCardSvg(lastMatrix, {
        ssid: ssidInput.value,
        password: encSelect.value === 'nopass' ? '' : pwInput.value,
        showPassword: showPwBox.checked && encSelect.value !== 'nopass'
      });
      download(new Blob([svg], { type: 'image/svg+xml' }), 'wifi-card.svg');
    }

    function exportCardPng() {
      if (!lastMatrix) return;
      const n = lastMatrix.length;
      const mod = 10;
      const qrSize = n * mod;
      const cardW = Math.max(520, qrSize + 140);
      const qrX = Math.round((cardW - qrSize) / 2);
      const qrY = 100;
      const includePw = showPwBox.checked && encSelect.value !== 'nopass' && pwInput.value;
      const cardH = qrY + qrSize + (includePw ? 124 : 84);
      const c = document.createElement('canvas');
      c.width = cardW;
      c.height = cardH;
      const pen = c.getContext('2d');
      pen.fillStyle = '#ffffff';
      pen.fillRect(0, 0, cardW, cardH);
      pen.strokeStyle = '#cbd5e1';
      pen.lineWidth = 4;
      pen.strokeRect(2, 2, cardW - 4, cardH - 4);
      pen.fillStyle = '#111827';
      pen.textAlign = 'center';
      pen.font = 'bold 30px system-ui, sans-serif';
      pen.fillText('Scan to join Wi-Fi', cardW / 2, 62);
      lastMatrix.forEach((row, y) => row.forEach((dark, x) => {
        if (dark) pen.fillRect(qrX + x * mod, qrY + y * mod, mod, mod);
      }));
      pen.font = '600 22px system-ui, sans-serif';
      pen.fillText('Network: ' + ssidInput.value, cardW / 2, qrY + qrSize + 44);
      if (includePw) {
        pen.fillStyle = '#334155';
        pen.font = '20px ui-monospace, monospace';
        pen.fillText('Password: ' + pwInput.value, cardW / 2, qrY + qrSize + 82);
      }
      c.toBlob(blob => {
        download(blob, 'wifi-card.png');
        c.width = c.height = 0;
      }, 'image/png');
    }

    encSelect.onchange = () => {
      const openNet = encSelect.value === 'nopass';
      pwRow.hidden = openNet;
      showPwWrap.hidden = openNet;
      invalidate();
    };
    ssidInput.oninput = invalidate;
    pwInput.oninput = invalidate;
    hiddenBox.onchange = invalidate;

    root.append(pwRow, flagsRow, actions, canvas);
    setExportsEnabled(false);
    ctx.setNotice('Enter your network details to generate a private Wi-Fi QR code locally.');

    return () => {
      invalidate();
      pwInput.value = '';
    };
  }

  (mmt.panels ??= {})['wifi-qr'] = { mount };
})();
