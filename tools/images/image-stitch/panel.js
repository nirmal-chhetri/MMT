(() => {
  const mmt = window.MMT;
  const { element, field, button, download } = mmt.utilities;

  function mount(root, ctx) {
    root.classList.add('utility');
    const core = ctx.core;
    const MAX_ITEMS = 12;
    const MAX_TOTAL_BYTES = 24000000;
    let items = []; // { id, name, img, url, size }
    let nextId = 1;

    const drop = element('label', '', 'pdf-drop');
    drop.style.display = 'grid';
    drop.style.gap = '4px';
    drop.style.padding = '16px';
    drop.style.border = '2px dashed var(--border, #94a3b8)';
    drop.style.borderRadius = '10px';
    drop.style.textAlign = 'center';
    drop.style.cursor = 'pointer';
    drop.append(element('strong', 'Add 2–12 images, drop them here, or press Ctrl+V'));
    drop.append(element('small', 'JPEG, PNG or WebP · Combined limit 24 MB · Processed locally'));
    const fileInput = Object.assign(element('input'), {
      type: 'file', accept: 'image/png,image/jpeg,image/webp', multiple: true
    });
    fileInput.style.maxWidth = '100%';
    drop.append(fileInput);

    const fields = element('div', '', 'fields');
    const dirSel = field(fields, 'Direction', {}, 'select');
    dirSel.add(new Option('Side by side (horizontal)', 'horizontal'));
    dirSel.add(new Option('Stacked (vertical)', 'vertical'));
    const alignSel = field(fields, 'Alignment', {}, 'select');
    alignSel.add(new Option('Match size (proportional)', 'match'));
    alignSel.add(new Option('Center', 'center'));
    alignSel.add(new Option('Start (top/left)', 'start'));
    const gapIn = field(fields, 'Gap (0–200 px)', { type: 'number', min: '0', max: '200', step: '2', value: '8' });
    const bgIn = field(fields, 'Background color', { type: 'color', value: '#ffffff' });

    const listEl = element('ol');
    listEl.style.margin = '0';

    const canvas = element('canvas');
    canvas.setAttribute('aria-label', 'Stitched image preview');
    canvas.setAttribute('role', 'img');
    canvas.style.maxWidth = '100%';
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    canvas.style.borderRadius = '8px';
    canvas.style.border = '1px solid var(--line)';
    canvas.style.display = 'block';
    canvas.hidden = true;

    const actions = element('div', '', 'panel-actions');
    const pngBtn = button('Download PNG', () => exportImage('image/png', 'stitched-image.png'), true);
    const jpgBtn = button('Download JPG', () => exportImage('image/jpeg', 'stitched-image.jpg'));
    const clearBtn = button('Clear all', () => resetAll());
    actions.append(pngBtn, jpgBtn, clearBtn);

    function renderList() {
      listEl.replaceChildren();
      items.forEach((it, idx) => {
        const li = element('li');
        li.style.display = 'flex';
        li.style.flexWrap = 'wrap';
        li.style.alignItems = 'center';
        li.style.justifyContent = 'space-between';
        li.style.gap = '8px';
        const info = element('span', it.name + ' (' + it.img.naturalWidth + '×' + it.img.naturalHeight + ')');
        const controls = element('div');
        controls.style.display = 'flex';
        controls.style.gap = '6px';
        const up = button('↑', () => moveItem(idx, -1));
        up.disabled = idx === 0;
        const down = button('↓', () => moveItem(idx, 1));
        down.disabled = idx === items.length - 1;
        const rem = button('Remove', () => removeItem(idx));
        controls.append(up, down, rem);
        li.append(info, controls);
        listEl.append(li);
      });
    }

    function moveItem(idx, delta) {
      const target = idx + delta;
      if (target < 0 || target >= items.length) return;
      const tmp = items[idx];
      items[idx] = items[target];
      items[target] = tmp;
      render();
    }

    function removeItem(idx) {
      const [removed] = items.splice(idx, 1);
      if (removed) URL.revokeObjectURL(removed.url);
      render();
    }

    function drawStitched(target) {
      const layout = core.computeStitchLayout(
        items.map(it => ({ w: it.img.naturalWidth, h: it.img.naturalHeight })),
        dirSel.value,
        alignSel.value,
        gapIn.valueAsNumber
      );
      target.width = layout.width;
      target.height = layout.height;
      const pen = target.getContext('2d');
      pen.fillStyle = bgIn.value;
      pen.fillRect(0, 0, layout.width, layout.height);
      pen.imageSmoothingQuality = 'high';
      layout.placements.forEach((p, i) => {
        pen.drawImage(items[i].img, p.x, p.y, p.w, p.h);
      });
      return layout;
    }

    function render() {
      renderList();
      const ok = items.length >= 2;
      pngBtn.disabled = !items.length;
      jpgBtn.disabled = !items.length;
      clearBtn.disabled = !items.length;
      if (!items.length) {
        canvas.hidden = true;
        canvas.width = canvas.height = 0;
        ctx.setNotice('Add 2 to 12 images to stitch them together locally.');
        return;
      }
      try {
        const layout = drawStitched(canvas);
        canvas.hidden = false;
        ctx.setNotice(
          items.length + (items.length === 1 ? ' image' : ' images') +
          ' → ' + layout.width + '×' + layout.height + ' px.' +
          (ok ? ' Ready to download.' : ' Add another image to stitch side by side.')
        );
      } catch (err) {
        ctx.setNotice(err.message);
      }
    }

    function resetAll() {
      for (const it of items) URL.revokeObjectURL(it.url);
      items = [];
      fileInput.value = '';
      render();
    }

    function addFiles(fileList) {
      const incoming = [...(fileList || [])];
      if (!incoming.length) return;
      let totalBytes = items.reduce((s, it) => s + it.size, 0);
      for (const f of incoming) {
        if (items.length >= MAX_ITEMS) {
          ctx.setNotice('Limit reached: up to 12 images.');
          break;
        }
        if (!/^image\/(jpeg|png|webp)$/.test(f.type)) {
          ctx.setNotice('Skipped unsupported file (use JPEG, PNG or WebP).');
          continue;
        }
        if (totalBytes + f.size > MAX_TOTAL_BYTES) {
          ctx.setNotice('Combined image limit is 24 MB.');
          break;
        }
        totalBytes += f.size;
        const url = URL.createObjectURL(f);
        const img = new Image();
        img.onload = () => {
          if (items.length >= MAX_ITEMS) {
            URL.revokeObjectURL(url);
            return;
          }
          items.push({ id: nextId++, name: f.name || ('Image ' + nextId), img, url, size: f.size });
          render();
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          ctx.setNotice('Could not decode one of the selected images.');
        };
        img.src = url;
      }
      fileInput.value = '';
    }

    function exportImage(mime, filename) {
      if (!items.length) return;
      const out = document.createElement('canvas');
      drawStitched(out);
      out.toBlob(blob => {
        download(blob, filename);
        out.width = out.height = 0;
      }, mime, mime === 'image/jpeg' ? 0.92 : undefined);
    }

    function onPaste(e) {
      const el = e.target;
      if (el && /INPUT|TEXTAREA/.test(el.tagName) && el.type !== 'file') return;
      const imgs = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
      if (imgs.length) {
        e.preventDefault();
        addFiles(imgs);
      }
    }
    function onDrag(e) {
      if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
    }
    function onDrop(e) {
      const files = e.dataTransfer?.files;
      if (files?.length) {
        e.preventDefault();
        addFiles(files);
      }
    }

    fileInput.onchange = () => addFiles(fileInput.files);
    dirSel.onchange = render;
    alignSel.onchange = render;
    gapIn.oninput = render;
    bgIn.oninput = render;
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('drop', onDrop);

    root.append(drop, fields, listEl, actions, canvas);
    render();

    return () => {
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('dragover', onDrag);
      document.removeEventListener('drop', onDrop);
      for (const it of items) URL.revokeObjectURL(it.url);
      items = [];
      canvas.width = canvas.height = 0;
    };
  }

  (mmt.panels ??= {})['image-stitch'] = { mount };
})();
