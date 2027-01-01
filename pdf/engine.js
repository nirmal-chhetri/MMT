(function () {
  'use strict';
  const mmt = window.MMT ||= {};
  mmt.pdfWorkers ||= {};
  const base = new URL('.', document.currentScript.src);
  const loaders = {};
  mmt.canvasNotice = 'This browser cannot render previews offline. Try a browser with OffscreenCanvas support in workers.';

  mmt.previewNavigation = (bar,stage,prev,next,unit) => {
    bar.setAttribute('role','group');
    bar.setAttribute('aria-label',unit+' and zoom');
    stage.tabIndex = 0;
    stage.setAttribute('role','group');
    stage.setAttribute('aria-label',unit+' preview. Use arrows to pan and Page Up or Page Down to change '+unit.toLowerCase()+'s.');
    stage.onkeydown = e => {
      if (e.target!==stage || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key==='PageUp' || e.key==='PageDown') {
        e.preventDefault();
        (e.key==='PageUp'?prev:next).click();
      }
    };
  };

  // Store lightweight editor state only. The page belongs to the action,
  // so undo and redo both return to the place where that edit was made.
  mmt.pdfHistory = (tool,row,button,read,restore,page=()=>0,pageLabel=' page ') => {
    const steps = [];
    let index, field, time;
    const undo = button(row,'Undo',()=>move(-1));
    const redo = button(row,'Redo',()=>move(1));
    function update() {
      function label(btn,title,n) {
        btn.disabled = !n;
        btn.textContent = n && n.page && n.page!==page()
          ? title+pageLabel+n.page : title;
      }
      label(undo,'Undo',index && steps[index]);
      label(redo,'Redo',steps[index+1]);
    }
    function move(delta) {
      const n = steps[index+(delta>0?1:0)].page;
      field = null;
      index += delta;
      restore(steps[index].value,n);
      update();
    }
    tool.addEventListener('focusout',()=>{field=null});
    tool.addEventListener('keydown',e=>{
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.target.matches('input,textarea,select') ||
          row.closest('[inert],[hidden]')) return;
      const k = e.key.toLowerCase();
      if (k!=='z' && k!=='y') return;
      e.preventDefault();
      (k==='y' || e.shiftKey ? redo : undo).click();
    });
    return {
      update,
      reset() {
        steps.length = index = 0;
        field = null;
        steps.push({value:read()});
        update();
      },
      record(source) {
        const now = performance.now();
        if (!source || source!==field || now-time>650 || steps[index].page!==page()) index++;
        field = source;
        time = now;
        steps[index] = {value:read(),page:page()};
        steps.length = index+1;
        if (index>40) { steps.shift(); index--; }
        update();
      }
    };
  };

  mmt.pdfProgress = (status,{unit,current,total}) => {
    const bar = document.createElement('progress');
    bar.max = total;
    bar.value = current-1;
    bar.style.maxWidth = '100%';
    bar.setAttribute('aria-label','Completed · '+unit);
    status.replaceChildren('Processing '+unit+' '+current+' of '+total+'… ',bar);
  };

  async function engineURL(engine, fileMode) {
    const src = new URL(engine + '.worker.js', base);
    if (!fileMode) return src.href;
    loaders[engine] ||= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src.href;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    await loaders[engine];
    const code = '(' + mmt.pdfWorkers[engine].toString() + ')()';
    return URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  }

  mmt.startPdfWorker = async (engine, ctx) => {
    const src = await engineURL(engine, ctx.isFileMode);
    try {
      if (!ctx.signal.aborted) return new Worker(src);
    } finally {
      if (ctx.isFileMode) URL.revokeObjectURL(src);
    }
  };
})();
