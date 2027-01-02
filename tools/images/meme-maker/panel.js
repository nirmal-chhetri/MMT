(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const MAX_BYTES = 12000000;
    let sourceImg = null;
    let sourceUrl = null;
    let blankMode = null; // null | 'dark' | 'light'

    const drop = element('label', '', 'pdf-drop');
    drop.style.display = 'grid';
    drop.style.gap = '4px';
    drop.style.padding = '16px';
    drop.style.border = '2px dashed var(--border, #94a3b8)';
    drop.style.borderRadius = '10px';
    drop.style.textAlign = 'center';
    drop.style.cursor = 'pointer';
    drop.append(element('strong', 'Choose an image, drop it here, or press Ctrl+V'));
    drop.append(element('small', 'JPEG, PNG or WebP · Up to 12 MB · No watermark, 100% local'));
    const fileInput = Object.assign(element('input'), {
      type: 'file', accept: 'image/png,image/jpeg,image/webp'
    });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);

    const quickRow = element('div', '', 'panel-actions');
    quickRow.append(
      button('Use blank dark card (800×600)', () => useBlank('dark')),
      button('Use blank light card (800×600)', () => useBlank('light'))
    );

    const fields = element('div', '', 'fields');
    const topIn = field(fields, 'Top text', { type: 'text', maxLength: 180, value: 'WHEN IT WORKS' });
    const botIn = field(fields, 'Bottom text', { type: 'text', maxLength: 180, value: '100% OFFLINE' });
    const styleSel = field(fields, 'Meme style', {}, 'select');
    styleSel.add(new Option('Classic Impact overlay', 'classic'));
    styleSel.add(new Option('Top white caption bar', 'bar'));
    const scaleIn = field(fields, 'Font scale (0.5–2×)', { type: 'range', min: '0.5', max: '2', step: '0.05', value: '1' });
    const fillIn = field(fields, 'Text color', { type: 'color', value: '#ffffff' });
    const strokeIn = field(fields, 'Outline color', { type: 'color', value: '#000000' });

    const upperWrap = element('label', '');
    upperWrap.style.display = 'inline-flex';
    upperWrap.style.alignItems = 'center';
    upperWrap.style.gap = '6px';
    const upperBox = Object.assign(element('input'), { type: 'checkbox', checked: true });
    upperWrap.append(upperBox, document.createTextNode('Uppercase captions'));

    const canvas = element('canvas');
    canvas.setAttribute('aria-label', 'Meme preview canvas');
    canvas.setAttribute('role', 'img');
    canvas.style.maxWidth = '100%';
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    canvas.style.borderRadius = '8px';
    canvas.style.border = '1px solid var(--line)';
    canvas.style.display = 'block';
    canvas.hidden = true;

    const actions = element('div', '', 'panel-actions');
    const pngBtn = button('Download PNG', () => exportMeme('image/png', 'meme.png'), true);
    const jpgBtn = button('Download JPG', () => exportMeme('image/jpeg', 'meme.jpg'));
    const clearBtn = button('Clear', () => resetAll());
    actions.append(pngBtn, jpgBtn, clearBtn);

    function hasSource() {
      return Boolean(sourceImg || blankMode);
    }

    function drawMeme(target) {
      const w = sourceImg ? sourceImg.naturalWidth : 800;
      const h = sourceImg ? sourceImg.naturalHeight : 600;
      const layout = core.computeMemeLayout(w, h, {
        style: styleSel.value,
        fontScale: scaleIn.valueAsNumber,
        uppercase: upperBox.checked,
        topText: topIn.value,
        bottomText: botIn.value
      });

      target.width = layout.canvasW;
      target.height = layout.canvasH;
      const pen = target.getContext('2d');
      pen.clearRect(0, 0, layout.canvasW, layout.canvasH);

      if (layout.style === 'bar' && layout.barHeight > 0) {
        pen.fillStyle = '#ffffff';
        pen.fillRect(0, 0, layout.canvasW, layout.barHeight);
      }

      if (sourceImg) {
        pen.drawImage(sourceImg, 0, layout.imageY, w, h);
      } else {
        pen.fillStyle = blankMode === 'light' ? '#f1f5f9' : '#1e293b';
        pen.fillRect(0, layout.imageY, w, h);
      }

      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.lineJoin = 'round';
      pen.miterLimit = 2;

      const fontFamily = layout.style === 'bar'
        ? '700 ' + layout.fontSize + 'px system-ui, -apple-system, sans-serif'
        : '900 ' + layout.fontSize + 'px Impact, "Arial Black", system-ui, sans-serif';
      pen.font = fontFamily;

      layout.topLines.forEach((line, i) => {
        const y = layout.topPositions[i];
        if (layout.style === 'bar') {
          pen.fillStyle = '#0f172a';
          pen.fillText(line, layout.canvasW / 2, y);
        } else {
          pen.strokeStyle = strokeIn.value;
          pen.lineWidth = layout.strokeWidth;
          pen.strokeText(line, layout.canvasW / 2, y);
          pen.fillStyle = fillIn.value;
          pen.fillText(line, layout.canvasW / 2, y);
        }
      });

      layout.bottomLines.forEach((line, i) => {
        const y = layout.bottomPositions[i];
        pen.strokeStyle = strokeIn.value;
        pen.lineWidth = layout.strokeWidth;
        pen.strokeText(line, layout.canvasW / 2, y);
        pen.fillStyle = fillIn.value;
        pen.fillText(line, layout.canvasW / 2, y);
      });
    }

    function updateButtons() {
      const ok = hasSource();
      pngBtn.disabled = !ok;
      jpgBtn.disabled = !ok;
      clearBtn.disabled = !ok;
    }

    function render() {
      if (!hasSource()) {
        canvas.hidden = true;
        updateButtons();
        return;
      }
      drawMeme(canvas);
      canvas.hidden = false;
      updateButtons();
      ctx.setNotice('Ready (' + canvas.width + '×' + canvas.height + ' px). Download PNG or JPG with zero watermark.');
    }

    function useBlank(mode) {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      blankMode = mode;
      fileInput.value = '';
      render();
    }

    function resetAll() {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      blankMode = null;
      fileInput.value = '';
      canvas.width = canvas.height = 0;
      canvas.hidden = true;
      updateButtons();
      ctx.setNotice('Upload or paste an image, or start with a blank card.');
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
        blankMode = null;
        render();
      };
      img.onerror = () => {
        URL.revokeObjectURL(nextUrl);
        ctx.setNotice('Could not open this image. Try another JPEG, PNG or WebP file.');
      };
      img.src = nextUrl;
    }

    function exportMeme(mime, filename) {
      if (!hasSource()) return;
      const out = document.createElement('canvas');
      drawMeme(out);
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

    fileInput.onchange = () => loadFile(fileInput.files?.[0]);
    topIn.oninput = render;
    botIn.oninput = render;
    styleSel.onchange = render;
    scaleIn.oninput = render;
    fillIn.oninput = render;
    strokeIn.oninput = render;
    upperBox.onchange = render;
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('drop', onDrop);

    root.append(drop, quickRow, fields, upperWrap, actions, canvas);
    useBlank('dark');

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

  (mmt.panels ??= {})['meme-maker'] = { mount };
})();
