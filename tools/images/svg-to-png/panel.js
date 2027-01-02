(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const sanitizer = mmt.cores?.['svg-sanitize'];
    let baseW = 512;
    let baseH = 512;
    let sanitized = '';
    let activeUrl = null;
    let scale = 2;

    const drop = element('label', '', 'pdf-drop');
    drop.style.display = 'grid';
    drop.style.gap = '4px';
    drop.style.padding = '14px';
    drop.style.border = '2px dashed var(--border, #94a3b8)';
    drop.style.borderRadius = '10px';
    drop.style.textAlign = 'center';
    drop.style.cursor = 'pointer';
    drop.append(element('strong', 'Choose an .svg file or paste markup below'));
    drop.append(element('small', 'Sanitized locally before rendering · Up to 500 KB'));
    const fileInput = Object.assign(element('input'), {
      type: 'file',
      accept: '.svg,image/svg+xml'
    });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);

    const textarea = field(root, 'SVG markup', {
      rows: 5,
      spellcheck: false,
      placeholder: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="48" fill="#2563eb"/></svg>'
    }, 'textarea');

    const scaleRow = element('div', '', 'panel-actions');
    scaleRow.append(element('small', 'Quick scale:'));
    for (const s of [1, 2, 4]) {
      scaleRow.append(button(s + '×', () => {
        scale = s;
        widthInput.value = '';
        heightInput.value = '';
        parseInput();
      }));
    }

    const sizeRow = element('div', '', 'panel-actions');
    const widthInput = field(sizeRow, 'Custom width (px)', { type: 'number', min: 1, max: 16384, inputMode: 'numeric', placeholder: 'Auto' });
    const heightInput = field(sizeRow, 'Custom height (px)', { type: 'number', min: 1, max: 16384, inputMode: 'numeric', placeholder: 'Auto' });
    const formatSelect = field(sizeRow, 'Output format', {}, 'select');
    [
      ['PNG (transparent)', 'image/png'],
      ['WebP', 'image/webp'],
      ['JPEG (white background)', 'image/jpeg']
    ].forEach(([label, value]) => formatSelect.add(new Option(label, value)));

    const canvas = element('canvas');
    canvas.setAttribute('aria-label', 'Converted image preview');
    canvas.setAttribute('role', 'img');
    canvas.style.maxWidth = '100%';
    canvas.style.height = 'auto';
    canvas.style.borderRadius = '8px';
    canvas.style.border = '1px solid var(--border, #cbd5e1)';
    canvas.style.display = 'block';
    canvas.hidden = true;

    const actions = element('div', '', 'panel-actions');
    const sampleBtn = button('Try example', () => {
      textarea.value = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="#2563eb"/><circle cx="60" cy="60" r="32" fill="#f8fafc"/></svg>';
      parseInput();
    });
    const convertBtn = button('Download image', () => exportRaster(), true);
    const clearBtn = button('Clear', () => {
      textarea.value = '';
      fileInput.value = '';
      clearPreview();
      ctx.setNotice('Choose an SVG file or paste markup to convert locally.');
    });
    actions.append(convertBtn, sampleBtn, clearBtn);

    function clearPreview() {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
      activeUrl = null;
      sanitized = '';
      canvas.width = canvas.height = 0;
      canvas.hidden = true;
      convertBtn.disabled = true;
    }

    function parseInput() {
      clearPreview();
      const raw = textarea.value.trim();
      if (!raw) {
        ctx.setNotice('Choose an SVG file or paste markup to convert locally.');
        return;
      }
      if (!sanitizer) {
        ctx.setNotice('SVG sanitizer failed to load. Reload the page.');
        return;
      }
      try {
        const cleaned = sanitizer.sanitizeSvgDetailed(raw);
        sanitized = cleaned.svg;
        const dims = core.parseSvgDimensions(sanitized);
        baseW = dims.width;
        baseH = dims.height;
        const out = core.computeExportSize(baseW, baseH, {
          scale,
          customWidth: widthInput.value ? Number(widthInput.value) : 0,
          customHeight: heightInput.value ? Number(heightInput.value) : 0
        });
        const ready = core.prepareRasterSvg(sanitized, out.width, out.height);
        const blob = new Blob([ready], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        activeUrl = url;
        const img = new Image();
        img.onload = () => {
          if (activeUrl !== url) {
            URL.revokeObjectURL(url);
            return;
          }
          canvas.width = out.width;
          canvas.height = out.height;
          const pen = canvas.getContext('2d');
          if (formatSelect.value === 'image/jpeg') {
            pen.fillStyle = '#ffffff';
            pen.fillRect(0, 0, out.width, out.height);
          } else {
            pen.clearRect(0, 0, out.width, out.height);
          }
          pen.drawImage(img, 0, 0, out.width, out.height);
          canvas.hidden = false;
          convertBtn.disabled = false;
          const removedNote = cleaned.removedCount
            ? ' · Stripped ' + cleaned.removedCount + ' unsafe item(s).'
            : '';
          ctx.setNotice('Ready: ' + out.width + ' × ' + out.height + ' px (from ' + baseW + '×' + baseH + ')' + removedNote);
        };
        img.onerror = () => {
          if (activeUrl === url) clearPreview();
          ctx.setNotice('Could not rasterize this SVG. Check the markup syntax.');
        };
        img.src = url;
      } catch (err) {
        ctx.setNotice(err.message);
      }
    }

    function exportRaster() {
      if (canvas.hidden || !canvas.width) return;
      const mime = formatSelect.value;
      const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/webp' ? 'webp' : 'png';
      canvas.toBlob(blob => {
        if (!blob) {
          ctx.setNotice('This browser could not export that format. Try PNG.');
          return;
        }
        download(blob, 'converted.' + ext);
      }, mime, mime === 'image/png' ? undefined : 0.92);
    }

    async function loadFile(file) {
      if (!file) return;
      if (file.size > 500000) {
        ctx.setNotice('Choose an SVG file up to 500 KB.');
        return;
      }
      textarea.value = await file.text();
      parseInput();
    }

    fileInput.onchange = () => loadFile(fileInput.files?.[0]);
    textarea.oninput = parseInput;
    widthInput.oninput = parseInput;
    heightInput.oninput = parseInput;
    formatSelect.onchange = parseInput;

    root.append(drop, scaleRow, sizeRow, actions, canvas);
    clearPreview();
    ctx.setNotice('Choose an SVG file or paste markup to convert locally.');

    return () => {
      clearPreview();
    };
  }

  (mmt.panels ??= {})['svg-to-png'] = { mount };
})();
