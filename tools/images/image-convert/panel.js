(function () {
  window.MMT = window.MMT || {};
  window.MMT.panels = window.MMT.panels || {};

  window.MMT.panels['image-convert'] = {
    template: 'image',
    mount(workspaceEl, ctx) {
      const core = ctx.core || (window.MMT.cores && window.MMT.cores['image-convert']);
      const lib = window.MMT.imageLib;
      const field = ctx.field || (id => workspaceEl.querySelector('#' + id));
      const setNotice = ctx.setNotice || (msg => { if (ctx.noticeEl) ctx.noticeEl.textContent = msg; });

      const file = field('file');
      const drop = workspaceEl.querySelector('.drop');
      const preview = field('preview');
      const stage = field('stage');
      const comparison = field('comparison');
      const after = field('after');
      const split = field('split');
      const area = workspaceEl.querySelector('.image-area');
      const format = field('format');
      const quality = field('quality');
      const process = field('process');
      const download = field('download');

      let source = null;
      let version = 0;

      // Keep PNG, JPEG, and WebP all enabled for format conversion; hide resize controls.
      field('resize').hidden = true;
      process.textContent = 'Convert image';

      function invalidate() {
        version++;
        setNotice('');
        comparison.hidden = true;
        after.removeAttribute('src');
        if (download.hasAttribute('href')) URL.revokeObjectURL(download.href);
        download.removeAttribute('href');
        download.hidden = true;
        process.disabled = false;
        process.hidden = false;
        field('quality-label').hidden = format.value === 'image/png';
        workspaceEl.querySelector('output').textContent = quality.value + '%';
      }

      function clear() {
        invalidate();
        if (source) URL.revokeObjectURL(source.url);
        source = null;
        file.value = '';
        preview.removeAttribute('src');
        stage.hidden = true;
        drop.hidden = false;
        field('image-options').hidden = true;
      }

      async function load(fileToRead) {
        if (!fileToRead) return;
        clear();
        const request = version;
        setNotice('Reading image…');
        try {
          core.validateInputSize(fileToRead.size);
          const next = await lib.readImage(fileToRead);
          if (request !== version) {
            URL.revokeObjectURL(next.url);
            return;
          }
          source = next;
          preview.src = source.url;
          stage.hidden = false;
          drop.hidden = true;
          const w = source.image.naturalWidth;
          const h = source.image.naturalHeight;
          field('original').textContent = w + ' × ' + h + ' px · ' + lib.fileSize(source.size) + ' · ' + source.type.split('/')[1].toUpperCase();
          field('image-options').hidden = false;
          format.value = core.defaultTargetFormat(source.type);
          invalidate();
        } catch (error) {
          if (request === version) setNotice(error.message);
        }
      }

      file.addEventListener('change', () => load(file.files[0]), { signal: ctx.signal });
      field('choose').addEventListener('click', () => file.click(), { signal: ctx.signal });
      split.addEventListener('input', () => {
        comparison.style.setProperty('--split', split.value + '%');
        split.setAttribute('aria-valuetext', split.value + '% original');
      }, { signal: ctx.signal });
      area.addEventListener('dragover', event => event.preventDefault(), { signal: ctx.signal });
      area.addEventListener('drop', event => {
        event.preventDefault();
        load(event.dataTransfer.files[0]);
      }, { signal: ctx.signal });
      field('remove').addEventListener('click', clear, { signal: ctx.signal });
      format.addEventListener('change', invalidate, { signal: ctx.signal });
      quality.addEventListener('input', invalidate, { signal: ctx.signal });

      process.addEventListener('click', async () => {
        if (!source) return;
        const request = version;
        const type = format.value;
        process.disabled = true;
        setNotice('Converting image…');
        try {
          const q = core.normalizeQuality(quality.value, type);
          const blob = await lib.exportImage(source.image, source.image.naturalWidth, source.image.naturalHeight, type, q);
          if (request !== version) return;
          download.href = URL.createObjectURL(blob);
          after.src = download.href;
          split.value = '50';
          comparison.style.setProperty('--split', '50%');
          split.setAttribute('aria-valuetext', '50% original');
          comparison.hidden = false;
          download.download = core.buildDownloadFilename(type);
          download.textContent = 'Download ' + lib.fileSize(blob.size);
          process.hidden = true;
          download.hidden = false;
          download.focus();
          setNotice(core.describeResult(source.type, type, source.size, blob.size));
        } catch (error) {
          if (request !== version) return;
          process.disabled = false;
          setNotice(error.message);
        }
      }, { signal: ctx.signal });

      return clear;
    }
  };
}());
