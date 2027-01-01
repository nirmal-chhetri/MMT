// Exercise complete workflows on the built site and the offline checkout.
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {startDistServer} from './lib/static-server.mjs';
import {launchEditorBrowser} from './lib/editor-browser.mjs';

const {PDFDocument}=createRequire(new URL('./pdf/package.json',import.meta.url))('pdf-lib');
const {unzip}=createRequire(import.meta.url)('../tools/suites/archive.js');
const browser=await launchEditorBrowser();
const {server,baseUrl}=await startDistServer({distDir:path.resolve('dist'),host:'127.0.0.1',port:0});
async function run(disk){
  const ctx=await browser.newContext({viewport:{width:360,height:800},hasTouch:true,serviceWorkers:'block'});
  const tab=await ctx.newPage(),errors=[],requests=[];
  tab.setDefaultTimeout(10000);
  tab.on('pageerror',e=>errors.push(e.message));
  tab.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
  const home=disk?pathToFileURL(path.resolve('index.html')).href:baseUrl+'/';
  const field=name=>tab.getByLabel(name,{exact:true});
  const button=name=>tab.getByRole('button',{name,exact:true});
  const q=sel=>tab.locator('#workspace '+sel);
  const press=name=>button(name).click();
  const save=async name=>{
    const [file]=await Promise.all([tab.waitForEvent('download'),press(name)]);
    return file.path();
  };
  const check=async()=>{
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,[]);
    assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab.url());
  };
  async function open(id,selector){
    await ctx.setOffline(disk);
    await tab.goto(disk?home+'#/'+id:baseUrl+'/tools/'+id+'/');
    await q(selector).first().waitFor({state:'attached'});
    await tab.evaluate(()=>document.fonts.ready.then(()=>true));
    await ctx.setOffline(true);
    requests.length=0;
  }
  try{
    await open('percent','#first');
    await q('#first').fill('25');await q('#second').fill('200');
    assert.equal(await q('#first').getAttribute('inputmode'),'decimal');
    await press('Add to history');
    assert.match(await q('ol li').innerText(),/25 × 200 ÷ 100[\s\S]*50/);
    await q('#first').fill('');
    assert.ok(await button('Add to history').isDisabled());
    await press('Clear history');await check();
    await open('grocery-list','input');
    await field('Item').fill('Blueberry marker');await field('Quantity').fill('2');
    await press('Add');await q('[type=checkbox]').check();
    await press('Edit Blueberry marker · 2');await field('Quantity').fill('4');
    await press('Save changes');await press('Remove Blueberry marker · 4');await press('Undo deletion');
    assert.ok(await q('[type=checkbox]').isChecked());
    const grocery=await save('Save project');
    tab.once('dialog',d=>d.accept());
    await q('[type=file]').setInputFiles(grocery);
    await tab.getByText('Blueberry marker · 4',{exact:true}).waitFor();
    await check();
    await open('photo-collage','input[type=file][multiple]');
    const png=await tab.evaluate(()=>{
      const c=document.createElement('canvas');c.width=120;c.height=60;
      const g=c.getContext('2d',{willReadFrequently:true});
      g.fillStyle='red';g.fillRect(0,0,60,60);g.fillStyle='blue';g.fillRect(60,0,60,60);
      return c.toDataURL().split(',')[1];
    });
    const file={name:'bands.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')};
    await q('input[type=file]').setInputFiles([file,file]);
    await field('Horizontal position (%)').waitFor();
    await field('Horizontal position (%)').press('Home');
    assert.equal(await field('Horizontal position (%)').inputValue(),'0');
    const pixel=()=>q('canvas').evaluate(c=>c.getContext('2d').getImageData(510,300,1,1).data[0]);
    assert.equal(await pixel(),255);
    await field('Horizontal position (%)').press('Control+z');assert.equal(await pixel(),0);
    await press('Redo');assert.equal(await pixel(),255);
    await check();
    await open('paint','canvas[aria-label="Drawing area"]');
    await q('canvas').click();
    const ink=()=>q('canvas').evaluate(c=>c.getContext('2d').getImageData(600,400,1,1).data[0]);
    assert.notEqual(await ink(),255);
    await tab.keyboard.press('Control+z');assert.equal(await ink(),255);
    await tab.keyboard.press('Control+y');assert.notEqual(await ink(),255);
    await press('Clear');assert.equal(await ink(),255);
    await press('Undo');assert.notEqual(await ink(),255);
    await check();
    await open('photo-editor','.drop');
    const input=q('input[type=file]');
    await input.setInputFiles(file);await press('1:1');
    const project=await save('Save photo project');
    await press('Clear');
    const [picker]=await Promise.all([tab.waitForEvent('filechooser'),press('Open photo project')]);
    await picker.setFiles(project);await q('.ph-box').waitFor();
    assert.equal(await field('Width').inputValue(),'60');
    const data=await readFile(project);
    const [broken]=await Promise.all([tab.waitForEvent('filechooser'),press('Open photo project')]);
    await broken.setFiles({name:'bad.mmtphoto',mimeType:'application/octet-stream',buffer:data.subarray(0,data.indexOf(10)+2)});
    await tab.locator('#notice').filter({hasText:/supported image|Cannot open/}).waitFor();
    assert.equal(await field('Width').inputValue(),'60');
    await press('Compress');await press('Apply compression');
    await q('.workflow a[download]').waitFor();
    await press('Convert');await press('Apply conversion');
    await q('.workflow a[download="mmt-step-2.png"]').waitFor();
    await press('Reset');assert.equal(await q('.workflow a[download]').count(),0);
    await check();
    await open('resize','#file');
    await q('#file').setInputFiles(Array(20).fill(file));
    const action=await q('#process').boundingBox();
    assert.ok(action.y+action.height<=800,'Batch controls should fit above the file list on mobile');
    await press('Clear');
    await q('#file').setInputFiles([file,{...file,buffer:Buffer.from('bad')},file]);
    await q('#width').fill('80');
    assert.equal(await q('#width').getAttribute('inputmode'),'numeric');
    await tab.evaluate(()=>{document.querySelector('#process').click();document.querySelector('#image-options progress+button').click()});
    assert.equal(await q('.batch-results a').count(),0);
    await q('#process').click();
    await q('.batch-results a').nth(1).waitFor();
    assert.match(await q('.batch-results a').first().innerText(),/80 × 40/);
    assert.equal(await q('progress').evaluate(p=>p.value),3);
    await q('#width').fill('50');assert.equal(await q('.batch-results a').count(),0);
    await check();
    if(process.env.PDF_EXPECT_NO_CANVAS==='1'){
      await open('pdf-crop','.pdf-status:has-text("OffscreenCanvas")');
      assert.ok(await q('input[type=file]').evaluate(el=>el.disabled||!!el.closest('[inert]')));
      console.log('Verified unsupported PDF preview notice');
    }else{
      await open('pdf-crop','input[type=file]:enabled');
      const pdf=await PDFDocument.create();pdf.addPage([500,700]);
      await q('input[type=file]').setInputFiles({name:'page.pdf',mimeType:'application/pdf',buffer:Buffer.from(await pdf.save())});
      await q('.scan-paper img').waitFor();
      const initial=await field('Left margin').inputValue();
      assert.notEqual(initial,'30');
      await field('Left margin').fill('30');await press('Undo');
      assert.equal(await field('Left margin').inputValue(),initial);
      await press('Redo');assert.equal(await field('Left margin').inputValue(),'30');
    }
    await check();
    await ctx.setOffline(disk);await tab.goto(home);
    await tab.locator('.recent a').first().waitFor();
    assert.equal(await tab.locator('.recent a').count(),6);
    assert.match(await tab.locator('.recent a').first().getAttribute('href'),/pdf-crop/);
    assert.ok(!await tab.evaluate(()=>JSON.stringify(sessionStorage).includes('Blueberry marker')));
    await press('Clear recent');assert.equal(await tab.locator('.recent a').count(),0);
    for(const [query,id] of [['batch resize images','resize'],['bulk image compressor','compress'],
      ['reduce image size','compress'],['jpg to pdf','pdf-images'],['webp to jpg','image-convert']]){
      await tab.locator('#query').fill(query);
      const href=disk?'#/'+id:'./tools/'+id+'/';
      await tab.locator('#matches a:first-child[href="'+href+'"]').waitFor();
    }
    await tab.locator('#matches a').first().click();
    await q('#file').waitFor({state:'attached'});
    await tab.evaluate(()=>document.fonts.ready.then(()=>true));
    await ctx.setOffline(true);
    requests.length=0;
    // Transparent 48 × 24 canvas, pre-encoded for browsers without WebP export.
    const webp='UklGRlwAAABXRUJQVlA4WAoAAAAQAAAALwAAFwAAQUxQSA8AAAABBxAREQASwv/xckT/UwcAVlA4ICYAAADQAgCdASowABgAPjEYikOiIaEStAAgAwS0gAAUobb4AP7+fJQAAA==';
    const photo={name:'example.webp',mimeType:'image/webp',buffer:Buffer.from(webp,'base64')};
    await q('#file').setInputFiles([photo,photo]);
    await q('#format').selectOption('image/jpeg');
    await press('Convert images');
    const results=q('.batch-results a');
    await results.nth(1).waitFor();
    const [jpg]=await Promise.all([tab.waitForEvent('download'),results.first().click()]);
    assert.match(jpg.suggestedFilename(),/\.jpg$/);
    assert.equal((await readFile(await jpg.path())).subarray(0,3).toString('hex'),'ffd8ff');
    const zipBtn=q('#download');
    await zipBtn.waitFor();
    assert.equal(await zipBtn.getAttribute('download'),'mmt-images.zip');
    const [zipDl]=await Promise.all([tab.waitForEvent('download'),zipBtn.click()]);
    const zipBytes=new Uint8Array(await readFile(await zipDl.path()));
    assert.equal(Buffer.from(zipBytes.subarray(0,4)).toString('hex'),'504b0304');
    const zipEntries=unzip(zipBytes);
    assert.deepEqual(zipEntries.map(e=>e.name),['mmt-image-1.jpg','mmt-image-2.jpg']);
    for(const entry of zipEntries){
      const content=new Uint8Array(await (await entry.read()).arrayBuffer());
      assert.equal(Buffer.from(content.subarray(0,3)).toString('hex'),'ffd8ff');
    }
    await q('#format').selectOption('image/png');
    assert.equal(await results.count(),0);
    assert.ok(await zipBtn.isHidden());
    assert.equal(await zipBtn.getAttribute('href'),null);
    await press('Clear');
    await check();
    console.log(disk?'Disk':'HTTP','workflows passed');
  }finally{await ctx.close()}
}
try{for(const disk of [false,true])await run(disk)}
finally{await browser.close();server.close()}
