(function () {
  'use strict';
  const mmt = window.MMT ||= {};
  mmt.panels ||= {};

  const fields = {
    turn: ['Rotation', ['0°','90°','180°','270°']],
    raster: ['Image format', ['SVG','TIFF']],
    header: ['Header', 'text'], footer: ['Footer', 'text'],
    view: ['Page layout', ['SinglePage', 'OneColumn', 'TwoColumnLeft', 'TwoColumnRight']],
    nav: ['Opening panel', ['UseNone', 'UseOutlines', 'UseThumbs']],
    bookmarks: ['Bookmarks · page followed by title', 'textarea', '1 Introduction\n2 Methods', true],
    across: ['Sheets across', 2, 1, 10], down: ['Sheets down', 2, 1, 10],
    signer: ['Name', 'text', 'Alex', true],
    labels: ['Field labels', 'textarea', 'Full name\n[] I agree', true],
    seller: ['From', 'text', 'Business name', true], buyer: ['Bill to', 'text', 'Customer name', true],
    currency: ['Currency', ['USD','EUR','GBP','INR','NPR','CAD','AUD']],
    items: ['Items · description, quantity, price', 'textarea', 'Notebook, 2, 12.50', true],
    message: ['Message', 'text', 'Happy birthday!', true],
    brightness: ['Brightness (%)', 100, 0, 200], contrast: ['Contrast (%)', 100, 0, 200],
    saturation: ['Saturation (%)', 100, 0, 200],
    pages: ['Pages', 'text', 'All pages'],
    required: ['Page sequence', 'text', 'Example: 3, 1-2, 5', true],
    page: ['Page', 1, 1, 250],
    every: ['Pages per file', 1, 1, 250],
    copies: ['Extra pages', 1, 1, 50],
    angle: ['Rotation', ['90° clockwise', '180°', '-90° counterclockwise']],
    side: ['Keep', ['Odd', 'Even']],
    position: ['Insert', ['After', 'Before']],
    backs: ['Second file order', ['As saved', 'Reverse']],
    direction: ['Reading order', ['Left first', 'Right first']],
    paper: ['Paper size', ['A4','Letter','Legal','A5']],
    orientation: ['Orientation', ['Portrait','Landscape']],
    pattern: ['Pattern', ['Blank','Ruled','Graph','Dotted']],
    count: ['Page count', 1, 1, 25],
    place: ['Placement', ['Bottom','Top','Center']],
    start: ['First number', 1, 0, 9999999],
    digits: ['Minimum digits', 6, 1, 12],
    prefix: ['Prefix', 'text', 'DOC-'],
    label: ['Text', 'text', 'Example: Draft', true],
    opacity: ['Opacity (%)', 30, 1, 100],
    size: ['Text size (pt)', 12, 6, 72],
    title: ['Title', 'text'], author: ['Author', 'text'],
    keywords: ['Keywords', 'text'], subject: ['Subject', 'text'],
    body: ['Text', 'textarea', 'Type or paste text in a Western European language', true],
    query: ['Find', 'text', 'Word or phrase', true],
    format: ['Format', ['PNG','JPEG','WebP']],
    quality: ['JPEG quality (%)', 70, 10, 100],
    color: ['Color', ['Original','Grayscale']],
    dpi: ['Resolution (dpi)', ['120','72','96','150','200','300']]
  };
  for (const side of ['Top','Right','Bottom','Left']) fields[side.toLowerCase()] = [side + ' (pt)', 18, 0, 5000];

  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function button(text, fn, cls = 'link') {
    const el = node('button', text, cls);
    el.type = 'button';
    el.onclick = fn;
    return el;
  }
  function field(key) {
    const [title, type, value, extra] = fields[key];
    const label = node('label', title);
    const el = node(Array.isArray(type) ? 'select' : type === 'textarea' ? type : 'input');
    el.name = key === 'required' ? 'pages' : key;
    if (Array.isArray(type)) {
      for (const option of type) el.add(new Option(option, option));
    } else if (typeof type === 'number') {
      Object.assign(el, { type: 'number', defaultValue: type, min: value, max: extra, required: true });
    } else {
      el.required = Boolean(extra);
      el.maxLength = type === 'textarea' ? 100000 : 500;
      el.placeholder = value || '';
    }
    label.append(el);
    if (key === 'required' || key === 'pages') label.append(node('small', 'Use commas and ranges, e.g. 1, 3-5 or 6-2.'));
    if (type === 'textarea' || el.name === 'pages') label.className = 'pdf-wide';
    return label;
  }
  const size = bytes => bytes < 1024 ? bytes + ' B' : bytes < 1048576
    ? Math.ceil(bytes / 1024) + ' KB' : (bytes / 1048576).toFixed(2) + ' MB';

  function mount(root, ctx, action, mode, keys) {
    const id = ctx.id.slice(4);
    const pair = mode === 'pair' || mode === 'renderPair';
    const many = pair || mode === 'multi' || mode === 'images' || mode === 'documents';
    const engine = mode.startsWith('render') ? 'render' : 'edit';
    const form = node('form', '', 'pdf-tool');
    form.autocomplete = 'off';
    const inputs = node('fieldset'), list = node('ol'), settings = node('div', '', 'pdf-options');
    const status = node('p', '', 'pdf-status');
    status.setAttribute('role', 'status');
    const output = node('div', '', 'pdf-output');
    const submit = node('button', action, 'primary');
    const clear = button('Clear', reset);
    const cancel = button('Cancel', () => {
      canceled = true;
      cancel.hidden = true;
      status.textContent = 'Canceling…';
      worker.postMessage({id:'cancel'});
    });
    cancel.hidden = true;
    const actions = node('div', '', 'pdf-actions');
    actions.append(submit, clear, cancel);
    const picker = node('input');
    const files = [];
    let url, worker, timer, canceled, busy = false, passResolve = null;

    function discard() {
      if (url) URL.revokeObjectURL(url);
      url = null;
      output.replaceChildren();
    }
    function invalidate() {
      discard();
      status.textContent = '';
    }
    function reset() {
      form.reset();
      files.length = 0;
      refresh();
    }
    function refresh() {
      invalidate();
      list.replaceChildren();
      files.forEach((file, index) => {
        const row = node('li');
        row.append(node('span', file.name), node('small', size(file.size)));
        function control(text, title, delta) {
          const btn = button(text, () => {
            const [entry] = files.splice(index, 1);
            if (delta) files.splice(index + delta, 0, entry);
            refresh();
          });
          btn.setAttribute('aria-label', title + ' ' + file.name);
          btn.disabled = index + delta < 0 || index + delta >= files.length;
          row.append(btn);
        }
        if (many) {
          control('↑', 'Move up', -1);
          control('↓', 'Move down', 1);
        }
        control('×', 'Remove', 0);
        list.append(row);
      });
    }
    function add(incoming) {
      if (inputs.disabled || !incoming.length) return;
      const next = many ? [...files, ...incoming] : [...incoming];
      if (next.length > (pair ? 2 : many ? 50 : 1) || next.reduce((n, f) => n + f.size, 0) > 26214400) {
        status.textContent = 'Check the file count and 25 MB total limit.';
        return;
      }
      files.splice(0, files.length, ...next);
      refresh();
    }

    if (mode !== 'none') {
      const label = node('label', '', 'pdf-drop');
      const kind = mode === 'document' ? 'a document' : mode === 'images' ? 'images' : many ? 'PDFs' : 'a PDF';
      label.append(node('strong', 'Choose ' + kind + ' or drop here'));
      const docs = id === 'from-rtf' ? '.rtf' : id === 'from-eml' ? '.eml' : id === 'office' ? '.docx,.xlsx,.pptx,.odt,.ods,.odp,.odg' : '.htm,.html,.epub,.md';
      const limit = mode === 'document' ? docs : mode === 'documents' ? '1–50 PDFs' : pair ? '2 PDFs' : mode === 'images' ? 'Up to 50 JPEG, WebP or PNG files' : many ? '2–50 PDFs' : '1 PDF';
      label.append(node('small', limit + '  ·  25 MB total  ·  Stays on this device'));
      Object.assign(picker, { type: 'file', multiple: many, accept: mode === 'document' ? docs : mode === 'images' ? '.jpg,.jpeg,.png,.webp' : '.pdf' });
      picker.onchange = () => { add(picker.files); picker.value = ''; };
      label.ondragover = event => { event.preventDefault(); label.classList.add('over'); };
      label.ondragleave = () => label.classList.remove('over');
      label.ondrop = event => {
        event.preventDefault(); label.classList.remove('over');
        add(event.dataTransfer.files);
      };
      label.append(picker);
      inputs.append(label, list);
    }
    if (keys) {
      for (const key of keys.split(' ')) settings.append(field(key));
      inputs.append(settings);
    }
    let targetInput = null;
    if (id === 'compress' && mmt.cores?.['pdf-compress']) {
      const wrap = node('label', 'Target max size (KB, optional)');
      targetInput = node('input');
      Object.assign(targetInput, {
        type: 'number',
        name: 'targetKb',
        min: 10,
        max: 25000,
        step: 1,
        inputMode: 'numeric',
        placeholder: 'Optional, e.g. 200'
      });
      wrap.append(targetInput);
      const presetRow = node('div', '', 'pdf-actions');
      for (const kb of mmt.cores['pdf-compress'].COMPRESS_PRESETS) {
        const label = kb >= 1000 ? (kb / 1000) + ' MB' : kb + ' KB';
        presetRow.append(button(label, () => {
          targetInput.value = String(kb);
          invalidate();
        }));
      }
      wrap.append(presetRow);
      wrap.className = 'pdf-wide';
      settings.append(wrap);
    }
    const hint = {
      'from-rtf': '4 MB maximum. Western European text only. Formatting and objects are omitted.',
      'from-eml': '4 MB maximum. Exports the first readable message body and selected headers. Check the result before sharing.',
      summary: 'Ranks sentences by recurring words and quotes up to eight in page order. Check the full source for context.',
      office: 'Text only. Uses Western European fonts. Sheets use cached values. Formatting, graphics and formulas are omitted.',
      markup: 'Text only. Basic markup is stripped. EPUB sections follow filename order.',
      workflow: 'Text is placed on the original page before rotation. Omit it to only reorder and rotate.',
      form: 'Use up to 20 distinct short labels in Western European text.',
      invoice: 'Enter up to 20 lines, one item per line. Use a decimal point and up to two decimal places. Prices include any tax.',
      repair: 'Keep your original. Check every page after recovery.',
      organize: 'Enter the full sequence. Repeat numbers for copies and omit pages you don’t want.',
      write: 'The built-in font supports Western European text.',
      rotate: 'Turns each selected page relative to its current rotation.',
      compress: 'Creates image-only pages. Text and links become pixels. Small files can grow.',
      grayscale: 'Creates image-only pages. Text and links become pixels.',
      overlay: 'Base document first, then a single-page overlay.',
      alternate: 'Place the fronts first and the backs second.',
      metadata: 'Blank fields clear the corresponding document properties. Other metadata may remain.',
      spread: 'Each half retains the hidden content of the other half.',
      booklet: 'Print landscape, double sided, flipping on the short edge.',
      split: 'Downloads a ZIP with one PDF per group.',
      text: 'For selectable text. Scanned pages need OCR.',
      compare: 'Checks selectable text by page. Images and layout are ignored.',
      contact: 'Choose up to 36 pages.',
      flatten: 'Makes standard form fields permanent in the downloaded copy.'
    }[id];
    if (hint) inputs.append(node('p', hint, 'pdf-hint'));
    if (engine === 'edit' && !['info','fields','images','create','write'].includes(id)) {
      inputs.append(node('small', 'Keep the original. Edits can invalidate signatures or discard interactive features.'));
    }
    form.append(inputs, actions, status, output);
    root.replaceChildren(form);
    form.addEventListener('change', event => {
      if (event.target.matches('select')) invalidate();
    });
    inputs.oninput = event => { if (event.target !== picker) invalidate(); };
    function lock(value) {
      inputs.disabled = submit.disabled = clear.disabled = value;
      cancel.hidden = !busy;
    }
    function stop(message) {
      clearTimeout(timer);
      if (passResolve) {
        const done = passResolve;
        passResolve = null;
        done(null);
      }
      worker?.terminate();
      busy = canceled = false;
      lock(true);
      clear.disabled = false;
      status.textContent = message;
      const restart = button('Restart', start);
      actions.append(restart);
      restart.addEventListener('click', () => restart.remove(), { once: true });
    }
    function renderResult(data, noteSuffix = '', extraNote = '') {
      const { name, blob, text } = data;
      url = URL.createObjectURL(blob);
      const link = node('a', 'Download ' + name, 'primary');
      link.href = url;
      link.download = name;
      output.append(link);
      const change = id === 'compress' ? ' · ' + size(files[0].size) + ' original' : '';
      status.textContent = 'Ready · ' + size(blob.size) + noteSuffix + change + extraNote;
      if (text !== undefined) {
        const preview = node('textarea');
        preview.setAttribute('aria-label', 'Result preview');
        preview.readOnly = true;
        preview.value = text;
        output.append(preview);
        if (text.length === 50000) output.append(node('small', 'Download for the full result.'));
      } else if (blob.type.startsWith('image/') && blob.type !== 'image/tiff') {
        const preview = node('img');
        preview.alt = 'Export preview';
        preview.src = url;
        output.append(preview);
      }
    }
    function receive({ data }) {
      if (data.progress) {
        if (!canceled) mmt.pdfProgress(status,data);
        return;
      }
      clearTimeout(timer);
      if (passResolve) {
        const done = passResolve;
        passResolve = null;
        if (canceled || data.error) done(data.error ? { error: data.error } : null);
        else done(data);
        return;
      }
      busy = false;
      lock(false);
      if (canceled) {
        status.textContent = 'Canceled.';
        canceled = false;
        return;
      }
      if (data.ready) {
        status.textContent = 'Ready offline';
        return;
      }
      if (data.error) {
        status.textContent = data.error;
        return;
      }
      renderResult(data);
    }
    async function start() {
      lock(true);
      status.textContent = 'Preparing local PDF tools…';
      try {
        worker = await mmt.startPdfWorker(engine, ctx);
        if (!worker) return;
        worker.onmessage = receive;
        worker.onerror = () => stop('PDF worker unavailable. Try a current desktop browser.');
        timer = setTimeout(() => stop('Could not start the PDF worker.'), 20000);
      } catch { if (!ctx.signal.aborted) stop('Unable to start the local PDF tools.'); }
    }
    async function runTargetCompress(options, targetBytes) {
      const helper = mmt.cores['pdf-compress'];
      let passError = null;
      const runPass = (step) => new Promise(resolve => {
        if (canceled) { resolve(null); return; }
        passResolve = res => {
          if (res?.error) { passError = res.error; resolve(null); }
          else resolve(res);
        };
        timer = setTimeout(() => stop('Time limit reached. Try fewer or smaller pages.'), 60000);
        worker.postMessage({
          id,
          files,
          options: { ...options, dpi: step.dpi, quality: String(step.quality) },
          track: true
        });
      });
      const fitted = await helper.solveTargetPdf(runPass, targetBytes, (step, n) => {
        status.textContent = 'Pass ' + n + ': testing ' + step.dpi + ' dpi, quality ' + step.quality + '%…';
      });
      clearTimeout(timer);
      busy = false;
      lock(false);
      if (canceled) {
        status.textContent = 'Canceled.';
        canceled = false;
        return;
      }
      if (passError) {
        status.textContent = passError;
        return;
      }
      if (!fitted) return;
      const warn = fitted.met ? '' : ' · Smallest copy is ' + size(fitted.blob.size) + '. Try Grayscale or a larger target.';
      renderResult(fitted, ' (' + fitted.dpi + ' dpi, Q' + fitted.quality + ')', warn);
    }
    form.onsubmit = event => {
      event.preventDefault();
      if (submit.disabled) return;
      invalidate();
      if ((pair || mode === 'multi') && files.length < 2) status.textContent = 'Choose at least two PDFs.';
      else if (!files.length && mode !== 'none') status.textContent = 'Choose a file first.';
      else {
        const options = Object.fromEntries(new FormData(form));
        for (const input of settings.querySelectorAll('[required]')) {
          if (!input.value.trim()) { status.textContent = 'Complete the required fields.'; input.focus(); return; }
        }
        let targetBytes = 0;
        if (targetInput && targetInput.value.trim()) {
          try {
            targetBytes = mmt.cores['pdf-compress'].parseTargetBytes(targetInput.value);
          } catch (err) {
            status.textContent = err.message;
            targetInput.focus();
            return;
          }
        }
        busy = true;
        lock(true);
        if (targetBytes > 0) {
          runTargetCompress(options, targetBytes);
        } else {
          status.textContent = 'Processing on this device…';
          timer = setTimeout(() => stop('Time limit reached. Try fewer or smaller pages.'), 60000);
          worker.postMessage({ id, files, options, track: true });
        }
      }
    };
    start();
    return () => { clearTimeout(timer); worker?.terminate(); discard(); files.length = 0; };
  }

  mmt.pdfPanel = (id, ...args) => {
    mmt.panels[id] = { mount: (root, ctx) => mount(root, ctx, ...args) };
  };
})();
