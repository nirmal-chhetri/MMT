(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const MAX_BYTES = 12000000;
    let sourceImg = null;
    let sourceUrl = null;
    let regions = [];
    let dragStart = null;
    let dragCurr = null;
    let pointerId = null;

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
      type: 'file',
      accept: 'image/png,image/jpeg,image/webp'
    });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);

    const controls = element('div', '', 'panel-actions');
    const modeSelect = field(controls, 'Effect', {}, 'select');
    [
      ['Pixelate', 'pixelate'],
      ['Blur', 'blur'],
      ['Solid redact (black)', 'solid']
    ].forEach(([label, value]) => modeSelect.add(new Option(label, value)));

    const strengthWrap = element('label', 'Strength');
    const strengthInput = Object.assign(element('input'), {
      type: 'range',
      min: '6',
      max: '40',
      step: '2',
      value: '16'
    });
    strengthWrap.append(strengthInput);
    controls.append(strengthWrap);

    const canvas = element('canvas');
    canvas.setAttribute('aria-label', 'Image censorship canvas. Drag to hide an area.');
    canvas.setAttribute('role', 'img');
    canvas.style.maxWidth = '100%';
    canvas.style.height = 'auto';
    canvas.style.borderRadius = '8px';
    canvas.style.border = '1px solid var(--border, #cbd5e1)';
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'crosshair';
    canvas.style.display = 'block';
    canvas.hidden = true;

    const actions = element('div', '', 'panel-actions');
    const undoBtn = button('Undo', () => {
      if (!regions.length) return;
      regions.pop();
      render();
    });
    const clearBoxesBtn = button('Clear boxes', () => {
      regions = [];
      render();
    });
    const clearImgBtn = button('Clear image', () => resetAll());
    const pngBtn = button('Download PNG', () => exportImage('image/png', 'censored-image.png'), true);
    const jpgBtn = button('Download JPG', () => exportImage('image/jpeg', 'censored-image.jpg'), false);
    actions.append(undoBtn, clearBoxesBtn, clearImgBtn, pngBtn, jpgBtn);

    function applyRegions(targetCanvas, list) {
      const w = sourceImg.naturalWidth;
      const h = sourceImg.naturalHeight;
      targetCanvas.width = w;
      targetCanvas.height = h;
      const pen = targetCanvas.getContext('2d', { willReadFrequently: true });
      pen.drawImage(sourceImg, 0, 0, w, h);
      if (!list.length) return pen;
      const imgData = pen.getImageData(0, 0, w, h);
      for (const box of list) {
        if (box.mode === 'solid') core.solidRegion(imgData.data, w, h, box.rect);
        else if (box.mode === 'blur') core.blurRegion(imgData.data, w, h, box.rect, box.strength);
        else core.pixelateRegion(imgData.data, w, h, box.rect, box.strength);
      }
      pen.putImageData(imgData, 0, 0);
      return pen;
    }

    function updateButtons() {
      const hasImg = Boolean(sourceImg);
      strengthWrap.hidden = modeSelect.value === 'solid';
      undoBtn.disabled = !regions.length;
      clearBoxesBtn.disabled = !regions.length;
      clearImgBtn.disabled = !hasImg;
      pngBtn.disabled = !hasImg;
      jpgBtn.disabled = !hasImg;
    }

    function render() {
      if (!sourceImg) {
        canvas.hidden = true;
        updateButtons();
        return;
      }
      const pen = applyRegions(canvas, regions);
      if (dragStart && dragCurr) {
        const previewRect = core.normalizeRect(
          dragStart.x, dragStart.y, dragCurr.x, dragCurr.y,
          sourceImg.naturalWidth, sourceImg.naturalHeight
        );
        if (previewRect) {
          pen.save();
          pen.strokeStyle = '#ef4444';
          pen.lineWidth = Math.max(2, Math.round(sourceImg.naturalWidth / 300));
          pen.setLineDash([8, 6]);
          pen.strokeRect(previewRect.x, previewRect.y, previewRect.w, previewRect.h);
          pen.restore();
        }
      }
      canvas.hidden = false;
      ctx.setNotice(regions.length
        ? regions.length + (regions.length === 1 ? ' area' : ' areas') + ' hidden. Drag to add more or download below.'
        : 'Drag across the image to blur, pixelate or redact sensitive areas.');
      updateButtons();
    }

    function resetAll() {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      regions = [];
      dragStart = dragCurr = null;
      pointerId = null;
      fileInput.value = '';
      canvas.width = canvas.height = 0;
      canvas.hidden = true;
      ctx.setNotice('Choose or paste a screenshot to censor sensitive details locally.');
      updateButtons();
    }

    function loadFile(file) {
      if (!file) return;
      if (file.size > MAX_BYTES) {
        ctx.setNotice('Choose an image up to 12 MB.');
        return;
      }
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
        ctx.setNotice('Choose a JPEG, PNG or WebP image.');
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
        regions = [];
        render();
      };
      img.onerror = () => {
        URL.revokeObjectURL(nextUrl);
        ctx.setNotice('Could not open this image. Try another JPEG, PNG or WebP file.');
      };
      img.src = nextUrl;
    }

    function canvasPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * sourceImg.naturalWidth,
        y: ((e.clientY - rect.top) / rect.height) * sourceImg.naturalHeight
      };
    }

    function onPointerDown(e) {
      if (!sourceImg || e.button > 0 || pointerId !== null) return;
      pointerId = e.pointerId;
      canvas.setPointerCapture(pointerId);
      dragStart = dragCurr = canvasPoint(e);
      render();
    }
    function onPointerMove(e) {
      if (!sourceImg || e.pointerId !== pointerId || !dragStart) return;
      dragCurr = canvasPoint(e);
      render();
    }
    function onPointerUp(e) {
      if (e.pointerId !== pointerId) return;
      if (sourceImg && dragStart && dragCurr) {
        const rect = core.normalizeRect(
          dragStart.x, dragStart.y, dragCurr.x, dragCurr.y,
          sourceImg.naturalWidth, sourceImg.naturalHeight
        );
        if (rect) {
          regions.push({ rect, mode: modeSelect.value, strength: Number(strengthInput.value) });
        }
      }
      pointerId = null;
      dragStart = dragCurr = null;
      render();
    }

    function exportImage(mime, filename) {
      if (!sourceImg) return;
      const out = document.createElement('canvas');
      applyRegions(out, regions);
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

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('lostpointercapture', onPointerUp);
    modeSelect.onchange = updateButtons;
    fileInput.onchange = () => loadFile(fileInput.files?.[0]);
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('drop', onDrop);

    root.append(drop, controls, actions, canvas);
    resetAll();

    return () => {
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('dragover', onDrag);
      document.removeEventListener('drop', onDrop);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('lostpointercapture', onPointerUp);
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      canvas.width = canvas.height = 0;
    };
  }

  (mmt.panels ??= {})['image-blur'] = { mount };
})();
