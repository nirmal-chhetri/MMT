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

  function mount(root, ctx, setup) {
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
    mmt.previewNavigation(bar,stage,prev,next,'Page');
    const paper = group(stage, 'scan-paper');
    const photo = add(paper, 'img');
    photo.draggable = false;
    const hint = add(main, 'p', '', 'scan-hint');
    hint.setAttribute('role', 'status');
    const side = group(editor, 'scan-side');
    const adjust = group(side, 'scan-settings');
    const actions = group(side, 'pdf-actions');
    const output = group(side, 'pdf-output');
    const status = add(tool, 'p', '', 'pdf-status');
    status.setAttribute('role', 'status');
    const clear = button(actions, 'Clear', () => { reset(); picker.focus(); });
    clear.className = 'link';
    const cancel = button(tool, 'Cancel', () => {
      if (!active) return;
      revision++;
      pending = null;
      active.canceled = cancel.hidden = true;
      worker.postMessage({id:'cancel'});
      if (!loaded) reset();
      status.textContent = 'Canceled.';
    });
    const restart = button(tool, 'Restart', start);

    let worker, timer, file, active, pending, imageUrl, resultUrl;
    let page = 1, count = 0, zoom = 1, revision = 0, loaded = false;
    let grab, dpi;
    const options = group(side, 'scan-export');
    if (['pdf-view','pdf-straighten','pdf-redact'].includes(ctx.id)) {
      dpi = add(add(options, 'label', 'Resolution (dpi)'), 'select');
      dpi.name = 'dpi';
      for (const v of [120,72,96,150,200,300]) dpi.add(new Option(v,v));
      dpi.onchange = () => setup ? discard() : navigate(page);
    } else options.hidden = true;
    const state = {get page(){return page}, get count(){return count}, get zoom(){return zoom}};
    const edit = setup?.({
      record:source=>history.record(source),
      ctx, add, group, button, input, adjust, options, side, paper, photo, hint, dpi, discard, state, layout, navigate
    });
    const row = group(side,'crop-pages');
    side.prepend(row);
    const history = edit?.snapshot && mmt.pdfHistory(tool,row,button,edit.snapshot,(value,n)=>{
      edit.cancel?.();
      discard();
      edit.restore(value,n===page);
      if (!edit.preview && n!==page) navigate(n);
    },()=>edit.preview?1:page,edit.id==='redact'?' on page ':undefined);
    row.hidden = !history;
    const save = button(actions, edit?.label, exportPdf);
    save.className = 'primary';
    adjust.hidden = save.hidden = !edit;
    side.append(actions, output);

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
      count = 0;
      picker.value = '';
      if (dpi) dpi.value = '120';
      edit?.reset();
      history?.reset();
      editor.hidden = true;
      title.textContent = 'Choose a PDF or drop it here';
      tool.classList.remove('has-file');
      picker.disabled = !worker;
      cancel.hidden = true;
    }

    function layout() {
      if (!loaded) return;
      const [w,h] = edit?.size || [photo.naturalWidth, photo.naturalHeight];
      const pad = paper.classList.contains('cropping') ? 44 : 28;
      const scale = zoom*Math.min((stage.clientWidth-pad)/w, (stage.clientHeight-pad)/h);
      paper.style.width = w*scale+'px';
      paper.style.height = h*scale+'px';
      minus.disabled = zoom === 1;
      plus.disabled = zoom === 8;
      fit.setAttribute('aria-pressed',zoom===1);
      stage.classList.toggle('zoomed', zoom>1);
    }
    function zoomTo(value) {
      zoom = value;
      edit?.zoom?.();
      layout();
      stage.scrollLeft = (stage.scrollWidth-stage.clientWidth)/2;
      stage.scrollTop = (stage.scrollHeight-stage.clientHeight)/2;
    }
    paper.onpointerdown = e => {
      if (!loaded || !e.isPrimary || e.button) return;
      if (!edit?.down?.(e)) {
        if (zoom===1 || e.pointerType!=='mouse') return;
        grab = {x:e.clientX+stage.scrollLeft, y:e.clientY+stage.scrollTop};
      }
      paper.setPointerCapture(e.pointerId);
    };
    paper.onpointermove = e => {
      if (!paper.hasPointerCapture(e.pointerId)) return;
      if (grab) stage.scrollTo(grab.x-e.clientX,grab.y-e.clientY);
      else edit?.move?.(e);
    };
    paper.onpointerup = e => {
      if (!paper.hasPointerCapture(e.pointerId)) return;
      if (!grab) edit?.up?.(e);
      grab = null;
    };
    paper.onpointercancel = () => { grab = null; edit?.cancel?.(); };
    tool.onkeydown = e => { if (e.key === 'Escape') edit?.cancel?.(); };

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
      history?.update();
      number.value = n;
      edit?.cancel?.();
      hint.textContent = 'Rendering page '+n+'…';
      pending = {id:edit?'preview':'view', revision:++revision, options:{
        page:String(page),dpi:dpi?.value,form:edit?.id==='fill',
        compact:stage.clientWidth<=480,...edit?.preview?.()
      }};
      pump();
    }
    function exportPdf() {
      if (!loaded) return;
      const options = edit.exportOptions();
      if (!options) return;
      discard();
      status.textContent = 'Processing on this device…';
      pending = {id:edit.id, exporting:true, revision:++revision, options};
      pump();
    }
    function controls() {
      const exporting = active?.exporting;
      picker.disabled = exporting || !worker;
      cancel.hidden = !active || active.canceled || !file;
      prev.disabled = page<=1 || exporting;
      next.disabled = page>=count || exporting;
      number.disabled = !count || exporting;
      number.max = count || 250;
      total.textContent = 'of '+(count||'…');
      save.disabled = !loaded || !!active;
      fit.disabled = !loaded;
      minus.disabled = !loaded || zoom === 1;
      plus.disabled = !loaded || zoom === 8;
      row.inert = adjust.inert = !loaded || exporting;
      options.inert = exporting;
      main.inert = exporting;
      clear.disabled = exporting;
    }
    // Only queue the latest page.
    function pump() {
      if (!active && pending) {
        active = pending;
        pending = null;
        worker.postMessage({id:active.id, files:[file], options:active.options, track:active.exporting});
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
      if (data.progress) {
        if (active?.revision===revision) mmt.pdfProgress(status,data);
        return;
      }
      clearTimeout(timer);
      if (data.ready) {
        if (data.canvas===false) {
          worker.terminate();
          worker=null;
          status.textContent=mmt.canvasNotice;
          return;
        }
        status.textContent = 'Ready offline';
        controls();
        return;
      }
      const job = active;
      try {
        if (!job || job.revision !== revision) return;
        if (data.error) throw Error(data.error);
        if (job.exporting) {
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
        if (edit) edit.show(data);
        else {
          hint.textContent = 'Zoom to inspect the page, then drag to pan.';
          download(data.blob,data.name,imageUrl);
        }
        zoomTo(1);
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

  mmt.pdfPreview = (id, setup) => {
    mmt.panels[id] = {mount:(root,ctx) => mount(root,ctx,setup)};
  };
})();
