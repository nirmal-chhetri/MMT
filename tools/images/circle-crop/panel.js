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
    drop.append(element('strong', 'Choose a photo, drop it here, or press Ctrl+V'));
    drop.append(element('small', 'JPEG, PNG or WebP · Up to 12 MB · Transparent round PNG/WebP'));
    const fileInput = Object.assign(element('input'), {
      type: 'file', accept: 'image/png,image/jpeg,image/webp'
    });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);

    const fields = element('div', '', 'fields');
    const sizeSelect = field(fields, 'Output size', {}, 'select');
    [['256 × 256 px', '256'], ['512 × 512 px', '512'], ['1024 × 1024 px', '1024']].forEach(([l, v]) => {
      sizeSelect.add(new Option(l, v, v === '512', v === '512'));
    });
    const borderW = field(fields, 'Border width (0–64 px)', { type: 'number', min: '0', max: '64', step: '1', value: '0' });
    const borderColor = field(fields, 'Border color', { type: 'color', value: '#2563eb' });

    const sliders = element('div', '', 'fields');
    const zoomIn = field(sliders, 'Zoom (1–4×)', { type: 'range', min: '1', max: '4', step: '0.05', value: '1' });
    const panXIn = field(sliders, 'Horizontal pan', { type: 'range', min: '-1', max: '1', step: '0.02', value: '0' });
    const panYIn = field(sliders, 'Vertical pan', { type: 'range', min: '-1', max: '1', step: '0.02', value: '0' });

    const canvas = element('canvas');
    canvas.setAttribute('aria-label', 'Circular avatar preview');
    canvas.setAttribute('role', 'img');
    canvas.style.width = 'min(100%, 320px)';
    canvas.style.height = 'auto';
    canvas.style.display = 'block';
    canvas.style.marginInline = 'auto';
    canvas.hidden = true;

    const actions = element('div', '', 'panel-actions');
    const pngBtn = button('Download Transparent PNG', () => exportAvatar('image/png', 'circle-avatar.png'), true);
    const webpBtn = button('Download WebP', () => exportAvatar('image/webp', 'circle-avatar.webp'));
    const clearBtn = button('Clear image', () => resetAll());
    actions.append(pngBtn, webpBtn, clearBtn);

    function drawAvatar(target) {
      const opts = core.validateAvatarOptions({
        size: Number(sizeSelect.value),
        borderWidth: borderW.valueAsNumber,
        borderColor: borderColor.value
      });
      const crop = core.computeSquareCrop(
        sourceImg.naturalWidth,
        sourceImg.naturalHeight,
        zoomIn.valueAsNumber,
        panXIn.valueAsNumber,
        panYIn.valueAsNumber
      );
      target.width = target.height = opts.size;
      const pen = target.getContext('2d');
      pen.clearRect(0, 0, opts.size, opts.size);
      const r = opts.size / 2;
      const innerR = Math.max(1, r - opts.borderWidth);

      pen.save();
      pen.beginPath();
      pen.arc(r, r, innerR, 0, Math.PI * 2);
      pen.closePath();
      pen.clip();
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(sourceImg, crop.sx, crop.sy, crop.side, crop.side, 0, 0, opts.size, opts.size);
      pen.restore();

      if (opts.borderWidth > 0) {
        pen.beginPath();
        pen.arc(r, r, r - opts.borderWidth / 2, 0, Math.PI * 2);
        pen.strokeStyle = opts.borderColor;
        pen.lineWidth = opts.borderWidth;
        pen.stroke();
      }
      return opts;
    }

    function updateButtons(ok) {
      pngBtn.disabled = !ok;
      webpBtn.disabled = !ok;
      clearBtn.disabled = !sourceImg;
    }

    function render() {
      if (!sourceImg) {
        canvas.hidden = true;
        updateButtons(false);
        return;
      }
      try {
        const opts = drawAvatar(canvas);
        canvas.hidden = false;
        updateButtons(true);
        ctx.setNotice('Ready to export ' + opts.size + '×' + opts.size + ' circular avatar with transparent corners.');
      } catch (err) {
        updateButtons(false);
        ctx.setNotice(err.message);
      }
    }

    function resetAll() {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      fileInput.value = '';
      zoomIn.value = '1';
      panXIn.value = '0';
      panYIn.value = '0';
      canvas.width = canvas.height = 0;
      canvas.hidden = true;
      updateButtons(false);
      ctx.setNotice('Upload or paste a photo to crop into a crisp circular avatar.');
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
        zoomIn.value = '1';
        panXIn.value = '0';
        panYIn.value = '0';
        render();
      };
      img.onerror = () => {
        URL.revokeObjectURL(nextUrl);
        ctx.setNotice('Could not open this image. Try another file.');
      };
      img.src = nextUrl;
    }

    function exportAvatar(mime, filename) {
      if (!sourceImg) return;
      try {
        const out = document.createElement('canvas');
        drawAvatar(out);
        out.toBlob(blob => {
          download(blob, filename);
          out.width = out.height = 0;
        }, mime, 0.94);
      } catch (err) {
        ctx.setNotice(err.message);
      }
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
    sizeSelect.onchange = render;
    borderW.oninput = render;
    borderColor.oninput = render;
    zoomIn.oninput = render;
    panXIn.oninput = render;
    panYIn.oninput = render;
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('drop', onDrop);

    root.append(drop, fields, sliders, actions, canvas);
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

  (mmt.panels ??= {})['circle-crop'] = { mount };
})();
