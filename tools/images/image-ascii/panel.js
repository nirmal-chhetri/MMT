(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const MAX_BYTES = 12000000;
    let sourceImg = null;
    let sourceUrl = null;
    let currentAscii = '';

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
    const widthIn = field(fields, 'Output width (24–140 chars)', { type: 'range', min: '24', max: '140', step: '2', value: '80' });
    const rampSel = field(fields, 'Character ramp', {}, 'select');
    [
      ['Standard (@%#*+=-:. )', 'standard'],
      ['Detailed (70 chars)', 'detailed'],
      ['Block shading (█▓▒░ )', 'blocks'],
      ['Minimal (#+-. )', 'minimal']
    ].forEach(([l, v]) => rampSel.add(new Option(l, v)));

    const invertWrap = element('label', '');
    invertWrap.style.display = 'inline-flex';
    invertWrap.style.alignItems = 'center';
    invertWrap.style.gap = '6px';
    const invertBox = Object.assign(element('input'), { type: 'checkbox', checked: false });
    invertWrap.append(invertBox, document.createTextNode('Invert brightness (for dark backgrounds)'));

    const actions = element('div', '', 'panel-actions');
    const copyBtn = button('Copy ASCII art', () => ctx.copyResult(outputPre), true);
    const dlBtn = button('Download .txt', () => {
      if (!currentAscii) return;
      download(new Blob([currentAscii], { type: 'text/plain;charset=utf-8' }), 'ascii-art.txt');
    });
    const clearBtn = button('Clear', () => resetAll());
    actions.append(copyBtn, dlBtn, clearBtn);

    const outputPre = element('pre');
    outputPre.setAttribute('aria-label', 'ASCII art output');
    outputPre.style.maxWidth = '100%';
    outputPre.style.overflowX = 'auto';
    outputPre.style.padding = '14px';
    outputPre.style.background = 'var(--surface)';
    outputPre.style.border = '1px solid var(--line)';
    outputPre.style.borderRadius = '10px';
    outputPre.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
    outputPre.style.fontSize = '9px';
    outputPre.style.lineHeight = '1.05';
    outputPre.style.letterSpacing = '0';
    outputPre.hidden = true;

    function updateButtons() {
      const ok = Boolean(currentAscii);
      copyBtn.disabled = !ok;
      dlBtn.disabled = !ok;
      clearBtn.disabled = !sourceImg;
      outputPre.hidden = !ok;
    }

    function render() {
      if (!sourceImg) {
        currentAscii = '';
        outputPre.textContent = '';
        updateButtons();
        return;
      }
      const cols = Math.max(24, Math.min(140, Math.round(widthIn.valueAsNumber || 80)));
      const aspect = sourceImg.naturalHeight / sourceImg.naturalWidth;
      // Character cells are roughly twice as tall as they are wide
      const rows = Math.max(1, Math.min(160, Math.round(cols * aspect * 0.5)));

      const c = document.createElement('canvas');
      c.width = cols;
      c.height = rows;
      const pen = c.getContext('2d', { willReadFrequently: true });
      pen.drawImage(sourceImg, 0, 0, cols, rows);
      const data = pen.getImageData(0, 0, cols, rows).data;
      c.width = c.height = 0;

      currentAscii = core.pixelsToAscii(data, cols, rows, {
        ramp: rampSel.value,
        invert: invertBox.checked
      });
      outputPre.textContent = currentAscii;
      updateButtons();
      ctx.setNotice('Rendered ' + cols + '×' + rows + ' ASCII characters locally.');
    }

    function resetAll() {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      currentAscii = '';
      fileInput.value = '';
      outputPre.textContent = '';
      updateButtons();
      ctx.setNotice('Upload or paste a photo to turn it into ASCII text art.');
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
    widthIn.oninput = render;
    rampSel.onchange = render;
    invertBox.onchange = render;
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('drop', onDrop);

    root.append(drop, fields, invertWrap, actions, outputPre);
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

  (mmt.panels ??= {})['image-ascii'] = { mount };
})();
