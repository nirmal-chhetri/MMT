(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const MAX_BYTES = 12000000;
    let sourceImg = null;
    let sourceUrl = null;
    let busy = false;

    const drop = element('label', '', 'pdf-drop');
    drop.style.display = 'grid';
    drop.style.gap = '4px';
    drop.style.padding = '16px';
    drop.style.border = '2px dashed var(--border, #94a3b8)';
    drop.style.borderRadius = '10px';
    drop.style.textAlign = 'center';
    drop.style.cursor = 'pointer';
    drop.append(element('strong', 'Choose a photo, drop it here, or press Ctrl+V'));
    drop.append(element('small', 'JPEG, PNG or WebP · Up to 12 MB · Processed locally'));
    const fileInput = Object.assign(element('input'), {
      type: 'file',
      accept: 'image/png,image/jpeg,image/webp'
    });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);

    const presetRow = element('div', '', 'panel-actions');
    const presetSelect = field(presetRow, 'Photo size preset', {}, 'select');
    for (const p of core.PRESETS) presetSelect.add(new Option(p.label, p.id));

    const targetWrap = element('label', 'Target max size (KB, optional)');
    const targetInput = Object.assign(element('input'), {
      type: 'number',
      min: 1,
      max: 5000,
      step: 1,
      inputMode: 'numeric',
      placeholder: 'Optional, e.g. 50'
    });
    targetWrap.append(targetInput);
    const kbBar = element('div', '', 'panel-actions');
    for (const kb of [20, 50, 100]) {
      kbBar.append(button(kb + ' KB', () => {
        targetInput.value = String(kb);
      }));
    }
    kbBar.append(button('No limit', () => { targetInput.value = ''; }));

    const sliders = element('div', '', 'panel-actions');
    const zoomInput = field(sliders, 'Zoom', { type: 'range', min: '1', max: '4', step: '0.05', value: '1' });
    const panXInput = field(sliders, 'Horizontal position', { type: 'range', min: '-1', max: '1', step: '0.02', value: '0' });
    const panYInput = field(sliders, 'Vertical position', { type: 'range', min: '-1', max: '1', step: '0.02', value: '0' });

    const canvas = element('canvas');
    canvas.setAttribute('aria-label', 'Passport photo preview');
    canvas.setAttribute('role', 'img');
    canvas.style.maxWidth = '100%';
    canvas.style.height = 'auto';
    canvas.style.borderRadius = '8px';
    canvas.style.border = '1px solid var(--border, #cbd5e1)';
    canvas.style.background = '#ffffff';
    canvas.style.display = 'block';
    canvas.hidden = true;

    const actions = element('div', '', 'panel-actions');
    const downloadPhotoBtn = button('Download Photo (JPG)', () => exportPhoto(), true);
    const downloadSheetBtn = button('Download 4×6 Print Sheet (JPG)', () => exportSheet(), false);
    const clearBtn = button('Clear', () => clearAll(), false);
    actions.append(downloadPhotoBtn, downloadSheetBtn, clearBtn);

    function currentPreset() {
      return core.getPreset(presetSelect.value);
    }

    function updateButtons() {
      const ready = Boolean(sourceImg) && !busy;
      downloadPhotoBtn.disabled = !ready;
      downloadSheetBtn.disabled = !ready;
      clearBtn.disabled = !sourceImg;
    }

    function drawCropped(dstCanvas, preset, withGuides) {
      dstCanvas.width = preset.width;
      dstCanvas.height = preset.height;
      const pen = dstCanvas.getContext('2d');
      pen.fillStyle = '#ffffff';
      pen.fillRect(0, 0, preset.width, preset.height);
      const crop = core.computeCoverCrop(
        sourceImg.naturalWidth,
        sourceImg.naturalHeight,
        preset.width,
        preset.height,
        Number(zoomInput.value),
        Number(panXInput.value),
        Number(panYInput.value)
      );
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(sourceImg, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, preset.width, preset.height);
      if (withGuides && preset.id !== 'exam-signature') {
        pen.save();
        pen.strokeStyle = 'rgba(37, 99, 235, 0.75)';
        pen.setLineDash([6, 4]);
        pen.lineWidth = Math.max(1.5, preset.width / 260);
        // Eye line (~42% from top) and head oval guide
        pen.beginPath();
        pen.moveTo(0, preset.height * 0.42);
        pen.lineTo(preset.width, preset.height * 0.42);
        pen.stroke();
        pen.beginPath();
        pen.ellipse(preset.width / 2, preset.height * 0.45, preset.width * 0.28, preset.height * 0.34, 0, 0, Math.PI * 2);
        pen.stroke();
        pen.restore();
      }
    }

    function render() {
      if (!sourceImg) {
        canvas.hidden = true;
        updateButtons();
        return;
      }
      const preset = currentPreset();
      drawCropped(canvas, preset, true);
      canvas.hidden = false;
      ctx.setNotice(preset.width + ' × ' + preset.height + ' px ready. Blue guides never appear in downloads.');
      updateButtons();
    }

    function clearAll() {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      fileInput.value = '';
      canvas.width = canvas.height = 0;
      canvas.hidden = true;
      zoomInput.value = '1';
      panXInput.value = '0';
      panYInput.value = '0';
      ctx.setNotice('Choose a photo to begin. Your image never leaves this device.');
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
        zoomInput.value = '1';
        panXInput.value = '0';
        panYInput.value = '0';
        render();
      };
      img.onerror = () => {
        URL.revokeObjectURL(nextUrl);
        ctx.setNotice('Could not open this image. Try another JPEG, PNG or WebP file.');
      };
      img.src = nextUrl;
    }

    function canvasToJpg(c, quality) {
      return new Promise(resolve => c.toBlob(resolve, 'image/jpeg', quality));
    }

    async function exportPhoto() {
      if (!sourceImg || busy) return;
      busy = true;
      updateButtons();
      const preset = currentPreset();
      const out = document.createElement('canvas');
      try {
        drawCropped(out, preset, false);
        const kb = Number(targetInput.value);
        let blob;
        let note = '';
        if (targetInput.value.trim() && Number.isFinite(kb) && kb >= 1) {
          const fitted = await core.fitPhotoBytes(q => canvasToJpg(out, q), Math.round(kb * 1000));
          blob = fitted.blob;
          note = fitted.met
            ? ' (quality ' + Math.round(fitted.quality * 100) + '%)'
            : ' (smallest possible; try a larger KB target)';
        } else {
          blob = await canvasToJpg(out, 0.92);
        }
        if (blob) {
          download(blob, preset.id + '.jpg');
          ctx.setNotice('Downloaded ' + preset.width + ' × ' + preset.height + ' px · ' + (blob.size / 1000).toFixed(1) + ' KB' + note);
        }
      } catch (err) {
        ctx.setNotice(err.message);
      } finally {
        out.width = out.height = 0;
        busy = false;
        updateButtons();
      }
    }

    async function exportSheet() {
      if (!sourceImg || busy) return;
      busy = true;
      updateButtons();
      const preset = currentPreset();
      const single = document.createElement('canvas');
      const sheet = document.createElement('canvas');
      try {
        drawCropped(single, preset, false);
        const sheetW = 1800;
        const sheetH = 1200;
        const layout = core.computeSheetLayout(preset.width, preset.height, sheetW, sheetH, 24);
        sheet.width = sheetW;
        sheet.height = sheetH;
        const pen = sheet.getContext('2d');
        pen.fillStyle = '#ffffff';
        pen.fillRect(0, 0, sheetW, sheetH);
        pen.strokeStyle = '#cbd5e1';
        pen.lineWidth = 2;
        for (const pos of layout.positions) {
          if (layout.rotated) {
            pen.save();
            pen.translate(pos.x + pos.w, pos.y);
            pen.rotate(Math.PI / 2);
            pen.drawImage(single, 0, 0, pos.h, pos.w);
            pen.restore();
          } else {
            pen.drawImage(single, pos.x, pos.y, pos.w, pos.h);
          }
          pen.strokeRect(pos.x, pos.y, pos.w, pos.h);
        }
        const blob = await canvasToJpg(sheet, 0.93);
        if (blob) {
          download(blob, preset.id + '-4x6-sheet.jpg');
          ctx.setNotice('Downloaded 4×6 in print sheet with ' + layout.count + ' copies (' + (blob.size / 1000).toFixed(1) + ' KB).');
        }
      } catch (err) {
        ctx.setNotice(err.message);
      } finally {
        single.width = single.height = sheet.width = sheet.height = 0;
        busy = false;
        updateButtons();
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

    presetSelect.onchange = () => {
      const p = currentPreset();
      targetInput.value = p.defaultMaxKb ? String(p.defaultMaxKb) : '';
      render();
    };
    zoomInput.oninput = render;
    panXInput.oninput = render;
    panYInput.oninput = render;
    fileInput.onchange = () => loadFile(fileInput.files?.[0]);
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('drop', onDrop);

    root.append(drop, presetRow, targetWrap, kbBar, sliders, actions, canvas);
    clearAll();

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

  (mmt.panels ??= {})['passport-photo'] = { mount };
})();
