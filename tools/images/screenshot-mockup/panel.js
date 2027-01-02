(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const MAX_BYTES = 12000000;
    let sourceImg = null;
    let sourceUrl = null;

    const drop = element('label', '', 'pdf-drop');
    drop.style.display = 'grid';
    drop.style.gap = '4px';
    drop.style.padding = '16px';
    drop.style.border = '2px dashed var(--border, #94a3b8)';
    drop.style.borderRadius = '10px';
    drop.style.textAlign = 'center';
    drop.style.cursor = 'pointer';
    drop.append(element('strong', 'Choose a screenshot, drop it here, or press Ctrl+V'));
    drop.append(element('small', 'JPEG, PNG or WebP · Up to 12 MB · Processed locally'));
    const fileInput = Object.assign(element('input'), {
      type: 'file', accept: 'image/png,image/jpeg,image/webp'
    });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);

    const presetRow = element('div', '', 'panel-actions');
    const fromIn = Object.assign(element('input'), { type: 'color', value: core.PRESET_BACKGROUNDS[0].from });
    const toIn = Object.assign(element('input'), { type: 'color', value: core.PRESET_BACKGROUNDS[0].to });

    for (const p of core.PRESET_BACKGROUNDS) {
      const b = button(p.label, () => {
        fromIn.value = p.from;
        toIn.value = p.to;
        render();
      });
      presetRow.append(b);
    }

    const fields = element('div', '', 'fields');
    const fWrap = element('label', 'Gradient start');
    fWrap.append(fromIn);
    const tWrap = element('label', 'Gradient end');
    tWrap.append(toIn);
    fields.append(fWrap, tWrap);

    const aspectSel = field(fields, 'Aspect ratio', {}, 'select');
    [['Auto fit', 'auto'], ['16:9', '16:9'], ['4:3', '4:3'], ['1:1 square', '1:1']].forEach(([l, v]) => {
      aspectSel.add(new Option(l, v));
    });
    const padIn = field(fields, 'Padding (16–200 px)', { type: 'range', min: '16', max: '200', step: '4', value: '64' });
    const radIn = field(fields, 'Corner radius (0–48 px)', { type: 'range', min: '0', max: '48', step: '2', value: '16' });
    const shadIn = field(fields, 'Shadow blur (0–80 px)', { type: 'range', min: '0', max: '80', step: '2', value: '36' });

    const chromeWrap = element('label', '');
    chromeWrap.style.display = 'inline-flex';
    chromeWrap.style.alignItems = 'center';
    chromeWrap.style.gap = '6px';
    const chromeBox = Object.assign(element('input'), { type: 'checkbox', checked: true });
    chromeWrap.append(chromeBox, document.createTextNode('Show window titlebar controls'));

    const canvas = element('canvas');
    canvas.setAttribute('aria-label', 'Screenshot mockup preview');
    canvas.setAttribute('role', 'img');
    canvas.style.maxWidth = '100%';
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    canvas.style.borderRadius = '8px';
    canvas.style.border = '1px solid var(--line)';
    canvas.style.display = 'block';
    canvas.hidden = true;

    const actions = element('div', '', 'panel-actions');
    const pngBtn = button('Download PNG', () => exportMockup('image/png', 'screenshot-mockup.png'), true);
    const webpBtn = button('Download WebP', () => exportMockup('image/webp', 'screenshot-mockup.webp'));
    const clearBtn = button('Clear image', () => resetAll());
    actions.append(pngBtn, webpBtn, clearBtn);

    function roundedRectPath(pen, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      pen.beginPath();
      pen.moveTo(x + rr, y);
      pen.arcTo(x + w, y, x + w, y + h, rr);
      pen.arcTo(x + w, y + h, x, y + h, rr);
      pen.arcTo(x, y + h, x, y, rr);
      pen.arcTo(x, y, x + w, y, rr);
      pen.closePath();
    }

    function drawMockup(target) {
      const f = core.computeMockupFrame(sourceImg.naturalWidth, sourceImg.naturalHeight, {
        padding: padIn.valueAsNumber,
        radius: radIn.valueAsNumber,
        aspect: aspectSel.value,
        chrome: chromeBox.checked
      });
      target.width = f.canvasW;
      target.height = f.canvasH;
      const pen = target.getContext('2d');

      const grad = pen.createLinearGradient(0, 0, f.canvasW, f.canvasH);
      grad.addColorStop(0, fromIn.value);
      grad.addColorStop(1, toIn.value);
      pen.fillStyle = grad;
      pen.fillRect(0, 0, f.canvasW, f.canvasH);

      const blur = shadIn.valueAsNumber;
      if (blur > 0) {
        pen.save();
        pen.shadowColor = 'rgba(15, 23, 42, 0.36)';
        pen.shadowBlur = blur;
        pen.shadowOffsetY = Math.round(blur * 0.32);
        roundedRectPath(pen, f.cardX, f.cardY, f.cardW, f.cardH, f.radius);
        pen.fillStyle = '#ffffff';
        pen.fill();
        pen.restore();
      }

      pen.save();
      roundedRectPath(pen, f.cardX, f.cardY, f.cardW, f.cardH, f.radius);
      pen.clip();

      if (f.barH > 0) {
        pen.fillStyle = '#e2e8f0';
        pen.fillRect(f.cardX, f.cardY, f.cardW, f.barH);
        const dotR = Math.max(4, Math.round(f.barH * 0.16));
        const dotY = f.cardY + f.barH / 2;
        const startX = f.cardX + Math.round(f.barH * 0.55);
        const colors = ['#ef4444', '#f59e0b', '#22c55e'];
        colors.forEach((c, i) => {
          pen.beginPath();
          pen.arc(startX + i * dotR * 3.1, dotY, dotR, 0, Math.PI * 2);
          pen.fillStyle = c;
          pen.fill();
        });
      }

      pen.imageSmoothingQuality = 'high';
      pen.drawImage(sourceImg, f.imgX, f.imgY, f.imgW, f.imgH);
      pen.restore();
    }

    function updateButtons() {
      const ok = Boolean(sourceImg);
      pngBtn.disabled = !ok;
      webpBtn.disabled = !ok;
      clearBtn.disabled = !ok;
    }

    function render() {
      if (!sourceImg) {
        canvas.hidden = true;
        updateButtons();
        return;
      }
      drawMockup(canvas);
      canvas.hidden = false;
      updateButtons();
      ctx.setNotice('Mockup ready (' + canvas.width + '×' + canvas.height + ' px).');
    }

    function resetAll() {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      fileInput.value = '';
      canvas.width = canvas.height = 0;
      canvas.hidden = true;
      updateButtons();
      ctx.setNotice('Upload or paste a screenshot to frame it on a gradient.');
    }

    function loadFile(file) {
      if (!file) return;
      if (file.size > MAX_BYTES || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
        ctx.setNotice('Choose a JPEG, PNG or WebP image up to 12 MB.');
        return;
      }
      const nextUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth * img.naturalHeight > 16000000 || img.naturalWidth > 16384 || img.naturalHeight > 16384) {
          URL.revokeObjectURL(nextUrl);
          ctx.setNotice('Use an image up to 16 megapixels.');
          return;
        }
        if (sourceUrl) URL.revokeObjectURL(sourceUrl);
        sourceUrl = nextUrl;
        sourceImg = img;
        render();
      };
      img.onerror = () => {
        URL.revokeObjectURL(nextUrl);
        ctx.setNotice('Could not open this image. Try another file.');
      };
      img.src = nextUrl;
    }

    function exportMockup(mime, filename) {
      if (!sourceImg) return;
      const out = document.createElement('canvas');
      drawMockup(out);
      out.toBlob(blob => {
        download(blob, filename);
        out.width = out.height = 0;
      }, mime, 0.94);
    }

    function onPaste(e) {
      const el = e.target;
      if (el && /INPUT|TEXTAREA/.test(el.tagName) && el.type !== 'file') return;
      const img = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/'));
      if (img) {
        e.preventDefault();
        loadFile(img);
      }
    }
    function onDrag(e) {
      if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
    }
    function onDrop(e) {
      const f = e.dataTransfer?.files?.[0];
      if (f) {
        e.preventDefault();
        loadFile(f);
      }
    }

    fileInput.onchange = () => loadFile(fileInput.files?.[0]);
    fromIn.oninput = render;
    toIn.oninput = render;
    aspectSel.onchange = render;
    padIn.oninput = render;
    radIn.oninput = render;
    shadIn.oninput = render;
    chromeBox.onchange = render;
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('drop', onDrop);

    root.append(drop, presetRow, fields, chromeWrap, actions, canvas);
    resetAll();

    return () => {
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('dragover', onDrag);
      document.removeEventListener('drop', onDrop);
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      canvas.width = canvas.height = 0;
    };
  }

  (mmt.panels ??= {})['screenshot-mockup'] = { mount };
})();
