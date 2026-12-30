// Run after building dist with the development packages from docs/pdf.md.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {startDistServer} from './lib/static-server.mjs';

const dep = createRequire(new URL('./pdf/package.json',import.meta.url));
const {chromium} = dep('playwright-core');
const {PDFDocument,rgb,degrees} = dep('pdf-lib');

async function sample() {
  const doc = await PDFDocument.create();
  for (const [i,slope] of [0.1,-0.05,0].entries()) {
    const page = doc.addPage([600,800]);
    const blue = rgb(.14,.32,.65);
    const rotate = degrees(-Math.atan(slope)*180/Math.PI);
    // A colored marker distinguishes the output order even after rasterizing.
    page.drawRectangle({x:280,y:130,width:40,height:40,rotate,color:[rgb(1,0,0),rgb(0,0,1),blue][i]});
    page.drawText('Field notes  /  0'+(i+1), {x:72,y:700+slope*228,size:29,color:blue,rotate});
    page.drawText('SYNTHETIC SCAN', {x:74,y:665+slope*226,size:13,color:blue,rotate});
    for (let row=0;row<8;row++) {
      const y = 600-row*50;
      page.drawLine({start:{x:72,y:y+slope*228},end:{x:528,y:y-slope*228},
        thickness:row===4?5:1.5,color:row===4?rgb(0,0,0):rgb(.62,.7,.82)});
    }
    page.drawText('Align the dark rule with the grid.',{
      x:75,y:478+slope*225,size:19,rotate:degrees(-Math.atan(slope)*180/Math.PI)
    });
    page.drawText('Sample '+(i+1), {x:74,y:72+slope*226,size:14,color:blue,rotate});
  }
  return {name:'test.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())};
}

const file = await sample();
if (process.env.PDF_SHOTS) {
  fs.writeFileSync(path.join(process.env.PDF_SHOTS,'sample-scans.pdf'),file.buffer);
}
const browser = await chromium.launch({channel:process.env.PDF_BROWSER||'msedge',headless:true});
const {server,baseUrl} = await startDistServer({distDir:path.resolve('dist'),host:'127.0.0.1',port:0});

async function exercise(disk,touch) {
  const width = touch?360:1366;
  const context = await browser.newContext({hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,
    viewport:{width,height:touch?800:900},serviceWorkers:'block'});
  const tab = await context.newPage();
  tab.setDefaultTimeout(8000);
  const requests=[], errors=[];
  tab.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
  tab.on('pageerror',e=>errors.push(e.message));
  tab.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const q = s=>tab.locator('.pdf-live '+s);
  const label = name=>tab.getByLabel(name,{exact:true});
  const press = async name=>{
    const b=tab.getByRole('button',{name,exact:true});
    if(touch)await b.tap();else await b.click();
  };
  const photo = q('.scan-paper img'), link = q('.pdf-output a');
  const fits = async()=>assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'viewport overflow');
  const setFile = f=>q('input[type=file]').setInputFiles(f);
  const ready = n=>tab.getByAltText('Page '+n+' of 3',{exact:true}).waitFor();
  const check = ()=>{assert.deepEqual(errors,[]);assert.deepEqual(requests,[])};
  async function open(id) {
    await context.setOffline(disk);
    await tab.goto(disk?pathToFileURL(path.resolve('index.html')).href+'#/pdf-'+id:baseUrl+'/tools/pdf-'+id+'/');
    await tab.getByText('Ready offline',{exact:true}).waitFor();
    requests.length=0;
    await context.setOffline(true);
    await fits();
  }
  async function trace(slope,taps=false) {
    await press('Draw a line');
    await photo.scrollIntoViewIfNeeded();
    const b=await q('.scan-paper').boundingBox();
    const point=d=>({x:b.x+b.width*(.5+d),y:b.y+b.height/2+b.width*d*slope});
    const a=point(-.32),z=point(.32);
    if(taps){
      await tab.touchscreen.tap(a.x,a.y);
      await tab.touchscreen.tap(z.x,z.y);
    }else if(touch){
      const session=await context.newCDPSession(tab);
      const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
      await send('touchStart',[a]);
      for(const d of [-.16,0,.16,.32])await send('touchMove',[point(d)]);
      await tab.waitForTimeout(150);
      await send('touchEnd',[]);
      await session.detach();
    }else{
      await tab.mouse.move(z.x,z.y);await tab.mouse.down();
      await tab.mouse.move(a.x,a.y,{steps:5});await tab.mouse.up();
    }
    await tab.getByRole('button',{name:'Draw a line'}).waitFor();
  }
  // Compare the same printed rule at 25% and 75% of the reopened page.
  async function slope() {
    return photo.evaluate(img=>{
      const c=document.createElement('canvas');
      c.width=600;c.height=800;
      const g=c.getContext('2d');
      g.drawImage(img,0,0,600,800);
      function center(x) {
        const data=g.getImageData(x,375,1,51).data;
        const rows=[];
        for(let y=0;y<51;y++)if(data[4*y]<90)rows.push(y);
        if(!rows.length)throw Error('Missing alignment rule');
        return rows.reduce((a,b)=>a+b)/rows.length;
      }
      return (center(450)-center(150))/300;
    });
  }
  try {
    await open('straighten');
    await setFile(file);await ready(1);await fits();
    if(touch){
      for(const [w,h] of [[320,720],[768,1024],[844,390],[360,800]]){
        await tab.setViewportSize({width:w,height:h});
        await fits();
      }
    }
    const angle = label('Clockwise angle in degrees');
    assert.ok(Math.abs(await slope()-.1)<.005);
    await press('Zoom in');
    assert.ok(await q('.scan-stage').evaluate(el=>el.scrollHeight>el.clientHeight));
    await press('Fit');
    await label('Clockwise angle in degrees').fill('15.1');
    await press('Straighten scans');
    assert.equal(await link.count(),0);
    await angle.fill('0');
    await trace(.1);
    assert.ok(Math.abs(+await angle.inputValue()+5.7)<.3,'deskew the first page');
    assert.match(await photo.evaluate(img=>img.style.transform),/rotate\(-5/);
    await press('Original');
    assert.equal(await photo.evaluate(img=>getComputedStyle(img).transform),'none');
    await press('Original');
    assert.notEqual(await photo.evaluate(img=>getComputedStyle(img).transform),'none');
    await press('Grid');
    assert.equal(await q('.scan-paper').evaluate(el=>el.classList.contains('grid')),false);
    await press('Grid');
    await press('Increase angle');
    await press('Decrease angle');
    await angle.fill('-5.7');
    if(process.env.PDF_SHOTS&&!disk){
      await q('.scan-editor').screenshot({path:path.join(process.env.PDF_SHOTS,'scan-'+width+'.png'),scale:'css'});
    }
    await label('Adjust pages separately').check();
    await press('Next page');await ready(2);
    await press('Reset angle');
    await trace(-.05,touch);
    assert.ok(Math.abs(+await angle.inputValue()-2.9)<.4,'deskew the second page');
    await angle.fill('2.9');
    await press('Previous page');await ready(1);
    assert.equal(await angle.inputValue(),'-5.7');
    await tab.getByRole('button',{name:'Next page'}).evaluate(b=>{b.click();b.click()});
    await ready(3);
    await q('[name=page]').fill('1');await q('[name=page]').press('Enter');
    await ready(1);
    await label('Pages to export').fill('2,1,2');
    await press('Straighten scans');
    await link.waitFor();
    const [download]=await Promise.all([tab.waitForEvent('download'),link.click()]);
    const corrected={...file,buffer:fs.readFileSync(await download.path())};
    const doc=await PDFDocument.load(corrected.buffer);
    assert.equal(doc.getPageCount(),3);
    assert.deepEqual(doc.getPage(0).getSize(),{width:600,height:800});
    await label('Adjust angle').press('ArrowRight');
    assert.equal(await link.count(),0);
    await label('Pages to export').fill('99');
    await press('Straighten scans');
    await q('.pdf-status').filter({hasText:'Choose pages'}).waitFor();
    assert.ok(await photo.isVisible());
    assert.equal(await link.count(),0);
    await press('Clear');
    assert.ok(await photo.isHidden());
    await setFile({...file,buffer:Buffer.from('broken')});
    await q('.scan-hint').filter({hasText:/invalid|PDF/i}).waitFor();
    assert.ok(await photo.isHidden());
    await setFile(file);await ready(1);
    assert.equal(await angle.inputValue(),'0.0');
    await press('Clear');
    check();

    await open('view');
    await setFile(corrected);
    for(const n of [1,2,3]){
      if(n>1)await press('Next page');
      await ready(n);await link.waitFor();
      assert.ok(Math.abs(await slope())<.005,'exported rule must be horizontal');
      const marker=await photo.evaluate(img=>{
        const c=document.createElement('canvas');
        c.width=600;c.height=800;
        const g=c.getContext('2d');
        g.drawImage(img,0,0,600,800);
        const d=g.getImageData(240,600,120,100).data;
        let r=0,b=0;
        for(let i=0;i<d.length;i+=4){
          if(d[i]-d[i+2]>100)r++;
          if(d[i+2]-d[i]>100)b++;
        }
        return r>1000?'red':b>1000?'blue':'missing';
      });
      assert.equal(marker,n===2?'red':'blue');
      assert.equal(await link.getAttribute('download'),'page-'+n+'.png');
      assert.ok(!(await q('.scan-hint').textContent()).includes('Rendering'));
    }
    await q('select[name=dpi]').selectOption('72');
    await link.waitFor();
    assert.equal(await photo.evaluate(img=>img.naturalHeight),800);
    await q('[name=page]').fill('1');await q('[name=page]').press('Enter');
    await ready(1);
    if(touch)for(const width of [320,768,844]){
      await tab.setViewportSize({width,height:width===844?390:760});
      await fits();
    }
    // Force a pending request and clear it before the worker can reply.
    await q('.scan-bar').evaluate(bar=>{
      bar.querySelector('[aria-label="Next page"]').click();
      document.querySelector('.pdf-actions .link').click();
    });
    await setFile(file);await ready(1);
    assert.ok(Math.abs(await slope()-.1)<.005);
    await press('Clear');
    assert.equal(await link.count(),0);
    check();
    console.log(disk?'Disk':'HTTP',touch?'touch':'mouse','passed');
  } finally { await context.close(); }
}

try {
  for(const disk of [false,true])for(const touch of [false,true])await exercise(disk,touch);
} finally { await browser.close();server.close(); }
