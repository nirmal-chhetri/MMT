const assert = require('node:assert/strict');
const { test } = require('node:test');
const { once } = require('node:events');
const { Worker, isMainThread, parentPort } = require('node:worker_threads');

// Exercise the shipped, offline artifact without installing its build dependencies.
if (!isMainThread) {
  global.self = global;
  global.postMessage = msg => parentPort.postMessage(msg);
  require('../pdf/edit.worker.js');
  parentPort.on('message', data => self.onmessage({ data }));
} else {
  async function setup(t) {
    const worker = new Worker(__filename);
    t.after(() => worker.terminate());
    const [msg] = await once(worker, 'message');
    assert.equal(msg.ready, true);
    return async (id, files, options = {}) => {
      worker.postMessage({ id, files, options });
      const [result] = await once(worker, 'message');
      return result;
    };
  }

  test('PDF range order, copies and rotation survive export', async t => {
    const run = await setup(t);
    const { blob } = await run('create', [], { paper: 'Letter', pattern: 'Blank', count: '3' });
    const rotated = await run('rotate', [blob], { pages: '2', angle: '90° clockwise' });
    const ordered = await run('organize', [rotated.blob], { pages: '3-1, 2' });
    const info = await run('info', [ordered.blob]);
    assert.match(info.text, /Pages: 4/);
    assert.deepEqual(info.text.match(/\d+°/g), ['0°','90°','0°','90°']);
    const original = await run('info', [blob]);
    assert.deepEqual(original.text.match(/\d+°/g), ['0°','0°','0°']);
  });

  test('PDF worker rejects malformed ranges and recovers on the next operation', async t => {
    const run = await setup(t);
    const { blob } = await run('create', [], { paper: 'A4', pattern: 'Blank', count: '2' });
    for (const pages of ['1,,2','2.1','0','-1','9','1-99999999999', '1,'.repeat(250) + '2']) {
      const output = await run('extract', [blob], { pages });
      assert.ok(output.error, pages);
      assert.equal(output.blob, undefined);
    }
    assert.match((await run('delete', [blob], { pages: '1-2' })).error, /Keep between/);
    assert.match((await run('split', [blob], { every: '0' })).error, /positive/);
    assert.match((await run('info', [new Blob(['wrong format'])])).error, /valid PDF/);
    assert.match((await run('merge', Array(51).fill(blob))).error, /50 files/);
    assert.match((await run('info', [blob])).text, /Pages: 2/);
  });

  test('PDF crop boxes, restored margins and metadata round trip', async t => {
    const run = await setup(t);
    const { blob } = await run('write', [], { body: 'Synthetic example', size: '12', paper: 'Letter' });
    const margins = { left: '12', right: '12', top: '20', bottom: '20' };
    const cropped = await run('crop', [blob], margins);
    assert.match((await run('info', [cropped.blob])).text, /588\.0 × 752\.0/);
    const reset = await run('uncrop', [cropped.blob]);
    const props = await run('metadata', [reset.blob], { title: '<test>', author: 'Alex', keywords: '', subject: '' });
    const info = await run('info', [props.blob]);
    assert.match(info.text, /612\.0 × 792\.0/);
    assert.match(info.text, /Title: <test>\nAuthor: Alex/);
  });
}
