(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const MAX_BYTES = 12000000;
    let sourceImg = null;
    let sourceUrl = null;
    let palette = [];

    const drop = element('label', '', 'pdf-drop');
    drop.style.display = 'grid';
    drop.style.gap = '4px';
    drop.style.padding = '16px';
    drop.style.border = '2px dashed var(--border, #94a3b8)';
    drop.style.borderRadius = '10px';
    drop.style.textAlign = 'center';
    drop.style.cursor = 'pointer';
    drop.append(element('strong', 'Choose an image, drop it here, or press Ctrl+V'));
    drop.append(element('small', 'JPEG, PNG or WebP · Up to 12 MB · Processed locally'));
    const fileInput = Object.assign(element('input'), {
      type: 'file', accept: 'image/png,image/jpeg,image/webp'
    });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);

    const fields = element('div', '', 'fields');
    const countSel = field(fields, 'Colors to extract', {}, 'select');
    for (let n = 3; n <= 10; n++) {
      countSel.add(new Option(n + ' colors', String(n), n === 6, n === 6));
    }

    const actions = element('div', '', 'panel-actions');
    const copyCssBtn = button('Copy CSS variables', () => {
      if (!palette.length) return;
      cssArea.value = core.formatCssVariables(palette);
      ctx.copyResult(cssArea);
    }, true);
    const pngBtn = button('Download Palette PNG', () => exportPalettePng());
    const clearBtn = button('Clear image', () => resetAll());
    actions.append(copyCssBtn, pngBtn, clearBtn);

    const swatches = element('div');
    swatches.style.display = 'grid';
    swatches.style.gridTemplateColumns = 'repeat(auto-fit, minmax(150px, 1fr))';
    swatches.style.gap = '10px';

    const cssWrap = element('div');
    const cssArea = field(cssWrap, 'CSS custom properties', { rows: 6, readOnly: true, spellcheck: false }, 'textarea');
    cssArea.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
    cssWrap.hidden = true;

    function updateButtons() {
      const ok = palette.length > 0;
      copyCssBtn.disabled = !ok;
      pngBtn.disabled = !ok;
      clearBtn.disabled = !sourceImg;
      cssWrap.hidden = !ok;
    }

    function renderSwatches() {
      swatches.replaceChildren();
      for (const c of palette) {
        const card = element('div');
        card.style.border = '1px solid var(--line)';
        card.style.borderRadius = '10px';
        card.style.overflow = 'hidden';
        card.style.background = 'var(--surface)';

        const chip = element('div');
        chip.style.height = '68px';
        chip.style.background = c.hex;

        const body = element('div');
        body.style.padding = '8px 10px';
        body.style.display = 'grid';
        body.style.gap = '3px';
        body.style.fontSize = '0.82rem';
        body.style.fontVariantNumeric = 'tabular-nums';

        const hexLine = element('strong', c.hex.toUpperCase() + ' · ' + c.pct + '%');
        const rgbLine = element('span', c.rgb);
        const hslLine = element('span', c.hsl);
        const cpBtn = button('Copy ' + c.hex.toUpperCase(), () => {
          const tmp = element('span', c.hex.toUpperCase());
          ctx.copyResult(tmp);
        });
        cpBtn.style.minHeight = '36px';
        cpBtn.style.marginTop = '4px';

        body.append(hexLine, rgbLine, hslLine, cpBtn);
        card.append(chip, body);
        swatches.append(card);
      }
      cssArea.value = core.formatCssVariables(palette);
      updateButtons();
    }

    function extract() {
      if (!sourceImg) {
        palette = [];
        renderSwatches();
        return;
      }
      const maxSide = 160;
      const ratio = Math.min(1, maxSide / Math.max(sourceImg.naturalWidth, sourceImg.naturalHeight));
      const w = Math.max(1, Math.round(sourceImg.naturalWidth * ratio));
      const h = Math.max(1, Math.round(sourceImg.naturalHeight * ratio));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const pen = c.getContext('2d', { willReadFrequently: true });
      pen.drawImage(sourceImg, 0, 0, w, h);
      const data = pen.getImageData(0, 0, w, h).data;
      c.width = c.height = 0;

      palette = core.extractDominantColors(data, Number(countSel.value));
      renderSwatches();
      ctx.setNotice('Extracted ' + palette.length + ' dominant colors locally.');
    }

    function exportPalettePng() {
      if (!palette.length) return;
      const cardW = 1200;
      const cardH = 360;
      const out = document.createElement('canvas');
      out.width = cardW;
      out.height = cardH;
      const pen = out.getContext('2d');
      const colW = cardW / palette.length;
      palette.forEach((c, i) => {
        const x = Math.round(i * colW);
        const w = Math.round((i + 1) * colW) - x;
        pen.fillStyle = c.hex;
        pen.fillRect(x, 0, w, cardH - 76);
        pen.fillStyle = '#ffffff';
        pen.fillRect(x, cardH - 76, w, 76);
        pen.fillStyle = '#0f172a';
        pen.textAlign = 'center';
        pen.font = '700 20px system-ui, sans-serif';
        pen.fillText(c.hex.toUpperCase(), x + w / 2, cardH - 42);
        pen.font = '500 15px system-ui, sans-serif';
        pen.fillStyle = '#475569';
        pen.fillText(c.pct + '%', x + w / 2, cardH - 18);
      });
      out.toBlob(blob => {
        download(blob, 'color-palette.png');
        out.width = out.height = 0;
      }, 'image/png');
    }

    function resetAll() {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      palette = [];
      fileInput.value = '';
      renderSwatches();
      ctx.setNotice('Upload or paste an image to extract its dominant color palette.');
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
        if (sourceUrl) URL.revokeObjectURL(sourceUrl);
        sourceUrl = nextUrl;
        sourceImg = img;
        extract();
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
    countSel.onchange = extract;
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('drop', onDrop);

    root.append(drop, fields, actions, swatches, cssWrap);
    resetAll();

    return () => {
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('dragover', onDrag);
      document.removeEventListener('drop', onDrop);
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
    };
  }

  (mmt.panels ??= {})['palette-extract'] = { mount };
})();
