import {createRequire} from 'node:module';
import {startDistServer} from './lib/static-server.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
import {crc32,deflateSync} from 'node:zlib';

// Generate the phone-sized PNG outside the browser so the input is
// independent of the image encoder under test.
function word(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(name,data){
  const block=Buffer.concat([Buffer.from(name),data]);
  return Buffer.concat([word(data.length),block,word(crc32(block))]);
}
const raw=Buffer.alloc(3024*(4032*3+1),128);
for(let i=0;i<raw.length;i+=4032*3+1)raw[i]=0;
const picture=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([word(4032),word(3024),Buffer.from([8,2,0,0,0])])),
  chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]).toString('base64');

const dep=createRequire(new URL('./pdf/package.json',import.meta.url));
const {PDFDocument}=dep('pdf-lib');
const sample=await PDFDocument.create();
for(const width of [400,500,600]) sample.addPage([width,800]).drawText('Sample '+width);
const fixture=Buffer.from(await sample.save()).toString('base64');

// Run only synthetic input through the editor, inspect output before the native save dialog.
async function exercise({id,fixture,picture}){
  const details=[];
  const describe=async blob=>blob?[blob.type,blob.size,...new Uint8Array(await blob.slice(0,16).arrayBuffer())].join(','):'null';
  try{
  const q=s=>document.querySelector('#workspace '+s);
  const check=(ok,why)=>{if(!ok)throw Error(why)};
  const wait=async (fn,why)=>{
    for(let i=0;i<200;i++){
      if(fn())return;
      await new Promise(r=>setTimeout(r,60));
    }
    throw Error(why+' '+['.pdf-status','.scan-hint','#notice'].map(s=>document.querySelector(s)?.textContent).join(' '));
  };
  const button=name=>[...document.querySelectorAll('#workspace button')].find(b=>
    b.getAttribute('aria-label')===name||b.textContent.trim()===name);
  const click=n=>{const b=button(n);check(b&&!b.disabled,'missing or disabled '+n);b.click()};
  const change=(el,value)=>{el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}))};
  const choose=file=>{
    const dt=new DataTransfer();dt.items.add(file);
    const el=q('input[type=file]');el.files=dt.files;el.dispatchEvent(new Event('change',{bubbles:true}));
  };
  await wait(()=>id==='photo-editor'?q('.drop'):q('.pdf-status')?.textContent==='Ready offline','startup');
  await document.fonts.ready;
  await new Promise(r=>setTimeout(r,300));
  performance.clearResourceTimings();
  const urls=new Map(),create=URL.createObjectURL;
  window.__debugBlobs=[];
  URL.createObjectURL=blob=>{const url=create.call(URL,blob);urls.set(url,blob);describe(blob).then(d=>window.__debugBlobs.push(d));return url};
  let pdf,info='';
  const fits=()=>check(document.documentElement.scrollWidth<=innerWidth,'overflow');
  const file=new File([Uint8Array.from(atob(fixture),c=>c.charCodeAt(0))],'sample.pdf',{type:'application/pdf'});
  if(id==='photo-editor'||id==='pdf-scan'){
    const c=document.createElement('canvas');
    c.getContext('2d').fillRect(0,0,50,50);
    details.push('small '+c.toDataURL().slice(0,24)+' '+c.toDataURL('image/webp').slice(0,24));
    const d=document.createElement('canvas');
    d.getContext('2d',{willReadFrequently:true}).fillRect(0,0,50,50);
    details.push('CPU '+d.toDataURL().slice(0,24));
    const input=new File([Uint8Array.from(atob(picture),c=>c.charCodeAt(0))],'sample.png',{type:'image/png'});
    choose(input);
    if(id==='photo-editor')details.push('dimensions '+JSON.stringify(await window.MMT.pictureIO.dimensions(input)));
  }else choose(file);
  if(id==='photo-editor'){
    await wait(()=>q('.ph-box'),'photo');click('1:1');fits();
    let output;
    HTMLAnchorElement.prototype.click=function(){output=urls.get(this.href)};
    for(const type of ['PNG','WebP']){
      const select=[...document.querySelectorAll('.ph-side select')].find(s=>[...s.options].some(o=>o.value===type));
      const probe=document.createElement('canvas');
      probe.getContext('2d',{willReadFrequently:true}).fillRect(0,0,1,1);
      if(type==='WebP'&&!probe.toDataURL('image/webp').startsWith('data:image/webp')){
        check(!select,'unavailable WebP still offered');
        info='WebP encoder unavailable';continue;
      }
      output=null;change(select,type);click('Download image');
      await wait(()=>output,'export '+type);
      const bitmap=await createImageBitmap(output);
      check(bitmap.width===3024&&bitmap.height===3024&&output.type==='image/'+type.toLowerCase(),'wrong crop or format');
      bitmap.close();
    }
    choose(new File(['bad'],'bad.png',{type:'image/png'}));
    await wait(()=>document.querySelector('#notice')?.textContent.includes('PNG'),'bad input');
    check(!q('.ph-side .primary'),'stale export');
  }else if(id==='pdf-scan'){
    const ready=()=>q('.scan-editor:not([inert]) img[src]')&&button('View corrected')&&!button('View corrected').disabled;
    await wait(ready,'scan');fits();
    for(const [n,x,y] of [[0,20,10],[1,80,10],[2,95,90],[3,5,90]]){
      change(q('.scan-settings select'),n);
      const fields=document.querySelectorAll('.scan-settings input[type=number]');
      change(fields[0],x);change(fields[1],y);
    }
    click('Rotate result');await wait(ready,'proof');click('Build PDF');
  }else if(id==='pdf-organize'){
    await wait(()=>q('.pdf-actions .primary:enabled')&&q('.order-card'),'thumbnails');fits();
    click('Skip to page sequence');
    check(document.activeElement===q('[name=pages]'),'skip');
    click('Move earlier at position 3');click('Move earlier at position 2');click('Save PDF');
  }else{
    await wait(()=>q('.scan-paper img')?.alt==='Page 1 of 3'&&!q('.scan-paper').hidden,'render');
    fits();click('Zoom in');const stage=q('.scan-stage');stage.focus();
    check(stage.scrollHeight>stage.clientHeight,'zoom');stage.scrollTop=12;check(stage.scrollTop>0,'pan');
    for(const [key,n] of [['PageDown',2],['PageUp',1]]){
      stage.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
      await wait(()=>q('.scan-paper img').alt==='Page '+n+' of 3'&&!q('.scan-paper').hidden,key);
    }
    click('Next page');click('Clear');
    await new Promise(r=>setTimeout(r,600));
    check(q('.scan-editor').hidden&&!q('.pdf-output a')&&document.activeElement===q('input[type=file]'),'clear');
  }
  if(id==='pdf-organize'||id==='pdf-scan'){
    await wait(()=>q('.pdf-output a'),'PDF export');
    const blob=urls.get(q('.pdf-output a').href);
    pdf=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob)});
  }
  const requests=performance.getEntriesByType('resource').filter(e=>/^https?:/.test(e.name));
  check(!requests.length,'HTTP request during edits '+requests.map(e=>new URL(e.name).pathname));
  return {pdf,info:info+' '+details.join(' ')};
  }catch(e){
    return {error:String(e)+' '+details.join(' ')+' '+window.__debugBlobs?.join(';')};
  }
}

const {server,baseUrl}=await startDistServer({distDir:path.resolve('dist'),host:'127.0.0.1',port:0});
let session='',browser,tab;
async function wd(route,body){
  const res=await fetch('http://127.0.0.1:4444/session'+session+route,{
    method:body?'POST':'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const {value}=await res.json();
  if(!res.ok)throw Error(value.message);
  return value;
}
try{
  if(process.argv.includes('--check-harness')){
    browser=await dep('playwright-core').chromium.launch({channel:'msedge'});
    tab=await browser.newPage();console.log('Harness validation only',browser.version());
  }else{
    const s=await wd('',{capabilities:{alwaysMatch:{browserName:'Safari'}}});
    session='/'+s.sessionId;
    console.log(s.capabilities.browserName,s.capabilities.browserVersion);
    await wd('/timeouts',{script:60000});
  }
  for(const id of ['photo-editor','pdf-view','pdf-organize','pdf-scan']){
    try{
      const url=baseUrl+'/tools/'+id+'/';
      if(tab)await tab.goto(url);else await wd('/url',{url});
      const result=tab?await tab.evaluate(exercise,{id,fixture,picture}):await wd('/execute/async',{
        script:'const done=arguments[1]; ('+exercise+')(arguments[0]).then(done,e=>done({error:String(e)}))',args:[{id,fixture,picture}]});
      if(result.error)throw Error(result.error);
      if(result.pdf){
        const doc=await PDFDocument.load(Buffer.from(result.pdf,'base64'));
        if(id==='pdf-organize')assert.deepEqual(doc.getPages().map(p=>p.getWidth()),[600,400,500]);
        else assert.equal(doc.getPageCount(),1);
      }
      console.log(id,'passed',result.info);
    }catch(e){console.error(id,e.message);process.exitCode=1}
  }
}finally{
  server.close();
  if(session)await wd('');
  await browser?.close();
}
