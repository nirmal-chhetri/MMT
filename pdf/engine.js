(function () {
  'use strict';
  const mmt = window.MMT ||= {};
  mmt.pdfWorkers ||= {};
  const base = new URL('.', document.currentScript.src);
  const loaders = {};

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
