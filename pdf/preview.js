(() => {
  'use strict';
  const mmt = window.MMT ||= {};
  mmt.panels ||= {};

  function add(parent, tag, text = '', cls = '') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    parent.append(el);
    return el;
  }
  const group = (parent, cls) => add(parent, 'div', '', cls);
  function button(parent, text, action, label) {
    const el = add(parent, 'button', text);
    if (label) el.setAttribute('aria-label', label);
    el.onclick = action;
    return el;
  }
  function input(parent, label, props) {
    const el = Object.assign(add(parent, 'input'), props);
    el.setAttribute('aria-label', label);
    return el;
  }

  function mount(root, ctx) {
    const scan = ctx.id === 'pdf-straighten';
    const tool = group(root, 'pdf-tool pdf-live');
    const drop = add(tool, 'label', '', 'drop');
    drop.append(ctx.icon('image'));
    const title = add(drop, 'strong', 'Choose a PDF or drop it here');
    add(drop, 'small', 'Up to 25 MiB · 250 pages · Stays on this device');
    const picker = input(drop, 'Choose PDF', {type:'file', accept:'.pdf', disabled:true});
    const editor = group(tool, 'scan-editor');
    const main = group(editor, 'scan-main');
    const bar = group(main, 'scan-bar');
    const prev = button(bar, '‹', () => navigate(page-1), 'Previous page');
    const number = input(bar, 'Page', {name:'page', type:'number', min:1, max:250, required:true});
    const total = add(bar, 'span');
    const next = button(bar, '›', () => navigate(page+1), 'Next page');
    const minus = button(bar, '−', () => zoomTo(zoom/2), 'Zoom out');
    const fit = button(bar, 'Fit', () => zoomTo(1));
    const plus = button(bar, '+', () => zoomTo(zoom*2), 'Zoom in');
    const stage = group(main, 'scan-stage');
    const paper = group(stage, 'scan-paper');
    const photo = add(paper, 'img');
    photo.draggable = false;
    const line = group(paper, 'scan-line');
    const hint = add(main, 'p', '', 'scan-hint');
    hint.setAttribute('role', 'status');
    const side = group(editor, 'scan-side');
    const adjust = group(side, 'scan-settings');
    const actions = group(side, 'pdf-actions');
    const output = group(side, 'pdf-output');
    const status = add(tool, 'p', '', 'pdf-status');
    status.setAttribute('role', 'status');
    const clear = button(actions, 'Clear', reset);
    clear.className = 'link';
    const cancel = button(tool, 'Cancel', () => stop('Canceled. Restart to try again.'));
    const restart = button(tool, 'Restart', start);

    let worker, timer, file, active, pending, imageUrl, resultUrl;
    let page = 1, count = 0, zoom = 1, revision = 0, loaded = false;
    let tilt = 0, angles = [], tracing = false, origin, grab;
    const selected = () => separate.checked ? angles[page-1] ?? 0 : tilt;
    const pressed = (el, value) => el.setAttribute('aria-pressed', value);
    const grid = button(adjust, 'Grid', () => pressed(grid, paper.classList.toggle('grid')));
    const original = button(adjust, 'Original', () => {
      if (tracing) trace(false);
      pressed(original, paper.classList.toggle('original'));
      grid.disabled = paper.classList.contains('original');
      hint.textContent = grid.disabled ? 'Original page. Select Original again to see the correction.' : scanHint;
    });
    const traceBtn = button(adjust, 'Draw a line', () => trace(!tracing));
    const angleLabel = add(adjust, 'div', 'Clockwise angle (°)', 'angle-label');
    const row = group(angleLabel, 'angle-row');
    const down = button(row, '−', () => setTilt(selected()-1), 'Decrease angle');
    const angle = input(row, 'Clockwise angle in degrees', {type:'number', min:-15, max:15, step:0.1, required:true});
    const up = button(row, '+', () => setTilt(selected()+1), 'Increase angle');
    const slider = input(adjust, 'Adjust angle', {type:'range', name:'tilt', min:-150, max:150});
    const zero = button(adjust, 'Reset angle', () => setTilt(0));
    const scope = add(adjust, 'label', '', 'check-row');
    const separate = input(scope, 'Adjust pages separately', {type:'checkbox'});
    scope.append('Adjust pages separately');
    const scopeHint = add(adjust, 'small');
    const rangeLabel = add(adjust, 'label', 'Pages to export');
    const range = input(rangeLabel, 'Pages to export', {name:'pages', placeholder:'All pages', maxLength:500});
    add(rangeLabel, 'small', 'For example, 1, 3–5. Only listed pages are saved.');
    const options = group(side, 'scan-export');
    const dpi = add(add(options, 'label', 'Resolution (dpi)'), 'select');
    dpi.name = 'dpi';
    for (const v of [120,72,96,150,200,300]) dpi.add(new Option(v,v));
    const qualityLabel = add(options, 'label', 'JPEG quality (%)');
    const quality = input(qualityLabel, 'JPEG quality (%)', {type:'number', name:'quality', min:10, max:100, required:true});
    const warning = add(side, 'small', 'Image-only PDF. Text and links become pixels. Check corners for clipping.');
    const save = button(actions, 'Straighten scans', exportPdf);
    save.className = 'primary';
    side.append(actions, output);
    const scanHint = 'Align a row of text with the grid. Zoom in for detail.';
    adjust.hidden = warning.hidden = qualityLabel.hidden = save.hidden = !scan;

    function discard() {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      resultUrl = null;
      output.replaceChildren();
      status.textContent = '';
    }
    function release() {
      loaded = false;
      paper.hidden = true;
      photo.removeAttribute('src');
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      imageUrl = null;
      discard();
    }
    function reset() {
      revision++;
      pending = file = grab = null;
      release();
      page = zoom = 1;
      count = tilt = 0;
      angles = [];
      separate.checked = false;
      range.value = picker.value = '';
      quality.value = '70';
      dpi.value = '120';
      trace(false);
      paper.classList.toggle('grid', scan);
      pressed(grid, scan);
      editor.hidden = true;
      title.textContent = 'Choose a PDF or drop it here';
      tool.classList.remove('has-file');
      picker.disabled = !worker;
      cancel.hidden = true;
    }

    function layout() {
      if (!loaded) return;
      const w = photo.naturalWidth, h = photo.naturalHeight;
      const scale = zoom*Math.min((stage.clientWidth-28)/w, (stage.clientHeight-28)/h);
      paper.style.width = w*scale+'px';
      paper.style.height = h*scale+'px';
      minus.disabled = zoom === 1;
      plus.disabled = zoom === 8;
      stage.classList.toggle('zoomed', zoom>1);
    }
    function zoomTo(value) {
      zoom = value;
      if (tracing) trace(false);
      layout();
      stage.scrollLeft = (stage.scrollWidth-stage.clientWidth)/2;
      stage.scrollTop = (stage.scrollHeight-stage.clientHeight)/2;
    }
    function trace(on) {
      tracing = on;
      origin = null;
      line.hidden = true;
      paper.classList.toggle('tracing', on);
      paper.classList.remove('original');
      pressed(original, false);
      grid.disabled = false;
      pressed(traceBtn, on);
      traceBtn.textContent = on ? 'Cancel line' : 'Draw a line';
      hint.textContent = on ? 'Drag along a tilted line of text, or tap its two ends.' :
        scan ? scanHint : 'Zoom to inspect the page, then drag to pan.';
    }
    function showTilt(value) {
      trace(false);
      photo.style.transform = 'rotate('+value/10+'deg)';
      slider.value = value;
      slider.setAttribute('aria-valuetext', value/10+' degrees');
      down.disabled = value <= -150;
      up.disabled = value >= 150;
      zero.disabled = !value;
      scopeHint.textContent = separate.checked ? 'Editing page '+page+'. Other pages keep their angles.' : 'One angle applies to all exported pages.';
    }
    function setTilt(value, typing = false) {
      discard();
      value = Math.min(150, Math.max(-150, value));
      if (separate.checked) angles[page-1] = value;
      else tilt = value;
      if (!typing) angle.value = (value/10).toFixed(1);
      showTilt(value);
    }
    slider.oninput = () => setTilt(+slider.value);
    angle.oninput = () => {
      discard();
      if (angle.validity.valid) setTilt(Math.round(+angle.value*10), true);
    };
    angle.onchange = () => { if (angle.validity.valid) angle.value = (selected()/10).toFixed(1); };
    separate.onchange = () => {
      if (separate.checked && !angles.length) angles = Array(count).fill(tilt);
      setTilt(selected());
    };
    range.oninput = quality.oninput = discard;
    dpi.onchange = () => scan ? discard() : navigate(page);

    function point(e) {
      const b = paper.getBoundingClientRect();
      return {x:e.clientX-b.left, y:e.clientY-b.top};
    }
    function mark(e) {
      const p = point(e), dx = p.x-origin.x, dy = p.y-origin.y;
      Object.assign(line.style, {left:origin.x+'px', top:origin.y+'px',
        width:Math.hypot(dx,dy)+'px', transform:'rotate('+Math.atan2(dy,dx)+'rad)'});
      line.hidden = false;
      return {dx,dy};
    }
    paper.onpointerdown = e => {
      if (!loaded || !e.isPrimary || e.button) return;
      if (tracing) {
        paper.setPointerCapture(e.pointerId);
        if (!origin) origin = point(e);
        mark(e);
      } else if (zoom>1 && e.pointerType==='mouse') {
        paper.setPointerCapture(e.pointerId);
        grab = {x:e.clientX+stage.scrollLeft, y:e.clientY+stage.scrollTop};
      }
    };
    paper.onpointermove = e => {
      if (!paper.hasPointerCapture(e.pointerId)) return;
      if (grab) stage.scrollTo(grab.x-e.clientX,grab.y-e.clientY);
      else if (origin) mark(e);
    };
    paper.onpointerup = e => {
      grab = null;
      if (!origin || !e.isPrimary) return;
      const {dx,dy} = mark(e);
      if (Math.hypot(dx,dy)<6) {
        hint.textContent = 'Tap the other end of the same row.';
        return;
      }
      try { setTilt(ctx.core.correction(selected(),dx,dy)); }
      catch (err) { trace(false); hint.textContent = err.message; }
    };
    paper.onpointercancel = () => { grab = null; trace(false); };
    tool.onkeydown = e => { if (e.key === 'Escape') trace(false); };

    function choose(f) {
      if (!f || picker.disabled) return;
      reset();
      if (f.size>26214400) {
        status.textContent = 'Choose a PDF up to 25 MiB.';
        return;
      }
      file = f;
      title.textContent = 'Replace PDF';
      tool.classList.add('has-file');
      editor.hidden = false;
      navigate(1);
    }
    picker.onchange = () => choose(picker.files[0]);
    drop.ondragover = e => e.preventDefault();
    drop.ondrop = e => { e.preventDefault(); choose(e.dataTransfer.files[0]); };
    number.onchange = () => {
      if (number.reportValidity()) navigate(+number.value);
      else number.value = page;
    };
    number.onkeydown = e => { if (e.key === 'Enter') number.blur(); };

    function navigate(n) {
      if (!file || n<1 || n>(count||1)) return;
      release();
      page = n;
      number.value = n;
      trace(false);
      hint.textContent = 'Rendering page '+n+'…';
      pending = {id:scan?'preview':'view', revision:++revision, options:{page:String(page),dpi:dpi.value}};
      pump();
    }
    function exportPdf() {
      if (!loaded || !angle.reportValidity() || !quality.reportValidity()) return;
      discard();
      status.textContent = 'Processing on this device…';
      pending = {id:'straighten', revision:++revision, options:{
        pages:range.value.replaceAll('–','-'), dpi:dpi.value, quality:quality.value, tilt,
        angles:separate.checked ? angles : undefined
      }};
      pump();
    }
    function controls() {
      const exporting = active?.id === 'straighten';
      picker.disabled = exporting || !worker;
      cancel.hidden = !active || !file;
      prev.disabled = page<=1 || exporting;
      next.disabled = page>=count || exporting;
      number.disabled = !count || exporting;
      number.max = count || 250;
      total.textContent = 'of '+(count||'…');
      save.disabled = !loaded || !!active;
      fit.disabled = !loaded;
      minus.disabled = !loaded || zoom === 1;
      plus.disabled = !loaded || zoom === 8;
      adjust.inert = !loaded || exporting;
      options.inert = exporting;
      main.inert = exporting;
      clear.disabled = exporting;
    }
    // One worker request at a time. Replace queued page changes with the newest.
    function pump() {
      if (!active && pending) {
        active = pending;
        pending = null;
        worker.postMessage({id:active.id, files:[file], options:active.options});
        timer = setTimeout(() => stop('Time limit reached. Try fewer or smaller pages.'),60000);
      }
      controls();
    }
    function download(blob, name, url) {
      const a = add(output, 'a', 'Download '+name, 'primary');
      a.href = url;
      a.download = name;
      status.textContent = 'Ready · '+Math.ceil(blob.size/1024)+' KiB';
    }
    async function receive({data}) {
      clearTimeout(timer);
      if (data.ready) {
        status.textContent = 'Ready offline';
        controls();
        return;
      }
      const job = active;
      try {
        if (!job || job.revision !== revision) return;
        if (data.error) throw Error(data.error);
        if (job.id === 'straighten') {
          resultUrl = URL.createObjectURL(data.blob);
          download(data.blob,data.name,resultUrl);
          return;
        }
        count = data.count;
        photo.alt = 'Page '+page+' of '+count;
        imageUrl = URL.createObjectURL(data.blob);
        photo.src = imageUrl;
        await photo.decode();
        if (job.revision !== revision) return;
        loaded = true;
        paper.hidden = false;
        zoomTo(1);
        if (scan) {
          angle.value = (selected()/10).toFixed(1);
          showTilt(selected());
        } else {
          trace(false);
          download(data.blob,data.name,imageUrl);
        }
      } catch (err) {
        if (job.revision !== revision) return;
        if (!loaded) {
          release();
          hint.textContent = err.message;
          return;
        }
        status.textContent = err.message;
      } finally {
        if (active === job) { active = null; pump(); }
      }
    }
    function shutdown() {
      clearTimeout(timer);
      worker?.terminate();
      worker = active = null;
      reset();
    }
    function stop(message) {
      shutdown();
      status.textContent = message;
      restart.hidden = false;
    }
    async function start() {
      restart.hidden = true;
      status.textContent = 'Preparing local PDF tools…';
      try {
        worker = await mmt.startPdfWorker('render',ctx);
        if (!worker) return;
        worker.onmessage = receive;
        worker.onerror = () => stop('PDF worker unavailable. Try a current browser.');
        timer = setTimeout(() => stop('Unable to start the PDF worker.'),20000);
      } catch { if (!ctx.signal.aborted) stop('Unable to start the PDF worker.'); }
    }
    const resize = new ResizeObserver(layout);
    resize.observe(stage);
    reset();
    start();
    return () => { resize.disconnect(); shutdown(); };
  }

  mmt.pdfPreview = id => { mmt.panels[id] = {mount}; };
})();
