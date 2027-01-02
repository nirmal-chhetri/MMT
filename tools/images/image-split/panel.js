(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const MAX_BYTES = 12000000;
    let sourceImg = null;
    let sourceUrl = null;
    let tileUrls = [];

    const drop = element('label', '', 'pdf-drop');
    drop.style.display = 'grid';
    drop.style.gap = '4px';
    drop.style.padding = '16px';
    drop.style.border = '2px dashed var(--border, #94a3b8)';
    drop.style.borderRadius = '10px';
    drop.style.textAlign = 'center';
    drop.style.cursor = 'pointer';
    drop.append(element('strong', 'Choose an image, drop it here, or press Ctrl+V'));
    drop.append(element('small', 'JPEG, PNG or WebP · Up to 12 MB · Slice lines stay preview-only'));
    const fileInput = Object.assign(element('input'), {
      type: 'file', accept: 'image/png,image/jpeg,image/webp'
    });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);

    const presets = element('div', '', 'panel-actions');
    presets.append(
      button('3×3 Grid', () => setGrid(3, 3)),
      button('3×1 Panorama', () => setGrid(3, 1)),
      button('2×2 Split', () => setGrid(2, 2))
    );

    const fields = element('div', '', 'fields');
    const colsIn = field(fields, 'Columns (1–6)', { type: 'number', min: '1', max: '6', step: '1', value: '3' });
    const rowsIn = field(fields, 'Rows (1–6)', { type: 'number', min: '1', max: '6', step: '1', value: '3' });
    const fmtSelect = field(fields, 'Export format', {}, 'select');
    fmtSelect.add(new Option('PNG (lossless)', 'image/png'));
    fmtSelect.add(new Option('JPEG (smaller)', 'image/jpeg'));

    const canvas = element('canvas');
    canvas.setAttribute('aria-label', 'Grid preview with dashed slice lines');
    canvas.setAttribute('role', 'img');
    canvas.style.maxWidth = '100%';
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    canvas.style.borderRadius = '8px';
    canvas.style.border = '1px solid var(--line)';
    canvas.style.display = 'block';
    canvas.hidden = true;

    const actions = element('div', '', 'panel-actions');
    const zipBtn = button('Download All Tiles (.zip)', () => exportZip(), true);
    const buildLinksBtn = button('Preview individual tiles', () => buildTileLinks());
    const clearBtn = button('Clear image', () => resetAll());
    actions.append(zipBtn, buildLinksBtn, clearBtn);

    const tileList = element('div');
    tileList.style.display = 'flex';
    tileList.style.flexWrap = 'wrap';
    tileList.style.gap = '8px';

    function revokeTileUrls() {
      for (const u of tileUrls) URL.revokeObjectURL(u);
      tileUrls = [];
      tileList.replaceChildren();
    }

    function setGrid(c, r) {
      colsIn.value = String(c);
      rowsIn.value = String(r);
      render();
    }

    function getSlices() {
      return core.computeGridSlices(
        sourceImg.naturalWidth,
        sourceImg.naturalHeight,
        Math.trunc(colsIn.valueAsNumber),
        Math.trunc(rowsIn.valueAsNumber)
      );
    }

    function render() {
      revokeTileUrls();
      if (!sourceImg) {
        canvas.hidden = true;
        zipBtn.disabled = true;
        buildLinksBtn.disabled = true;
        clearBtn.disabled = true;
        return;
      }
      try {
        const slices = getSlices();
        const w = sourceImg.naturalWidth;
        const h = sourceImg.naturalHeight;
        canvas.width = w;
        canvas.height = h;
        const pen = canvas.getContext('2d');
        pen.drawImage(sourceImg, 0, 0, w, h);
        pen.save();
        pen.strokeStyle = '#ef4444';
        pen.lineWidth = Math.max(2, Math.round(Math.max(w, h) / 260));
        pen.setLineDash([10, 8]);
        for (const s of slices) {
          pen.strokeRect(s.sx, s.sy, s.sw, s.sh);
        }
        pen.restore();
        canvas.hidden = false;
        zipBtn.disabled = false;
        buildLinksBtn.disabled = false;
        clearBtn.disabled = false;
        ctx.setNotice('Ready to export ' + slices.length + ' tiles without guide lines.');
      } catch (err) {
        zipBtn.disabled = true;
        buildLinksBtn.disabled = true;
        ctx.setNotice(err.message);
      }
    }

    async function renderSliceBlob(slice, mime) {
      const c = document.createElement('canvas');
      c.width = slice.sw;
      c.height = slice.sh;
      const pen = c.getContext('2d');
      if (mime === 'image/jpeg') {
        pen.fillStyle = '#ffffff';
        pen.fillRect(0, 0, c.width, c.height);
      }
      pen.drawImage(sourceImg, slice.sx, slice.sy, slice.sw, slice.sh, 0, 0, slice.sw, slice.sh);
      const blob = await new Promise(resolve => c.toBlob(resolve, mime, mime === 'image/jpeg' ? 0.92 : undefined));
      c.width = c.height = 0;
      return blob;
    }

    async function exportZip() {
      if (!sourceImg) return;
      try {
        const slices = getSlices();
        const mime = fmtSelect.value;
        const ext = mime === 'image/jpeg' ? 'jpg' : 'png';
        const entries = [];
        for (const s of slices) {
          const blob = await renderSliceBlob(s, mime);
          const bytes = new Uint8Array(await blob.arrayBuffer());
          entries.push({ name: 'tile-r' + (s.row + 1) + '-c' + (s.col + 1) + '.' + ext, bytes });
        }
        const zip = core.buildStoreZip(entries);
        download(new Blob([zip], { type: 'application/zip' }), 'image-grid-tiles.zip');
        ctx.setNotice('Downloaded ' + entries.length + ' tiles in image-grid-tiles.zip.');
      } catch (err) {
        ctx.setNotice(err.message);
      }
    }

    async function buildTileLinks() {
      if (!sourceImg) return;
      revokeTileUrls();
      try {
        const slices = getSlices();
        const mime = fmtSelect.value;
        const ext = mime === 'image/jpeg' ? 'jpg' : 'png';
        for (const s of slices) {
          const blob = await renderSliceBlob(s, mime);
          const url = URL.createObjectURL(blob);
          tileUrls.push(url);
          const a = element('a', 'Tile ' + s.index + ' (R' + (s.row + 1) + 'C' + (s.col + 1) + ')', 'link');
          a.href = url;
          a.download = 'tile-r' + (s.row + 1) + '-c' + (s.col + 1) + '.' + ext;
          a.style.padding = '8px 12px';
          a.style.border = '1px solid var(--line)';
          a.style.borderRadius = '8px';
          tileList.append(a);
        }
        ctx.setNotice('Generated ' + slices.length + ' individual tile download links.');
      } catch (err) {
        ctx.setNotice(err.message);
      }
    }

    function resetAll() {
      revokeTileUrls();
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      fileInput.value = '';
      canvas.width = canvas.height = 0;
      canvas.hidden = true;
      zipBtn.disabled = true;
      buildLinksBtn.disabled = true;
      clearBtn.disabled = true;
      ctx.setNotice('Choose or paste an image to slice into a grid offline.');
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
    colsIn.oninput = render;
    rowsIn.oninput = render;
    fmtSelect.onchange = render;
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('drop', onDrop);

    root.append(drop, presets, fields, actions, canvas, tileList);
    resetAll();

    return () => {
      revokeTileUrls();
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('dragover', onDrag);
      document.removeEventListener('drop', onDrop);
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      canvas.width = canvas.height = 0;
    };
  }

  (mmt.panels ??= {})['image-split'] = { mount };
})();
