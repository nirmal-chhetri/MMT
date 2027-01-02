(() => {
  const mmt = window.MMT;
  const { element, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const MAX_BYTES = 12000000;
    let currentBytes = null;
    let currentInfo = null;
    let currentFile = null;

    const drop = element('label', '', 'pdf-drop');
    drop.style.display = 'grid';
    drop.style.gap = '4px';
    drop.style.padding = '16px';
    drop.style.border = '2px dashed var(--border, #94a3b8)';
    drop.style.borderRadius = '10px';
    drop.style.textAlign = 'center';
    drop.style.cursor = 'pointer';
    drop.append(element('strong', 'Choose a photo, drop it here, or press Ctrl+V'));
    drop.append(element('small', 'JPEG, PNG (lossless strip) or WebP · Up to 12 MB · Stays on device'));
    const fileInput = Object.assign(element('input'), {
      type: 'file',
      accept: 'image/jpeg,image/png,image/webp'
    });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);

    const report = element('dl', '', 'readings');
    report.hidden = true;
    const listWrap = element('div');
    listWrap.hidden = true;

    const actions = element('div', '', 'panel-actions');
    const stripBtn = button('Strip Metadata & Download', () => stripAndSave(), true);
    const clearBtn = button('Clear', () => reset(), false);
    actions.append(stripBtn, clearBtn);

    function reset() {
      currentBytes = null;
      currentInfo = null;
      currentFile = null;
      fileInput.value = '';
      report.hidden = true;
      listWrap.hidden = true;
      listWrap.replaceChildren();
      stripBtn.disabled = true;
      clearBtn.disabled = true;
      ctx.setNotice('Choose a photo to inspect hidden EXIF, GPS and comment metadata locally.');
    }

    function renderReport(info) {
      report.replaceChildren();
      const rows = [
        ['Format', info.format.toUpperCase()],
        ['Original size', (info.totalBytes / 1000).toFixed(1) + ' KB'],
        ['GPS location tags', info.hasGps ? 'Detected (risk)' : 'None detected'],
        ['Metadata segments found', String(info.items.length)],
        ['Removable metadata size', (info.metadataBytes / 1000).toFixed(1) + ' KB']
      ];
      for (const [k, v] of rows) {
        const g = element('div');
        g.append(element('dt', k), element('dd', v));
        report.append(g);
      }
      report.hidden = false;

      listWrap.replaceChildren();
      if (info.items.length) {
        const ul = element('ul');
        for (const item of info.items) {
          const li = element('li', item.name + (item.bytes ? ' (' + item.bytes + ' B)' : ''));
          ul.append(li);
        }
        listWrap.append(element('strong', 'Detected metadata blocks'), ul);
        listWrap.hidden = false;
      } else {
        listWrap.hidden = true;
      }
    }

    async function loadFile(file) {
      if (!file) return;
      if (file.size > MAX_BYTES) {
        ctx.setNotice('Choose an image up to 12 MB.');
        return;
      }
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const info = core.inspectMetadata(bytes);
        currentBytes = bytes;
        currentInfo = info;
        currentFile = file;
        renderReport(info);
        stripBtn.disabled = false;
        clearBtn.disabled = false;
        ctx.setNotice(info.items.length
          ? 'Found ' + info.items.length + ' metadata block(s). Download a clean copy below.'
          : 'No EXIF, GPS or comment blocks found. You can still download a clean copy.');
      } catch (err) {
        reset();
        ctx.setNotice(err.message);
      }
    }

    async function stripAndSave() {
      if (!currentBytes || !currentInfo) return;
      try {
        if (currentInfo.format === 'jpeg') {
          const clean = core.stripJpegMetadata(currentBytes);
          const check = core.inspectMetadata(clean);
          const removed = currentBytes.length - clean.length;
          download(new Blob([clean], { type: 'image/jpeg' }), 'clean-photo.jpg');
          ctx.setNotice('Lossless clean JPEG saved · Removed ' + removed + ' bytes · ' + check.items.length + ' metadata blocks left.');
        } else if (currentInfo.format === 'png') {
          const clean = core.stripPngMetadata(currentBytes);
          const check = core.inspectMetadata(clean);
          const removed = currentBytes.length - clean.length;
          download(new Blob([clean], { type: 'image/png' }), 'clean-photo.png');
          ctx.setNotice('Lossless clean PNG saved · Removed ' + removed + ' bytes · ' + check.items.length + ' metadata blocks left.');
        } else {
          // Re-encode WebP via Canvas to strip EXIF/XMP chunks cleanly
          const url = URL.createObjectURL(currentFile);
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth;
            c.height = img.naturalHeight;
            c.getContext('2d').drawImage(img, 0, 0);
            URL.revokeObjectURL(url);
            c.toBlob(blob => {
              download(blob, 'clean-photo.webp');
              ctx.setNotice('Clean WebP saved (re-encoded without EXIF/XMP metadata).');
              c.width = c.height = 0;
            }, 'image/webp', 0.92);
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            ctx.setNotice('Could not re-encode this WebP image.');
          };
          img.src = url;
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
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('drop', onDrop);

    root.append(drop, actions, report, listWrap);
    reset();

    return () => {
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('dragover', onDrag);
      document.removeEventListener('drop', onDrop);
      currentBytes = null;
      currentInfo = null;
      currentFile = null;
    };
  }

  (mmt.panels ??= {})['exif-strip'] = { mount };
})();
