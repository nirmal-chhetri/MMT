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
