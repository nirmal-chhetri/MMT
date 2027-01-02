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
    drop.append(element('strong', 'Choose an image, drop it here, or press Ctrl+V'));
    drop.append(element('small', 'JPEG, PNG or WebP · Up to 12 MB · Full-resolution export locally'));
    const fileInput = Object.assign(element('input'), {
      type: 'file', accept: 'image/png,image/jpeg,image/webp'
    });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);

    const fields = element('div', '', 'fields');
    const textInput = field(fields, 'Watermark text', { type: 'text', maxLength: 120, value: '© Sample' });
    const modeSelect = field(fields, 'Placement', {}, 'select');
    [
      ['Tiled grid', 'tiled'],
      ['Bottom right', 'bottom-right'],
      ['Center', 'center'],
      ['Bottom left', 'bottom-left'],
      ['Top right', 'top-right'],
      ['Top left', 'top-left']
    ].forEach(([l, v]) => modeSelect.add(new Option(l, v)));
    const opacityInput = field(fields, 'Opacity (10–100%)', { type: 'number', min: '10', max: '100', step: '5', value: '35' });
    const fontInput = field(fields, 'Font size (12–300 px)', { type: 'number', min: '12', max: '300', step: '2', value: '42' });
    const angleInput = field(fields, 'Angle (-60° to 60°)', { type: 'number', min: '-60', max: '60', step: '5', value: '-25' });
    const colorInput = field(fields, 'Color', { type: 'color', value: '#ffffff' });

    const canvas = element('canvas');
    canvas.setAttribute('aria-label', 'Watermarked image preview');
    canvas.setAttribute('role', 'img');
    canvas.style.maxWidth = '100%';
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    canvas.style.borderRadius = '8px';
    canvas.style.border = '1px solid var(--line)';
    canvas.style.display = 'block';
    canvas.hidden = true;

    const actions = element('div', '', 'panel-actions');
    const pngBtn = button('Download PNG', () => exportImage('image/png', 'watermarked.png'), true);
    const jpgBtn = button('Download JPG', () => exportImage('image/jpeg', 'watermarked.jpg'));
    const clearBtn = button('Clear image', () => resetAll());
    actions.append(pngBtn, jpgBtn, clearBtn);

    function drawWatermarked(target) {
      const w = sourceImg.naturalWidth;
      const h = sourceImg.naturalHeight;
      target.width = w;
      target.height = h;
      const pen = target.getContext('2d');
      pen.clearRect(0, 0, w, h);
      pen.drawImage(sourceImg, 0, 0, w, h);

      const opts = core.validateWatermarkOptions({
        text: textInput.value,
        opacity: opacityInput.valueAsNumber,
        angle: angleInput.valueAsNumber,
        fontSize: fontInput.valueAsNumber
      });

      const scaleFactor = Math.max(1, Math.min(w, h) / 900);
      const px = Math.round(opts.fontSize * scaleFactor);
      const spacing = Math.max(px * 4, Math.round(Math.min(w, h) * 0.34));
      const placements = core.computeWatermarkPlacements(w, h, modeSelect.value, spacing);
      const rad = (opts.angle * Math.PI) / 180;

      pen.save();
      pen.globalAlpha = opts.opacity / 100;
      pen.fillStyle = colorInput.value;
      pen.font = '700 ' + px + 'px system-ui, sans-serif';
      pen.shadowColor = 'rgba(0, 0, 0, 0.35)';
      pen.shadowBlur = Math.max(2, Math.round(px * 0.12));

      for (const pt of placements) {
        pen.save();
        pen.translate(pt.x, pt.y);
        pen.rotate(rad);
        pen.textAlign = pt.align;
        pen.textBaseline = pt.baseline;
        pen.fillText(opts.text, 0, 0);
        pen.restore();
      }
      pen.restore();
    }

    function updateButtons(ok) {
      pngBtn.disabled = !ok;
      jpgBtn.disabled = !ok;
      clearBtn.disabled = !sourceImg;
    }

    function render() {
      if (!sourceImg) {
        canvas.hidden = true;
        updateButtons(false);
        return;
      }
      try {
        drawWatermarked(canvas);
        canvas.hidden = false;
        updateButtons(true);
        ctx.setNotice('Ready (' + sourceImg.naturalWidth + '×' + sourceImg.naturalHeight + ' px). Export keeps native resolution.');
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
      canvas.width = canvas.height = 0;
      canvas.hidden = true;
      updateButtons(false);
      ctx.setNotice('Choose or paste an image to apply a watermark offline.');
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
        ctx.setNotice('Could not open this image. Try another JPEG, PNG or WebP file.');
      };
      img.src = nextUrl;
    }

    function exportImage(mime, filename) {
      if (!sourceImg) return;
      try {
        const out = document.createElement('canvas');
        drawWatermarked(out);
        if (mime === 'image/jpeg') {
          const flat = document.createElement('canvas');
          flat.width = out.width;
          flat.height = out.height;
          const fp = flat.getContext('2d');
          fp.fillStyle = '#ffffff';
          fp.fillRect(0, 0, flat.width, flat.height);
          fp.drawImage(out, 0, 0);
          flat.toBlob(blob => {
            download(blob, filename);
            out.width = out.height = flat.width = flat.height = 0;
          }, mime, 0.92);
        } else {
          out.toBlob(blob => {
            download(blob, filename);
            out.width = out.height = 0;
          }, mime);
        }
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
    textInput.oninput = render;
    modeSelect.onchange = render;
    opacityInput.oninput = render;
    fontInput.oninput = render;
    angleInput.oninput = render;
    colorInput.oninput = render;
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('drop', onDrop);

    root.append(drop, fields, actions, canvas);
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

  (mmt.panels ??= {})['image-watermark'] = { mount };
})();
