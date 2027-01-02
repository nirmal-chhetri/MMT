(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    let mode = 'badge';
    let sourceImg = null;
    let sourceUrl = null;

    const modeBar = element('div', '', 'panel-actions');
    const badgeBtn = button('Text / Initials badge', () => setMode('badge'), true);
    const imgBtn = button('Upload image', () => setMode('image'), false);
    modeBar.append(badgeBtn, imgBtn);

    const badgeControls = element('div', '', 'panel-actions');
    const textInput = field(badgeControls, 'Initials (1–2 chars)', { type: 'text', maxLength: 2, value: 'M' });
    const shapeSelect = field(badgeControls, 'Shape', {}, 'select');
    [['Rounded', 'rounded'], ['Square', 'square'], ['Circle', 'circle']].forEach(([l, v]) => shapeSelect.add(new Option(l, v)));
    const bgInput = field(badgeControls, 'Background', { type: 'color', value: '#2563eb' });
    const fgInput = field(badgeControls, 'Text color', { type: 'color', value: '#ffffff' });

    const imgWrap = element('div');
    const drop = element('label', '', 'pdf-drop');
    drop.style.display = 'grid';
    drop.style.gap = '4px';
    drop.style.padding = '14px';
    drop.style.border = '2px dashed var(--border, #94a3b8)';
    drop.style.borderRadius = '10px';
    drop.style.textAlign = 'center';
    drop.style.cursor = 'pointer';
    drop.append(element('strong', 'Choose a square logo PNG/JPG/WebP or press Ctrl+V'));
    drop.append(element('small', 'Processed locally · Up to 12 MB'));
    const fileInput = Object.assign(element('input'), { type: 'file', accept: 'image/png,image/jpeg,image/webp' });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);
    imgWrap.append(drop);

    const nameInput = field(root, 'Site name (for site.webmanifest)', { type: 'text', maxLength: 80, value: 'My Website' });

    const previewRow = element('div', '', 'panel-actions');
    const previews = [16, 32, 64].map(size => {
      const c = element('canvas');
      c.width = c.height = size;
      c.style.width = size + 'px';
      c.style.height = size + 'px';
      c.style.border = '1px solid var(--border, #cbd5e1)';
      c.style.borderRadius = '4px';
      c.setAttribute('aria-label', size + '×' + size + ' favicon preview');
      c.setAttribute('role', 'img');
      const wrap = element('div');
      wrap.style.textAlign = 'center';
      wrap.append(c, element('small', ' ' + size + 'px'));
      previewRow.append(wrap);
      return { size, canvas: c };
    });

    const snippetArea = field(root, 'HTML <head> tags', { rows: 5, readOnly: true, spellcheck: false }, 'textarea');
    snippetArea.value = core.buildHtmlSnippet();

    const actions = element('div', '', 'panel-actions');
    const zipBtn = button('Download Favicon Pack (.zip)', () => exportPack(), true);
    const icoBtn = button('Download favicon.ico', () => exportIcoOnly(), false);
    const copyBtn = button('Copy HTML tags', () => ctx.copyResult(snippetArea), false);
    actions.append(zipBtn, icoBtn, copyBtn);

    function drawIcon(canvas, size) {
      canvas.width = canvas.height = size;
      const pen = canvas.getContext('2d');
      pen.clearRect(0, 0, size, size);
      if (mode === 'image' && sourceImg) {
        const iw = sourceImg.naturalWidth;
        const ih = sourceImg.naturalHeight;
        const side = Math.min(iw, ih);
        pen.imageSmoothingQuality = 'high';
        pen.drawImage(sourceImg, (iw - side) / 2, (ih - side) / 2, side, side, 0, 0, size, size);
        return;
      }
      pen.fillStyle = bgInput.value;
      const shape = shapeSelect.value;
      pen.beginPath();
      if (shape === 'circle') {
        pen.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      } else if (shape === 'rounded') {
        const r = size * 0.22;
        pen.moveTo(r, 0);
        pen.arcTo(size, 0, size, size, r);
        pen.arcTo(size, size, 0, size, r);
        pen.arcTo(0, size, 0, 0, r);
        pen.arcTo(0, 0, size, 0, r);
      } else {
        pen.rect(0, 0, size, size);
      }
      pen.closePath();
      pen.fill();
      const chars = (textInput.value.trim() || 'M').slice(0, 2).toUpperCase();
      pen.fillStyle = fgInput.value;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.font = '700 ' + Math.round(size * (chars.length > 1 ? 0.44 : 0.6)) + 'px system-ui, sans-serif';
      pen.fillText(chars, size / 2, size / 2 + size * 0.03);
    }

    function ready() {
      return mode === 'badge' || Boolean(sourceImg);
    }

    function render() {
      const ok = ready();
      zipBtn.disabled = !ok;
      icoBtn.disabled = !ok;
      previewRow.hidden = !ok;
      if (ok) {
        for (const p of previews) drawIcon(p.canvas, p.size);
        ctx.setNotice('Ready to export multi-size favicon.ico and full PNG + webmanifest ZIP pack.');
      } else {
        ctx.setNotice('Upload an image or switch to Text / Initials badge mode.');
      }
    }

    function setMode(next) {
      mode = next;
      badgeControls.hidden = mode !== 'badge';
      imgWrap.hidden = mode !== 'image';
      badgeBtn.className = mode === 'badge' ? 'primary' : 'link';
      imgBtn.className = mode === 'image' ? 'primary' : 'link';
      badgeBtn.setAttribute('aria-pressed', String(mode === 'badge'));
      imgBtn.setAttribute('aria-pressed', String(mode === 'image'));
      render();
    }

    async function renderPngBytes(size) {
      const c = document.createElement('canvas');
      drawIcon(c, size);
      const blob = await new Promise(resolve => c.toBlob(resolve, 'image/png'));
      const buf = new Uint8Array(await blob.arrayBuffer());
      c.width = c.height = 0;
      return buf;
    }

    async function exportIcoOnly() {
      if (!ready()) return;
      const frames = [];
      for (const s of [16, 32, 48]) {
        frames.push({ width: s, height: s, pngBytes: await renderPngBytes(s) });
      }
      const ico = core.buildIco(frames);
      download(new Blob([ico], { type: 'image/x-icon' }), 'favicon.ico');
      ctx.setNotice('Downloaded favicon.ico with 16×16, 32×32 and 48×48 frames.');
    }

    async function exportPack() {
      if (!ready()) return;
      const sizes = [16, 32, 48, 180, 192, 512];
      const map = new Map();
      for (const s of sizes) map.set(s, await renderPngBytes(s));
      const ico = core.buildIco([16, 32, 48].map(s => ({ width: s, height: s, pngBytes: map.get(s) })));
      const zip = core.buildStoreZip([
        { name: 'favicon.ico', bytes: ico },
        { name: 'favicon-16x16.png', bytes: map.get(16) },
        { name: 'favicon-32x32.png', bytes: map.get(32) },
        { name: 'apple-touch-icon.png', bytes: map.get(180) },
        { name: 'android-chrome-192x192.png', bytes: map.get(192) },
        { name: 'android-chrome-512x512.png', bytes: map.get(512) },
        { name: 'site.webmanifest', bytes: core.buildWebManifest(nameInput.value, '#ffffff', bgInput.value) },
        { name: 'head-tags.html', bytes: core.buildHtmlSnippet() }
      ]);
      download(new Blob([zip], { type: 'application/zip' }), 'favicon-pack.zip');
      ctx.setNotice('Downloaded favicon-pack.zip (8 files, ready for your site root).');
    }

    function loadFile(file) {
      if (!file) return;
      if (file.size > 12000000 || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
        ctx.setNotice('Choose a JPEG, PNG or WebP image up to 12 MB.');
        return;
      }
      const nextUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        if (sourceUrl) URL.revokeObjectURL(sourceUrl);
        sourceUrl = nextUrl;
        sourceImg = img;
        setMode('image');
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

    fileInput.onchange = () => loadFile(fileInput.files?.[0]);
    textInput.oninput = render;
    shapeSelect.onchange = render;
    bgInput.oninput = render;
    fgInput.oninput = render;
    document.addEventListener('paste', onPaste);

    root.append(modeBar, badgeControls, imgWrap, previewRow, actions);
    setMode('badge');

    return () => {
      document.removeEventListener('paste', onPaste);
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceUrl = null;
      sourceImg = null;
      for (const p of previews) p.canvas.width = p.canvas.height = 0;
    };
  }

  (mmt.panels ??= {})['favicon-maker'] = { mount };
})();
