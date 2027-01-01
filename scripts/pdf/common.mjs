import { zipSync } from 'fflate';

export function check(ok, message) {
  if (!ok) throw new Error(message);
}

export function pages(value, count) {
  check(count > 0 && count <= 250, 'Use a PDF with 1–250 pages.');
  if (!value?.trim()) return Array.from({ length: count }, (_, i) => i);
  const result = [];
  for (const part of value.split(',')) {
    const match = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
    check(match, 'Enter page numbers or ranges, such as 1, 3-5, 8-6.');
    const start = Number(match[1]), end = Number(match[2] || match[1]);
    check(start >= 1 && end >= 1 && start <= count && end <= count, 'Choose pages from 1 to ' + count + '.');
    check(result.length + Math.abs(start - end) < 250, 'Select at most 250 pages.');
    for (let i = start; ; i += start < end ? 1 : -1) {
      result.push(i - 1);
      if (i === end) break;
    }
  }
  return result;
}

export function result(name, bytes, type = 'application/pdf') {
  const blob = new Blob([bytes], { type });
  check(blob.size <= 64 * 1024 ** 2, 'Output exceeds 64 MB. Select fewer pages.');
  return { name, blob };
}

export function report(name, text) {
  check(text.length <= 4000000, 'Too much text. Select fewer pages.');
  return { ...result(name, text, 'text/plain;charset=utf-8'), text: text.slice(0, 50000) };
}

export function archive() {
  const entries = {};
  let size = 0;
  return {
    add(name, bytes) {
      size += bytes.length;
      check(size <= 60 * 1024 ** 2, 'Archive exceeds 60 MB. Select fewer pages.');
      entries[name] = bytes;
    },
    finish(name) {
      return result(name + '.zip', zipSync(entries, { level: 0 }), 'application/zip');
    }
  };
}

// Each panel serializes its jobs. Yield periodically so cancellation can
// reach the worker even in a loop over already-decoded pages.
let tracking, canceled;
export async function* tracked(items, unit='page', indexed=false) {
  if (typeof items==='number') items=Array.from({length:items},(_,i)=>i+1);
  let last = performance.now();
  for (let i=0; i<items.length; i++) {
    if (tracking) {
      if (performance.now()-last>40) {
        await new Promise(resolve=>setTimeout(resolve,0));
        last=performance.now();
      }
      check(!canceled,'Canceled.');
      self.postMessage({progress:true,unit,current:i+1,total:items.length});
    }
    yield indexed ? [i,items[i]] : items[i];
    check(!canceled,'Canceled.');
  }
}

export function serve(process) {
  self.onmessage = async ({ data: { id, files, options, track } }) => {
    if (id==='cancel') { canceled=true; return; }
    tracking=track;
    canceled=false;
    try {
      check(files.length <= 50 && files.reduce((sum, f) => sum + f.size, 0) <= 26214400, 'Use up to 50 files totaling 25 MB.');
      const output=await process(id, files, options);
      check(!canceled,'Canceled.');
      self.postMessage(output);
    } catch (error) {
      const msg = String(error.message);
      const advice = /encrypt|password/i.test(msg) ? 'This PDF is protected. Choose an unencrypted copy.'
        : /WinAnsi/i.test(msg) ? 'Use characters supported by the built-in Western European font.'
        : msg.slice(0, 220);
      self.postMessage({ error: advice || 'Unable to read this file. Try another copy.' });
    }
  };
  self.postMessage({ ready: true, canvas: typeof OffscreenCanvas === 'function' });
}
