// Run after building dist with the development packages from docs/pdf.md.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {startDistServer} from './lib/static-server.mjs';
import {launchEditorBrowser,touchModes} from './lib/editor-browser.mjs';

const dep = createRequire(new URL('./pdf/package.json',import.meta.url));
const {PDFDocument,PDFName,PDFNumber,PDFString,rgb,degrees} = dep('pdf-lib');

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
const browser = await launchEditorBrowser();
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
  const setFile = f=>q('input[type=file]:not([hidden])').setInputFiles(f);
  const ready = n=>tab.getByAltText('Page '+n+' of 3',{exact:true}).waitFor();
  const check = ()=>{assert.deepEqual(errors,[]);assert.deepEqual(requests,[])};
  async function open(id) {
    await context.setOffline(disk);
    const url = disk?pathToFileURL(path.resolve('index.html')).href+'#/pdf-'+id:baseUrl+'/tools/pdf-'+id+'/';
    // Creation finishes in Fill PDF form. A second navigation to the same
    // file hash leaves that document open instead of starting a fresh test.
    if (tab.url()===url) await tab.reload();
    else await tab.goto(url);
    if (process.env.PDF_EXPECT_NO_CANVAS==='1') {
      await q('.pdf-status').filter({hasText:'OffscreenCanvas'}).waitFor();
      assert.ok(await q('input[type=file]:not([hidden])').first().evaluate(el=>el.disabled || !!el.closest('[inert]')));
    } else await tab.getByText('Ready offline',{exact:true}).waitFor();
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
  async function dragCrop(dir,dx,dy,cancel=false) {
    await q('.scan-main').scrollIntoViewIfNeeded();
    const handle = dir ? q('[data-dir='+dir+']') : q('.crop-frame');
    const box = await handle.boundingBox();
    const a = {x:box.x+box.width/2,y:box.y+box.height/2};
    const b = {x:a.x+dx,y:a.y+dy};
    await dragFrom(a,b,cancel);
  }
  async function dragFrom(a,b,cancel=false) {
    if (touch) {
      const session = await context.newCDPSession(tab);
      const send = (type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
      await send('touchStart',[a]);
      await send('touchMove',[b]);
      await tab.waitForTimeout(80);
      await send(cancel?'touchCancel':'touchEnd',[]);
      await session.detach();
    } else {
      await tab.mouse.move(a.x,a.y);
      await tab.mouse.down();
      await tab.mouse.move(b.x,b.y,{steps:4});
      if (cancel) await tab.keyboard.press('Escape');
      await tab.mouse.up();
    }
  }
  async function contact() {
    await open('contact');
    await setFile(file);
    const sequence=q('[name=pages]');
    const grid=q('.order-grid'), sheet=q('.pdf-output img');
    await q('.pdf-actions .primary:enabled').waitFor();
    await fits();
    await grid.scrollIntoViewIfNeeded();
    const center=async i=>{
      const b=await q('.order-sheet').nth(i).boundingBox();
      return {x:b.x+b.width/2,y:b.y+b.height/2};
    };
    await dragFrom(await center(1),await center(0));
    assert.equal(await sequence.inputValue(),'2,1,3');
    await press('Rotate clockwise at position 1');
    await press('Delete at position 3');
    await press('Undo');
    await sequence.fill('1-3,'.repeat(12)+'1');
    assert.ok(await q('.pdf-actions .primary').isDisabled());
    await sequence.fill('2,1,3,1');
    await q('[name=columns]').selectOption('2');
    await press('Make contact sheet');
    await link.waitFor();await fits();
    assert.equal(await link.getAttribute('href'),await sheet.getAttribute('src'));
    const info=()=>sheet.evaluate(async img=>{
      await img.decode();
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=img.naturalWidth;c.height=img.naturalHeight;
      g.drawImage(img,0,0);
      const rgb=(x,y)=>[...g.getImageData(x,y,1,1).data].slice(0,3);
      return {width:c.width,height:c.height,background:rgb(0,0),
        first:rgb(66,200),second:rgb(480,319)};
    });
    const layout=await info();
    assert.deepEqual([layout.width,layout.height],[640,840]);
    assert.ok(layout.first[2]>200 && layout.first[0]<40,'rotated blue marker '+layout.first);
    assert.ok(layout.second[0]>200 && layout.second[2]<40,'red marker '+layout.second);
    await press('100%');await fits();await press('Fit');
    if(process.env.PDF_SHOTS&&!disk) await q('.order-panel').screenshot({
      path:path.join(process.env.PDF_SHOTS,'contact-'+width+'.png'),scale:'css'});
    await q('[name=columns]').selectOption('4');await link.waitFor();
    await q('[name=labels]').selectOption('None');await link.waitFor();
    await q('[name=background]').selectOption('White');await link.waitFor();
    assert.deepEqual((await info()).background,[255,255,255]);
    const [dl]=await Promise.all([tab.waitForEvent('download'),link.click()]);
    const bytes=fs.readFileSync(await dl.path());
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1280,420]);
    await press('Edit pages');
    assert.equal(await link.count(),0);
    assert.equal(await sequence.inputValue(),'2,1,3,1');
    await press('Clear');
    const many=await PDFDocument.create();
    for(let i=0;i<37;i++) many.addPage([300,400]);
    await setFile({...file,buffer:Buffer.from(await many.save())});
    await q('.pdf-actions .primary:enabled').waitFor();
    assert.equal(await q('.order-card').count(),36);
    await sequence.fill('37,1,37');
    await q('.pdf-actions .primary:enabled').waitFor();
    const thumbs=await q('.order-sheet img').evaluateAll(imgs=>imgs.map(img=>img.src));
    assert.ok(thumbs[0] && thumbs[0]===thumbs[2] && thumbs[0]!==thumbs[1]);
    await press('Clear');
    check();
  }
  async function scan() {
    await open('scan');
    const source=await tab.evaluate(()=>{
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=800;c.height=1000;
      g.fillStyle='#6a7583';g.fillRect(0,0,800,1000);
      g.beginPath();g.moveTo(160,100);g.lineTo(640,100);g.lineTo(760,900);g.lineTo(40,900);
      g.fillStyle='white';g.fill();
      g.fillStyle='#183c49';g.font='bold 38px Georgia';g.fillText('Field observations',206,206);
      g.font='22px Arial';g.fillText('Sample record    /    Station 07',206,252);
      g.fillStyle='#8494ab';
      for (const y of [310,360,495,575,660,755]) {
        const x=196-(y-100)*.15;
        g.fillRect(x,y,800-2*x,3);
      }
      g.fillStyle='black';g.fillRect(155,411,490,18);
      g.fillStyle='red';g.fillRect(110,792,65,66);
      return c.toDataURL().split(',')[1];
    });
    const photoFile={name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(source,'base64')};
    const proof=q('img[alt="Corrected scan"]');
    const wait=()=>q('.scan-editor:not([inert]) .scan-side button:enabled').filter({hasText:/View corrected|Edit corners/}).waitFor();
    await setFile([photoFile,photoFile]);
    await photo.waitFor().catch(async err=>{
      throw Error([await q('.pdf-status').textContent(),...errors].join(' '),{cause:err});
    });
    await wait();
    if(touch) {
      assert.ok(await tab.getByRole('button',{name:'Take photo'}).isVisible());
      assert.equal(await q('input[capture]').getAttribute('capture'),'environment');
      for (const [w,h] of [[320,720],[768,1024],[844,390],[360,800]]) {
        await tab.setViewportSize({width:w,height:h});await fits();
      }
    }
    const x=label('X (%)'), y=label('Y (%)');
    const corner=label('Top left corner');
    async function drag(cancel) {
      await q('.scan-main').scrollIntoViewIfNeeded();
      const box=await corner.boundingBox(), b=await photo.boundingBox();
      await dragFrom({x:box.x+box.width/2,y:box.y+box.height/2},
        {x:b.x+b.width*.2,y:b.y+b.height*.1},cancel);
    }
    await drag(true);
    assert.equal(await x.inputValue(),'0');
    const bounds=await photo.boundingBox();
    const tap={position:{x:bounds.width*.15,y:bounds.height*.2}};
    if(touch) await q('.crop-frame').tap(tap);
    else await q('.crop-frame').click(tap);
    assert.ok(Math.abs(+await x.inputValue()-15)<1);
    await press('Reset corners');
    await drag(false);
    assert.ok(Math.abs(+await x.inputValue()-20)<1);
    assert.ok(Math.abs(+await y.inputValue()-10)<1);
    await corner.press('Shift+ArrowRight');
    assert.ok(Math.abs(+await x.inputValue()-21)<1);
    async function position(n,a,b) {
      await tab.getByRole('combobox',{name:'Adjust corner'}).selectOption(String(n));
      for (const [field,value] of [[x,a],[y,b]]) {
        await field.fill(String(value));await field.blur();
      }
    }
    await position(0,20,10);
    await position(1,80,10);
    await position(2,95,90);
    await position(3,5,90);
    await wait();await fits();
    if(process.env.PDF_SHOTS&&!disk) await q('.scan-editor').screenshot({
      path:path.join(process.env.PDF_SHOTS,'scan-'+width+'.png'),scale:'css'});
    await position(0,96,10);
    assert.equal(+await x.inputValue(),20,'crossed edge accepted');
    // In this trapezoid the stripe at 40% of source height should land at 50%.
    const inspect=async(img,data)=>{
      const p=data?await createImageBitmap(new Blob([Uint8Array.from(atob(data),s=>s.charCodeAt(0))],{type:'image/jpeg'})):img;
      if (!data) await p.decode();
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=c.height=100;g.drawImage(p,0,0,100,100);
      const pixel=(x,y)=>g.getImageData(x,y,1,1).data[0];
      return [pixel(50,50),pixel(50,40),pixel(5,5)];
    };
    const checkWarp=values=>assert.ok(values[0]<50 && values[1]>225 && values[2]>225,'incorrect perspective '+values);
    checkWarp(await proof.evaluate(inspect));
    await press('View corrected');
    await q('img[alt="Corrected photo"]').waitFor();
    if(process.env.PDF_SHOTS&&!disk) {
      await photo.evaluate(img=>img.decode());
      await q('.scan-editor').screenshot({path:path.join(process.env.PDF_SHOTS,'corrected-'+width+'.png'),scale:'css'});
    }
    await press('Zoom in');await press('Fit');
    await press('Edit corners');
    // Cancel before the worker can reply, even on fast machines.
    const cancelJob=button=>button.evaluate(el=>{
      el.click();
      [...el.closest('.pdf-live').querySelectorAll('button')].find(b=>b.textContent==='Cancel').click();
    });
    await cancelJob(label('Next photo'));
    await q('.scan-editor:not([hidden])').waitFor({timeout:5000});
    await wait();
    assert.equal(await x.inputValue(),'20','Cancel lost the edited photo');
    assert.ok(await label('Previous photo').isDisabled());
    await press('Next photo');await wait();
    assert.equal(await x.inputValue(),'0');
    await press('Rotate result');await wait();
    await press('Earlier');await wait();
    await press('Next photo');await wait();
    assert.equal(await x.inputValue(),'20');
    await q('[name=paper]').selectOption('Letter');
    await cancelJob(q('.pdf-actions .primary'));
    assert.equal(await x.inputValue(),'20');
    assert.equal(await q('[name=paper]').inputValue(),'Letter');
    await press('Build PDF');await link.waitFor();
    const [dl]=await Promise.all([tab.waitForEvent('download'),link.click()]);
    const pdf=await PDFDocument.load(fs.readFileSync(await dl.path()));
    assert.deepEqual(pdf.getPages().map(p=>[p.getWidth(),p.getHeight()]),[[792,612],[612,792]]);
    const images=pdf.getPage(1).node.Resources().lookup(PDFName.of('XObject'));
    const jpg=images.lookup(images.keys()[0]);
    assert.equal(jpg.dict.get(PDFName.of('Width')).asNumber(),720);
    checkWarp(await proof.evaluate(inspect,Buffer.from(jpg.getContents()).toString('base64')));
    await press('Reset corners');
    assert.equal(await link.count(),0);
    await press('Remove');await wait();
    assert.ok(await label('Next photo').isDisabled());
    await press('Clear');
    assert.ok(await photo.isHidden());
    await setFile({...photoFile,buffer:Buffer.from('not an image')});
    await q('.pdf-status').filter({hasText:'Choose a JPEG'}).waitFor();
    assert.ok(await q('.pdf-actions .primary').isDisabled());
    await press('Remove');
    await setFile(photoFile);await wait();
    assert.equal(await x.inputValue(),'0');
    await press('Clear');
    const largeHeader=Buffer.from(photoFile.buffer);
    largeHeader.writeUInt32BE(20000,16);
    await setFile({...photoFile,buffer:largeHeader});
    await q('.pdf-status').filter({hasText:'16 megapixels'}).waitFor();
    await press('Remove');
    if (!disk) {
      const [jpeg,webp]=await tab.evaluate(()=>{
        const c=document.createElement('canvas');
        c.width=4032;c.height=3024;
        c.getContext('2d').fillRect(200,200,2800,400);
        const first=c.toDataURL('image/jpeg').split(',')[1];
        c.width=300;c.height=400;
        return [first,c.toDataURL('image/webp').split(',')[1]];
      });
      const shot={name:'photo.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpeg,'base64')};
      if (touch) {
        const [chooser]=await Promise.all([tab.waitForEvent('filechooser'),press('Take photo')]);
        await chooser.setFiles(shot);
      } else await setFile(shot);
      await wait();
      assert.ok(await photo.evaluate(img=>img.naturalWidth<=1500));
      await position(0,10,10);
      await setFile({name:'second.webp',mimeType:'image/webp',buffer:Buffer.from(webp,'base64')});
      await wait();
      await press('Build PDF');await link.waitFor({timeout:20000});
      const [output]=await Promise.all([tab.waitForEvent('download'),link.click()]);
      const saved=await PDFDocument.load(fs.readFileSync(await output.path()));
      const widths=saved.getPages().map(page=>{
        const entries=page.node.Resources().lookup(PDFName.of('XObject'));
        return entries.lookup(entries.keys()[0]).dict.get(PDFName.of('Width')).asNumber();
      });
      assert.deepEqual(widths,[4032,300],'sample preview replaced source resolution');
      await press('Clear');
    }
    check();
  }
  async function sheets() {
    const src=await PDFDocument.create();
    for (let n=1;n<=7;n++) {
      const p=src.addPage([600,800]);
      p.drawText('Proof '+n,{x:220,y:395,size:42,color:rgb(.14,.32,.65)});
      p.drawRectangle({x:54,y:54,width:492,height:692,borderWidth:3,borderColor:rgb(.14,.32,.65)});
      if (n===3) {
        p.setCropBox(20,30,560,740);
        p.setRotation(degrees(90));
      }
    }
    const sample={...file,buffer:Buffer.from(await src.save())};
    const field=name=>q('[name='+name+']');
    async function side(n,count,order) {
      await tab.getByAltText('Page '+n+' of '+count,{exact:true}).waitFor();
      assert.deepEqual(await q('.note-layer span').allTextContents(),order.map(String));
      await fits();
    }
    async function start(id) {
      await open(id);
      await setFile(sample);
      await photo.waitFor();
    }
    async function verify(size,orders,cols,rows) {
      await q('.pdf-actions .primary').click();
      await link.waitFor();
      const [dl]=await Promise.all([tab.waitForEvent('download'),link.click()]);
      const {getDocument}=await import('./pdf/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
      const doc=await getDocument({data:new Uint8Array(fs.readFileSync(await dl.path())),
        useWasm:false,useSystemFonts:true,verbosity:0}).promise;
      try {
        assert.equal(doc.numPages,orders.length);
        for(const [i,order] of orders.entries()) {
          const page=await doc.getPage(i+1);
          const view=page.getViewport({scale:1});
          assert.deepEqual([view.width,view.height].map(Math.round),size);
          const slots=Array(cols*rows).fill('Blank');
          const {items}=await page.getTextContent();
          for(const item of items.filter(item=>item.str.trim())) {
            assert.match(item.str,/^Proof [1-7]$/);
            const [x,y]=view.convertToViewportPoint(item.transform[4],item.transform[5]);
            const index=Math.floor(y*rows/view.height)*cols+Math.floor(x*cols/view.width);
            assert.equal(slots[index],'Blank');
            slots[index]=+item.str.slice(-1);
            if (cols===2 && slots[index]===1) {
              const scale=(view.width/2-2*18)/600;
              assert.ok(Math.abs(item.transform[0]-42*scale)<.01,'incorrect booklet margin');
            }
            if (slots[index]===3) assert.ok(Math.abs(item.transform[1])>1,'source rotation lost');
          }
          assert.deepEqual(slots,order);
        }
      } finally { await doc.loadingTask.destroy(); }
      check();
    }
    await start('booklet');
    await side(1,4,['Blank',1]);
    await press('Show back');await side(2,4,[2,7]);
    await field('margin').selectOption('18');
    await side(2,4,[2,7]);
    assert.equal(await q('.note-layer > div > div').count(),2);
    if(process.env.PDF_SHOTS && !disk) await q('.scan-editor').screenshot({
      path:path.join(process.env.PDF_SHOTS,'sheets-'+width+'.png'),scale:'css'});
    await press('Hide guides');
    assert.ok(await q('.note-layer').isHidden());
    await press('Show front');await side(1,4,['Blank',1]);
    await press('Zoom in');await press('Fit');
    await verify([842,595],[['Blank',1],[2,7],[6,3],[4,5]],2,1);
    await field('paper').selectOption('Letter');
    await side(1,4,['Blank',1]);
    assert.equal(await link.count(),0);
    await start('nup');
    await field('layout').selectOption('4');
    await side(1,2,[1,2,3,4]);
    await press('Next page');await side(2,2,[5,6,7,'Blank']);
    await field('layout').selectOption('9');
    const nine=[1,2,3,4,5,6,7,'Blank','Blank'];
    await side(1,1,nine);
    if(touch) for (const [width,height] of [[320,720],[768,1024],[844,390],[360,800]]) {
      await tab.setViewportSize({width,height});
      await fits();
    }
    await verify([595,842],[nine],3,3);
    await start('resize');
    await field('paper').selectOption('Letter');
    await side(1,7,[1]);
    await field('orientation').selectOption('Landscape');
    await side(1,7,[1]);
    await verify([792,612],[[1],[2],[3],[4],[5],[6],[7]],1,1);
    await press('Clear');
    assert.ok(await photo.isHidden());
    check();
  }
  async function marks() {
    const source = await PDFDocument.load(file.buffer);
    source.getPage(1).setCropBox(30,50,500,700);
    source.getPage(1).setRotation(degrees(90));
    source.getPage(2).node.set(PDFName.of('UserUnit'),PDFNumber.of(2));
    const sample = {...file,buffer:Buffer.from(await source.save())};
    const mark = key=>q('[data-mark='+key+']');
    const field = name=>q('[name='+name+']');
    async function start(id) {
      await open(id);
      await setFile(sample);
      await ready(1);
      await fits();
    }
    async function drag(key,x,y,cancel=false) {
      await q('.scan-main').scrollIntoViewIfNeeded();
      const box = await mark(key).boundingBox();
      const page = await photo.boundingBox();
      await dragFrom({x:box.x+box.width/2,y:box.y+box.height/2},
        {x:page.x+x*page.width,y:page.y+y*page.height},cancel);
      const actual = await mark(key).boundingBox();
      return [(actual.x+actual.width/2-page.x)/page.width,(actual.y+actual.height/2-page.y)/page.height];
    }
    function near(actual,expected,tol=.012) {
      assert.ok(Math.abs(actual-expected)<tol,actual+' should be near '+expected);
    }
    async function readMarks() {
      await q('.pdf-actions .primary').click();
      await link.waitFor();
      const [dl] = await Promise.all([tab.waitForEvent('download'),link.click()]);
      const {getDocument} = await import('./pdf/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
      const pdf = await getDocument({data:new Uint8Array(fs.readFileSync(await dl.path())),
        useSystemFonts:true,useWasm:false,verbosity:0}).promise;
      const items = [];
      try {
        assert.equal(pdf.numPages,3);
        for (let n=1;n<=3;n++) {
          const page = await pdf.getPage(n);
          const view = page.getViewport({scale:1});
          const {items:rows} = await page.getTextContent();
          assert.ok(rows.some(row=>row.str.includes('Sample')),'original text retained');
          items.push(rows.filter(r=>r.str.trim()).map(r=>{
            const [a,b,,,x,y] = r.transform;
            const [u,v] = view.convertToViewportPoint(x,y);
            const [p,q] = view.convertToViewportPoint(x+a,y+b);
            const pt = Math.hypot(p-u,q-v);
            const half = r.width*view.userUnit/(2*pt);
            return {text:r.str,x:(u+(p-u)*half+(q-v)*.32)/view.width,
              y:(v+(q-v)*half-(p-u)*.32)/view.height,pt,angle:Math.atan2(v-q,p-u)*180/Math.PI};
          }));
        }
      } finally { await pdf.loadingTask.destroy(); }
      await fits();
      check();
      return items;
    }

    await start('watermark');
    await field('pages').fill('0');
    await press('Add watermark');
    assert.ok(await mark('label').isHidden());
    assert.equal(await link.count(),0);
    await field('pages').fill('1-3');
    await field('angle').fill('20');
    await field('label').fill('REVIEW');
    await field('opacity').press('ArrowRight');
    assert.equal(await q('output').textContent(),'31%');
    if (touch) for (const [width,height] of [[320,720],[768,1024],[844,390],[360,800]]) {
      await tab.setViewportSize({width,height});
      await fits();
    }
    near((await drag('label',.45,.67,true))[1],.5);
    const [x,y] = await drag('label',.45,.67);
    near(x,.45); near(y,.67);
    if (process.env.PDF_SHOTS && !disk) await q('.scan-editor').screenshot({
      path:path.join(process.env.PDF_SHOTS,'marks-'+width+'.png'),scale:'css'});
    await press('Hide guides');
    await press('Next page');await ready(2);
    await press('Zoom in');await press('Fit');
    for (const rows of await readMarks()) {
      const ink = rows.find(r=>r.text==='REVIEW');
      near(ink.angle,20); near(ink.pt,64); near(ink.x,x); near(ink.y,y);
    }
    await press('Reset position');
    assert.equal(await link.count(),0);
    // A tall accent must fit even at the top edge of the cropped, rotated page.
    await field('label').fill('ÉTÉ');
    await field('angle').fill('0');
    await field('pages').fill('2');
    const [,top] = await drag('label',.5,.01);
    near(top,.625*64/500);
    const edge = (await readMarks())[1].find(r=>r.text==='ÉTÉ');
    near(edge.y,top);
    assert.ok(edge.y*500 + (.32-.931)*edge.pt >= 0,'accent extends beyond visible page');
    await field('label').fill('');
    assert.equal(await link.count(),0);
    await setFile(sample);await ready(1);
    assert.equal(await field('label').inputValue(),'DRAFT');
    check();

    await start('number');
    await field('start').fill('8');
    await field('pages').fill('3-2,2');
    assert.ok(await mark('number').isHidden());
    await press('Next page');await ready(2);
    assert.equal(await mark('number').textContent(),'9');
    await field('place').selectOption('Top');
    near((await drag('number',.68,.7))[0],.68);
    await mark('number').press('Shift+ArrowRight');
    assert.equal(await field('place').inputValue(),'Custom');
    await press('Next page');await ready(3);
    assert.equal(await mark('number').textContent(),'8');
    const numbers = await readMarks();
    assert.ok(!numbers[0].some(r=>/^\d+$/.test(r.text)));
    for (const n of [1,2]) {
      const row = numbers[n].at(-1);
      assert.equal(row.text,String(10-n));
      near(row.x,.68+10/700); near(row.y,.7); near(row.pt,12);
      near(row.angle,0);
    }
    await press('Reset position');
    assert.equal(await field('place').inputValue(),'Top');
    await drag('number',.5,.5);
    await field('place').selectOption('Bottom');
    assert.equal(await field('place').inputValue(),'Bottom');
    await start('headers');
    await field('header').fill('Workshop report');
    await field('footer').fill('Revision B');
    await field('place').selectOption('Right');
    near((await drag('header',.35,.18))[0],.35);
    for (const page of await readMarks()) {
      const head = page.find(r=>r.text==='Workshop report');
      const foot = page.find(r=>r.text==='Revision B');
      near(head.x,.35); near(head.y,.18);
      assert.ok(foot.x>.85 && foot.y>.9);
    }
    await field('header').fill('W'.repeat(160));
    const box = await mark('header').boundingBox(), paper = await photo.boundingBox();
    assert.ok(box.width<paper.width && box.x>=paper.x && box.x+box.width<=paper.x+paper.width,
      JSON.stringify({box,paper}));
    await press('Clear');
    assert.ok(await photo.isHidden());
    check();
  }
  async function createForm() {
    await open('fillable');
    const source = await PDFDocument.create();
    const p = source.addPage([600,800]);
    const blue = rgb(.12,.23,.5);
    p.drawText('Workshop registration',{x:50,y:725,size:30,color:blue});
    p.drawLine({start:{x:50,y:695},end:{x:540,y:695},color:blue,thickness:2});
    const caption = (s,y,x=50)=>p.drawText(s,{x,y,size:18});
    caption('Full name',625);
    caption('Preferred session',490);
    caption('Send reminders',340,100);
    caption('Notes',245);
    const second = source.addPage([600,800]);
    second.setCropBox(30,50,500,700);
    second.setRotation(degrees(90));
    const original = source.getForm().createTextField('Reference');
    original.setText('Sample');
    original.addToPage(source.addPage([600,800]),{x:50,y:500,width:200,height:30});
    const sample = {...file,buffer:Buffer.from(await source.save())};
    await setFile(sample);await ready(1);
    const save = ()=>press('Create form');
    const name = label('Field name');
    const active = q('.form-design [data-index]:has(span)');
    const number = async key=>Number(await label(key).inputValue());
    async function drag(el,dx,dy,cancel=false) {
      await q('.scan-main').scrollIntoViewIfNeeded();
      const b = await el.boundingBox();
      const x=b.x+b.width/2,y=b.y+b.height/2;
      await dragFrom({x,y},{x:x+dx,y:y+dy},cancel);
    }
    async function position(x,y,w,h) {
      for(const [key,v] of Object.entries({Left:x,Top:y,Width:w,Height:h})) {
        await label(key).fill(String(v));await label(key).blur();
      }
    }
    await save();assert.equal(await link.count(),0);
    await press('Add text');await name.fill('Full name');
    await label('Required').check();
    if (touch) for(const [w,h] of [[320,720],[768,1024],[844,390],[360,800]]) {
      await tab.setViewportSize({width:w,height:h});await fits();
    }
    await drag(active,22,20,true);
    assert.equal(await number('Left'),72);
    await drag(active,22,20);
    assert.ok(await number('Left')>72 && await number('Top')>120);
    await drag(q('[data-dir=se]'),20,16);
    assert.ok(await number('Width')>270 && await number('Height')>30);
    await position(50,195,450,48);
    await press('Add dropdown');await name.fill('Session');
    await label('Choices, one per line').fill('Morning\nAfternoon');
    await position(50,330,310,42);
    await press('Add checkbox');await name.fill('Reminders');
    await position(50,440,30,30);
    await drag(active,18,12);
    assert.ok(await number('Left')>50 && await number('Top')>440,
      'move checkbox '+await number('Left')+', '+await number('Top')+' width '+await number('Width'));
    await position(50,440,30,30);
    await press('Add multiline');await name.fill('Notes');
    await position(50,580,460,120);
    await fits();
    if (process.env.PDF_SHOTS&&!disk) {
      await q('.scan-editor').screenshot({path:path.join(process.env.PDF_SHOTS,'create-'+width+'.png'),scale:'css'});
    }
    await press('Test form');
    await label('Full name').fill('Preview only');
    await label('Session').selectOption('Afternoon');
    await label('Reminders').check();
    await label('Notes').fill('First line\nSecond line');
    await press('Next page');await ready(2);
    await press('Previous page');await ready(1);
    assert.equal(await label('Full name').inputValue(),'Preview only');
    assert.ok(await label('Reminders').isChecked());
    await press('Edit fields');await press('Next page');await ready(2);
    await press('Add text');await name.fill('Full name');
    await save();assert.equal(await link.count(),0);
    await name.fill('Reference');
    await save();
    await q('.pdf-status').filter({hasText:'unique'}).waitFor();
    await name.fill('City');
    await position(125,175,260,40);
    await press('Zoom in');await press('Fit');
    await save();await link.waitFor();
    const [download] = await Promise.all([tab.waitForEvent('download'),link.click()]);
    const buffer = fs.readFileSync(await download.path());
    const doc = await PDFDocument.load(buffer), form = doc.getForm();
    assert.equal(form.getFields().length,6);
    assert.equal(form.getTextField('Reference').getText(),'Sample');
    assert.ok(form.getTextField('Full name').isRequired());
    assert.ok(!form.getTextField('Full name').getText());
    assert.ok(form.getTextField('Notes').isMultiline());
    assert.ok(!form.getTextField('Notes').getText());
    assert.deepEqual(form.getDropdown('Session').getOptions(),['Morning','Afternoon']);
    assert.deepEqual(form.getDropdown('Session').getSelected(),[]);
    assert.ok(!form.getCheckBox('Reminders').isChecked());
    await press('Delete field');assert.equal(await link.count(),0);
    await press('Clear');await setFile(sample);await ready(1);
    assert.equal(await active.count(),0);
    check();
    await open('fill');
    await setFile({...file,buffer});await ready(1);
    await label('Full name').fill('Alex');
    await label('Session').selectOption('Morning');
    await label('Reminders').check();
    await label('Notes').fill('Sample');
    await press('Next page');await ready(2);
    const paper = await photo.boundingBox(), city = await label('City').boundingBox();
    assert.ok(Math.abs((city.x-paper.x)/paper.width-125/700)<.002);
    assert.ok(Math.abs((city.y-paper.y)/paper.height-175/500)<.002);
    assert.ok(Math.abs(city.width/paper.width-260/700)<.002);
    await label('City').fill('Demo');
    await press('Fill fields');await link.waitFor();
    check();
  }
  async function fill() {
    await open('fill');
    const source = await PDFDocument.create();
    const form = source.getForm();
    const p = source.addPage([600,800]), second = source.addPage([600,800]);
    second.setCropBox(30,50,500,700);
    second.setRotation(degrees(90));
    source.addPage([600,800]);
    const blue = rgb(.12,.23,.5);
    p.drawText('Workshop registration',{x:50,y:715,size:32,color:blue});
    p.drawLine({start:{x:50,y:685},end:{x:540,y:685},color:blue,thickness:2});
    const caption = (s,y,x=50)=>p.drawText(s,{x,y,size:18});
    const box = y=>({x:50,y,width:480,height:42});
    caption('Full name',635);
    const name = form.createTextField('Full name');
    name.enableRequired();name.setMaxLength(40);
    name.addToPage(p,box(580));
    name.addToPage(second,{x:90,y:525,width:280,height:36});
    caption('Session',530);
    const session = form.createDropdown('Session');
    session.acroField.setOptions([['AM','Morning'],['PM','Afternoon']].map(([key,label])=>
      ({value:PDFString.of(key),display:PDFString.of(label)})));
    session.select('Morning');session.addToPage(p,box(475));
    session.acroField.dict.set(PDFName.of('V'),PDFString.of('AM'));
    caption('Attendance',420);
    const attendance = form.createRadioGroup('Attendance');
    attendance.addOptionToPage('Online',p,{x:50,y:365,width:30,height:30});
    attendance.addOptionToPage('In person',p,{x:260,y:365,width:30,height:30});
    caption('Online',372,95);caption('In person',372,305);
    form.createCheckBox('Send reminders').addToPage(p,{x:50,y:285,width:30,height:30});
    caption('Send reminders',292,95);
    caption('Notes',230);
    const notes = form.createTextField('Notes');
    notes.enableMultiline();notes.addToPage(p,{...box(110),height:105});
    const locked = form.createTextField('Reference');
    locked.setText('Demo');locked.enableReadOnly();locked.addToPage(second,{x:90,y:440,width:280,height:36});
    const choices = form.createOptionList('Materials');
    choices.addOptions(['Book','Slides','Video']);choices.enableMultiselect();
    choices.addToPage(second,{x:90,y:170,width:280,height:150});
    const sample = {...file,buffer:Buffer.from(await source.save())};
    await setFile(sample);await ready(1);
    const onPage = name=>q('.form-fields').getByLabel(name,{exact:true});
    const side = name=>label('Field list · '+name);
    const click = async el=>touch?el.tap():el.click();
    const save = ()=>press('Fill fields');
    if (touch) for(const [w,h] of [[320,720],[768,1024],[844,390],[360,800]]) {
      await tab.setViewportSize({width:w,height:h});await fits();
    }
    await click(onPage('Full name'));
    await tab.keyboard.type('Alex Morgan');
    assert.equal(await side('Full name').inputValue(),'Alex Morgan');
    await press('Next field');
    assert.ok(await side('Session').evaluate(el=>el===document.activeElement));
    await press('Previous field');
    assert.ok(await side('Full name').evaluate(el=>el===document.activeElement));
    assert.equal(await onPage('Session').inputValue(),'AM');
    await side('Session').selectOption({label:'Afternoon'});
    assert.equal(await onPage('Session').inputValue(),'PM');
    await click(onPage('Attendance · Online'));
    await click(side('Attendance · In person'));
    assert.ok(!await onPage('Attendance · Online').isChecked());
    assert.ok(await onPage('Attendance · In person').isChecked());
    await click(onPage('Send reminders'));
    assert.ok(await side('Send reminders').isChecked());
    await side('Notes').fill('Bring a notebook.\nArrive early.');
    await side('Notes').blur();
    await fits();
    if (process.env.PDF_SHOTS&&!disk) {
      await q('.scan-editor').screenshot({path:path.join(process.env.PDF_SHOTS,'fill-'+width+'.png'),scale:'css'});
    }
    await press('Zoom in');
    await click(onPage('Full name'));await onPage('Full name').fill('Alex Taylor');
    await press('Fit');
    await press('Next page');await ready(2);
    assert.equal(await onPage('Full name').inputValue(),'Alex Taylor');
    assert.ok(await onPage('Reference').isDisabled());
    assert.ok(await side('Reference').isDisabled());
    const r = await onPage('Full name').boundingBox(), b = await photo.boundingBox();
    assert.ok(Math.abs((r.x-b.x)/b.width-475/700)<.01 && Math.abs((r.y-b.y)/b.height-60/500)<.01);
    await side('Materials').selectOption(['Book','Video']);
    await press('Next page');await ready(3);
    assert.match(await q('.scan-hint').textContent(),/No supported fields/);
    await save();await link.waitFor();
    const [download] = await Promise.all([tab.waitForEvent('download'),link.click()]);
    const filled = fs.readFileSync(await download.path());
    const pdf = await PDFDocument.load(filled);
    const saved = pdf.getForm();
    assert.equal(saved.getTextField('Full name').getText(),'Alex Taylor');
    assert.equal(saved.getTextField('Reference').getText(),'Demo');
    assert.equal(saved.getTextField('Notes').getText(),'Bring a notebook.\nArrive early.');
    assert.ok(saved.getCheckBox('Send reminders').isChecked());
    assert.equal(saved.getRadioGroup('Attendance').getSelected(),'In person');
    assert.deepEqual(saved.getDropdown('Session').getSelected(),['PM']);
    assert.deepEqual(saved.getOptionList('Materials').getSelected(),['Book','Video']);
    const json = q('[name=json]');
    await click(q('summary'));
    await json.fill('{');
    assert.equal(await link.count(),0);
    await json.fill('{"Reference":"overwritten"}');
    await save();
    await q('.pdf-status').filter({hasText:'read-only'}).waitFor();
    await press('Reset changes');
    await press('Previous page');await ready(2);
    assert.equal(await onPage('Full name').inputValue(),'');
    await setFile({...file,buffer:filled});await ready(1);
    assert.equal(await onPage('Full name').inputValue(),'Alex Taylor');
    assert.equal(await onPage('Session').evaluate(el=>el.selectedOptions[0].text),'Afternoon');
    await click(onPage('Send reminders'));
    assert.ok(!await side('Send reminders').isChecked());
    await press('Clear');await setFile(file);await ready(1);
    assert.equal(await json.inputValue(),'');
    assert.ok(await q('.scan-hint').filter({hasText:'No supported fields'}).isVisible());
    check();
  }
  async function annotate() {
    await open('annotate');
    const source = await PDFDocument.create();
    for (const angle of [0,90,270]) {
      const page = source.addPage([600,800]);
      if (angle) page.setCropBox(30,50,500,700);
      page.setRotation(degrees(angle));
      page.drawText('Project review',{x:55,y:705,size:30});
      page.drawText('Confirm delivery dates before launch.',{x:55,y:590,size:20});
      for (let y=510;y>120;y-=55) page.drawLine({start:{x:55,y},end:{x:520,y},color:rgb(.75,.75,.75)});
    }
    const sample = {...file,buffer:Buffer.from(await source.save())};
    await setFile(sample);await ready(1);
    const field = q('[name=label]'), list = label('Annotations on this page');
    const save = ()=>press('Save annotations');
    if (touch) for (const [w,h] of [[320,720],[768,1024],[844,390],[360,800]]) {
      await tab.setViewportSize({width:w,height:h});await fits();
    }
    async function draw(a,b,x,y,cancel=false) {
      await q('.scan-main').scrollIntoViewIfNeeded();
      const r = await photo.boundingBox();
      const point = (u,v)=>({x:r.x+u*r.width,y:r.y+v*r.height});
      await dragFrom(point(a,b),point(x,y),cancel);
    }
    await save();
    assert.equal(await link.count(),0);
    await q('.scan-main').scrollIntoViewIfNeeded();
    const paper = await photo.boundingBox();
    const x = paper.x+paper.width*.5, y = paper.y+paper.height*.5;
    if(touch) await tab.touchscreen.tap(x,y);
    else await tab.mouse.click(x,y);
    assert.ok(await field.evaluate(el=>document.activeElement===el),'focus text after choosing location');
    await field.fill('Temporary note');
    await press('New text box');
    await field.fill('Second note');
    assert.equal(await list.locator('option').count(),3);
    await list.selectOption('0');
    assert.equal(await field.inputValue(),'Temporary note');
    await press('Clear');await setFile(sample);await ready(1);
    for (const n of [1,2,3]) {
      if (n>1) { await press('Next page'); await ready(n); await press('Text'); }
      await field.fill('Check milestones');
      await draw(.16,.22,.39,.46);
      await draw(.39,.46,.6,.6,true);
      await press('Highlight');
      await draw(.7,.27,.08,.235);
      await press('Pen');
      await draw(.18,.65,.33,.51);
      await press('Delete');await press('Undo');
      assert.equal(await list.locator('option').count(),4);
      await press('Preview');
      if (n===1 && process.env.PDF_SHOTS&&!disk) {
        await q('.scan-editor').screenshot({path:path.join(process.env.PDF_SHOTS,'annotate-'+width+'.png'),scale:'css'});
      }
    }
    await press('Previous page');await ready(2);
    await press('Undo page 3');await ready(3);
    assert.equal(await list.locator('option').count(),3);
    await press('Pen');await draw(.18,.65,.33,.51);
    await save();await link.waitFor();
    const [download] = await Promise.all([tab.waitForEvent('download'),link.click()]);
    const buffer = fs.readFileSync(await download.path());
    const {getDocument} = await import('./pdf/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
    const pdf = await getDocument({data:new Uint8Array(buffer),useWasm:false,useSystemFonts:true,verbosity:0}).promise;
    try {
      for (const n of [1,2,3]) {
        const p = await pdf.getPage(n);
        const annotations = await p.getAnnotations();
        assert.deepEqual(annotations.map(a=>a.subtype),['FreeText','Highlight','Ink']);
        assert.equal(annotations[0].contentsObj.str,'Check milestones');
        assert.ok((await p.getTextContent()).items.some(item=>item.str.includes('Project review')));
      }
    } finally { await pdf.loadingTask.destroy(); }
    await press('Delete');
    assert.equal(await link.count(),0);
    await press('Clear');await setFile(sample);await ready(1);
    assert.equal(await list.locator('option').count(),1);
    check();
    await open('view');
    await setFile({...file,buffer});
    for (const n of [1,2,3]) {
      if(n>1)await press('Next page');
      await ready(n);await link.waitFor();
      const counts = await photo.evaluate(img=>{
        const c=document.createElement('canvas');
        c.width=c.height=800;
        const g=c.getContext('2d');
        g.drawImage(img,0,0,800,800);
        const data=g.getImageData(0,0,800,800).data;
        let blue=0,yellow=0,red=0;
        for(let i=0;i<data.length;i+=4) {
          const x=i/4%800/800,y=Math.floor(i/3200)/800;
          const r=data[i],b=data[i+2],v=data[i+1];
          if (b-r>65 && x>.31 && y>.42 && y<.54) blue++;
          if (v-b>55 && x>.1 && x<.68 && y>.23 && y<.28) yellow++;
          if (r-v>95 && x>.17 && x<.34 && y>.5 && y<.66) red++;
        }
        return {blue,yellow,red};
      });
      assert.ok(counts.blue>50 && counts.yellow>500 && counts.red>70,'page '+n+' '+JSON.stringify(counts));
    }
    check();
  }
  async function sign() {
    await open('sign');
    const source = await PDFDocument.create();
    for (const angle of [0,90,270]) {
      const page = source.addPage([600,800]);
      page.setRotation(degrees(angle));
      if (angle) page.setCropBox(30,50,500,700);
      page.drawText('Sample agreement',{x:75,y:660,size:26,color:rgb(.5,.08,0)});
      page.drawLine({start:{x:55,y:120},end:{x:540,y:120},thickness:1});
    }
    await setFile({...file,buffer:Buffer.from(await source.save())});
    await ready(1);
    const mark = q('.sign-mark'), name = q('[name=signer]');
    await press('Add signature');
    assert.equal(await link.count(),0);
    await name.fill('Alex Morgan');
    await mark.waitFor();
    if (touch) for(const [w,h] of [[320,720],[768,1024],[844,390],[360,800]]) {
      await tab.setViewportSize({width:w,height:h});
      await fits();
    }
    // Let ResizeObserver settle after landscape emulation. Read both rects
    // in one frame so they cannot come from different viewport sizes.
    const box = ()=>mark.evaluate(async el=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const p = el.parentElement.querySelector('img').getBoundingClientRect();
      const m = el.getBoundingClientRect();
      return [(m.x-p.x)/p.width,(m.y-p.y)/p.height,m.width/p.width,m.height/p.height];
    });
    async function drag(el,dx,dy,cancel=false) {
      await el.scrollIntoViewIfNeeded();
      const b = await el.boundingBox();
      const x = b.x+b.width/2, y = b.y+b.height/2;
      await dragFrom({x,y},{x:x+dx,y:y+dy},cancel);
    }
    const start = await box();
    await drag(mark,25,-22,true);
    assert.deepEqual(await box(),start);
    await drag(mark,25,-22);
    const moved = await box();
    assert.ok(moved[0]>start[0] && moved[1]<start[1],'move signature');
    await drag(q('[data-dir=se]'),30,10);
    const sized = await box();
    assert.ok(sized[2]>moved[2] && sized[3]>moved[3],'enlarge signature');
    await mark.press('ArrowRight');
    assert.ok((await box())[0]>sized[0]);
    await mark.blur();
    await fits();
    if (process.env.PDF_SHOTS&&!disk) {
      await q('.scan-editor').screenshot({path:path.join(process.env.PDF_SHOTS,'sign-'+width+'.png'),scale:'css'});
    }
    await press('Preview');
    assert.ok(await q('[data-dir=se]').isHidden());
    await press('Zoom in');await press('Fit');
    await press('Edit position');
    const wanted = [await box()];
    for (const n of [2,3]) {
      await press('Next page');await ready(n);
      assert.ok(await mark.isHidden());
      await press('Place on this page');
      await drag(mark,28,-26);
      wanted.push(await box());
    }
    async function save() {
      await press('Add signature');await link.waitFor();
      const [download] = await Promise.all([tab.waitForEvent('download'),link.click()]);
      return fs.readFileSync(await download.path());
    }
    const typed = await save();
    await press('Draw');
    assert.equal(await link.count(),0);
    const pad = q('.sign-pad');
    await pad.scrollIntoViewIfNeeded();
    const b = await pad.boundingBox();
    const point = (x,y)=>({x:b.x+b.width*x,y:b.y+b.height*y});
    await dragFrom(point(.1,.75),point(.82,.25));
    assert.ok(await mark.isVisible());
    await press('Remove from this page');
    const drawn = await save();
    await press('Clear drawing');
    assert.equal(await link.count(),0);
    await press('Clear');
    await setFile(file);await ready(1);
    assert.equal(await name.inputValue(),'');
    assert.ok(await mark.isHidden());
    check();
    await open('view');
    for (const buffer of [typed,drawn]) {
      await setFile({...file,buffer});
      for (const n of [1,2,3]) {
        if (n>1) await press('Next page');
        await ready(n);await link.waitFor();
        const [x,y,w,h] = wanted[n-1];
        const count = await photo.evaluate((img,[x,y,w,h])=>{
          const c=document.createElement('canvas');
          c.width=800;c.height=800;
          const g=c.getContext('2d');
          g.drawImage(img,0,0,800,800);
          const data=g.getImageData(0,0,800,800).data;
          let inside=0,outside=0;
          // Sample the solid navy ink, excluding subpixel text smoothing.
          for(let i=0;i<data.length;i+=4) if(Math.abs(data[i]-21)<12 && Math.abs(data[i+1]-46)<12 && Math.abs(data[i+2]-104)<12) {
            const a=i/4%800/800,b=Math.floor(i/3200)/800;
            if(a>=x-.005 && a<x+w+.005 && b>=y-.005 && b<y+h+.005) inside++;
            else outside++;
          }
          return {inside,outside};
        },[x,y,w,h]);
        if (buffer===typed) assert.ok(count.inside>40 && count.outside===0,'signature in preview bounds on page '+n+JSON.stringify({count,x,y,w,h}));
        else assert.equal(count.inside+count.outside>0,n!==3);
      }
      const {getDocument} = await import('./pdf/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
      const pdf = await getDocument({data:new Uint8Array(buffer),useWasm:false,useSystemFonts:true,verbosity:0}).promise;
      try {
        const text = await (await pdf.getPage(1)).getTextContent();
        assert.ok(text.items.some(item=>item.str==='Sample agreement'));
      } finally { await pdf.loadingTask.destroy(); }
    }
    check();
  }
  async function redact() {
    await open('redact');
    const fixture = await PDFDocument.load(file.buffer);
    fixture.setAuthor('Synthetic author');
    fixture.getPage(1).setRotation(degrees(90));
    await setFile({...file,buffer:Buffer.from(await fixture.save())});
    await ready(1);
    const regions = q('[name=regions]'), marks = q('.redact-box');
    const save = ()=>press('Create redacted copy');
    if (touch) for(const [w,h] of [[320,720],[768,1024],[844,390],[360,800]]) {
      await tab.setViewportSize({width:w,height:h});
      await fits();
    }
    await save();
    assert.equal(await link.count(),0);
    async function draw(x,y,x2,y2,cancel=false) {
      await q('.scan-main').scrollIntoViewIfNeeded();
      const r = await photo.boundingBox();
      const point = (x,y)=>({x:r.x+x*r.width,y:r.y+y*r.height});
      await dragFrom(point(x,y),point(x2,y2),cancel);
    }
    await draw(.05,.03,.58,.18);
    assert.equal(await marks.count(),1);
    const initial = await regions.inputValue();
    await draw(.3,.10,.4,.17,true);
    assert.equal(await regions.inputValue(),initial,'cancel move');
    await draw(.3,.10,.34,.13);
    const moved = (await regions.inputValue()).split(',').map(Number);
    assert.ok(Math.abs(moved[1]-9)<1 && Math.abs(moved[2]-6)<1,'move box');
    await draw(.62,.21,.72,.26);
    const resized = (await regions.inputValue()).split(',').map(Number);
    assert.ok(resized[3]>60 && resized[4]>18,'resize bottom right');
    await draw(.38,.71,.64,.90);
    assert.equal(await marks.count(),2);
    const before = await regions.inputValue();
    await press('Delete box');
    assert.equal(await marks.count(),1);
    await press('Undo');
    assert.equal(await regions.inputValue(),before);
    await q('.redact-list').selectOption('1');
    if(process.env.PDF_SHOTS&&!disk) {
      await q('.scan-editor').screenshot({path:path.join(process.env.PDF_SHOTS,'redact-'+width+'.png'),scale:'css'});
    }
    await press('Preview');
    assert.equal(await marks.locator('span').count(),0);
    await press('Zoom in');await press('Fit');
    await press('Next page');await ready(2);
    assert.equal(await marks.count(),0);
    await press('Draw & edit');
    await draw(.32,.65,.09,.35);
    await press('Previous page');await ready(1);
    assert.equal(await marks.count(),2);
    await press('Undo on page 2');await ready(2);
    assert.equal(await marks.count(),0);
    await draw(.32,.65,.09,.35);
    await save();
    await link.waitFor();
    const [download] = await Promise.all([tab.waitForEvent('download'),link.click()]);
    const bytes = fs.readFileSync(await download.path());
    const doc = await PDFDocument.load(bytes);
    assert.equal(doc.getPageCount(),3);
    assert.equal(doc.getAuthor(),undefined);
    const {getDocument} = await import('./pdf/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
    const pdf = await getDocument({data:new Uint8Array(bytes),useWasm:false,useSystemFonts:true,verbosity:0}).promise;
    try {
      for (const n of [1,2,3]) {
        const p = await pdf.getPage(n);
        assert.equal((await p.getTextContent()).items.length,0);
        assert.equal((await p.getAnnotations()).length,0);
      }
    } finally { await pdf.loadingTask.destroy(); }
    await regions.fill('1,99,10,20,20');
    await save();
    assert.equal(await link.count(),0);
    await press('Clear');
    await setFile(file);await ready(1);
    assert.equal(await regions.inputValue(),'');
    assert.equal(await marks.count(),0);
    check();
    await open('view');
    await setFile({...file,buffer:bytes});
    for (const n of [1,2,3]) {
      if (n>1) await press('Next page');
      await ready(n);
      const pixels = await photo.evaluate(img=>{
        const c=document.createElement('canvas');
        c.width=600;c.height=800;
        const g=c.getContext('2d');
        g.drawImage(img,0,0,600,800);
        return [[300,650],[112,400],[130,95],[580,60]].map(([x,y])=>
          Math.max(...g.getImageData(x,y,1,1).data.slice(0,3)));
      });
      assert.ok(pixels[3]>230,'outside remains white');
      if (n===1) assert.ok(pixels[0]<15 && pixels[2]<15,'both black boxes baked into page');
      if (n===2) assert.ok(pixels[1]<15,'rotated marker covered');
      if (n===3) assert.ok(pixels[0]>100,'unmarked page retained');
    }
    check();
  }
  async function organize() {
    await open('organize');
    await setFile(file);
    const sequence = q('[name=pages]');
    const sheets = q('.order-sheet');
    await q('.pdf-actions .primary:enabled').waitFor();
    if (touch) for(const [w,h] of [[320,720],[768,1024],[844,390],[360,800]]) {
      await tab.setViewportSize({width:w,height:h});
      await fits();
    }
    await fits();
    assert.equal(await sequence.inputValue(),'1,2,3');
    await q('.order-grid').scrollIntoViewIfNeeded();
    const center = async i=>{
      const b = await sheets.nth(i).boundingBox();
      return {x:b.x+b.width/2,y:b.y+b.height/2};
    };
    const a = await center(2), b = await center(0);
    if (touch) {
      const session = await context.newCDPSession(tab);
      const send = (type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
      await send('touchStart',[a]);
      await send('touchMove',[b]);
      await tab.waitForTimeout(120);
      await send('touchEnd',[]);
      await session.detach();
    } else {
      await tab.mouse.move(a.x,a.y);
      await tab.mouse.down();
      await tab.mouse.move(b.x,b.y,{steps:8});
      await tab.mouse.up();
    }
    assert.equal(await sequence.inputValue(),'3,1,2');
    await press('Rotate clockwise at position 1');
    await press('Delete at position 2');
    assert.equal(await sequence.inputValue(),'3,2');
    await press('Undo');
    await press('Move later at position 2');
    assert.equal(await sequence.inputValue(),'3,2,1');
    await sequence.fill('3,2,3,1');
    await press('Delete at position 4');
    if (process.env.PDF_SHOTS&&!disk) {
      await q('.order-panel').screenshot({path:path.join(process.env.PDF_SHOTS,'order-'+width+'.png'),scale:'css'});
    }
    await press('Save PDF');
    await link.waitFor();
    const [download] = await Promise.all([tab.waitForEvent('download'),link.click()]);
    const bytes = fs.readFileSync(await download.path());
    const doc = await PDFDocument.load(bytes);
    assert.deepEqual(doc.getPages().map(p=>p.getRotation().angle),[90,0,0]);
    const {getDocument} = await import('./pdf/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
    const pdf = await getDocument({data:new Uint8Array(bytes),useWasm:false,useSystemFonts:true,verbosity:0}).promise;
    try {
      for (const [i,n] of [3,2,3].entries()) {
        const data = await (await pdf.getPage(i+1)).getTextContent();
        assert.ok(data.items.some(item=>item.str.includes('Sample '+n)));
      }
    } finally { await pdf.loadingTask.destroy(); }
    await sequence.fill('4');
    assert.equal(await link.count(),0);
    assert.ok(await q('.pdf-actions .primary').isDisabled());
    await press('Reset');
    await sequence.fill('2');
    assert.ok(await label('Delete at position 1').isDisabled());
    await sequence.fill('3-1,1-3,3-1,1-3,3-1,1-3');
    assert.equal(await sheets.count(),18);
    await press('Move earlier at position 18');
    assert.ok((await sequence.inputValue()).endsWith('1,3,2'));
    await fits();
    await press('Clear');
    assert.equal(await sheets.count(),0);
    await setFile({...file,buffer:Buffer.from('broken')});
    await q('.pdf-status').filter({hasText:/invalid|PDF/i}).waitFor();
    assert.equal(await sheets.count(),0);
    await setFile(file);
    await q('.pdf-actions .primary:enabled').waitFor();
    assert.equal(await sequence.inputValue(),'1,2,3');
    await press('Clear');
    check();
  }
  async function crop() {
    await open('crop');
    await setFile(file);await ready(1);await fits();
    const frame = q('.crop-frame'), range = label('Pages to crop');
    const edge = name => q('[name='+name+']');
    const margins = () => q('.crop-fields input').evaluateAll(els=>els.map(el=>+el.value));
    assert.deepEqual(await margins(),[18,18,18,18]);
    assert.equal(await frame.locator('span').count(),8);
    if(touch)for(const [w,h] of [[320,720],[768,1024],[844,390],[360,800]]){
      await tab.setViewportSize({width:w,height:h});
      await fits();
    }
    for (const dir of ['n','s','w','ne','sw','se']) {
      await press('Reset margins');
      await dragCrop(dir,dir.includes('e')?-14:14,dir.includes('s')?-14:14);
      assert.deepEqual((await margins()).map(v=>v>0),[...'wens'].map(side=>dir.includes(side)),dir);
    }
    await press('Reset margins');
    await dragCrop('nw',16,22);
    const [l,r,t,b] = await margins();
    assert.ok(l>0 && t>0 && r===0 && b===0,'drag top left from page edge');
    await dragCrop('e',-18,0);
    assert.ok((await margins())[1]>0,'trim right');
    await dragCrop('',-8,-12);
    const moved = await margins();
    assert.ok(moved[0]<l && moved[2]<t && moved[3]>0,'move frame');
    await dragCrop('se',-15,-15,true);
    assert.deepEqual(await margins(),moved,'cancel drag');
    await frame.press('ArrowRight');
    assert.equal((await margins())[0],moved[0]+1);
    await frame.blur();
    if(process.env.PDF_SHOTS&&!disk){
      await q('.scan-editor').screenshot({path:path.join(process.env.PDF_SHOTS,'crop-'+width+'.png'),scale:'css'});
    }
    await press('Zoom in');await press('Fit');
    await press('This page');
    await press('Next page');await ready(2);
    assert.ok(await frame.isHidden());
    assert.equal(await range.inputValue(),'1');
    await press('All pages');
    assert.ok(await frame.isVisible());
    await edge('left').fill('600');
    await press('Crop pages');
    assert.equal(await link.count(),0);
    assert.match(await q('.scan-hint').textContent(),/Reduce margins/);
    await range.fill('4');
    assert.match(await q('.scan-hint').textContent(),/Enter pages/);

    // Include a rotated, previously cropped page and a small page. Compare
    // saved boxes in PDF coordinates with margins entered in display points.
    const fixture = await PDFDocument.load(file.buffer);
    const second = fixture.getPage(1);
    second.setCropBox(10,20,500,700);
    second.setRotation(degrees(90));
    second.node.set(PDFName.of('UserUnit'),PDFNumber.of(2));
    fixture.getPage(2).setCropBox(0,0,50,80);
    await setFile({...file,buffer:Buffer.from(await fixture.save())});await ready(1);
    assert.deepEqual(await margins(),[18,18,18,18]);
    for(const [name,v] of Object.entries({left:40,right:20,top:60,bottom:80})){
      await edge(name).fill(String(v));
    }
    await press('Preview crop');
    assert.ok(await frame.isHidden());
    const paper = await q('.scan-paper').boundingBox();
    assert.ok(Math.abs(paper.width/paper.height-540/660)<.002);
    const image = await photo.boundingBox();
    assert.ok(Math.abs((paper.x-image.x)*600/image.width-40)<.2);
    assert.ok(Math.abs((paper.y-image.y)*800/image.height-60)<.2);
    await press('Crop pages');
    await q('.pdf-status').filter({hasText:'page 3'}).waitFor();
    assert.equal(await link.count(),0);
    await range.fill('2–1,2');
    await press('Next page');await ready(2);
    assert.match(await q('.scan-hint').textContent(),/1340 × 860/);
    await press('Edit crop');
    await press('Crop pages');
    await link.waitFor();
    const [download] = await Promise.all([tab.waitForEvent('download'),link.click()]);
    const bytes = fs.readFileSync(await download.path());
    const doc = await PDFDocument.load(bytes);
    assert.deepEqual(doc.getPages().map(p=>p.getCropBox()),[
      {x:40,y:80,width:540,height:660},
      {x:40,y:40,width:430,height:670},
      {x:0,y:0,width:50,height:80}
    ]);
    assert.equal(doc.getPage(1).getRotation().angle,90);
    const {getDocument} = await import('./pdf/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
    const reopened = await getDocument({data:new Uint8Array(bytes),useWasm:false,useSystemFonts:true,verbosity:0}).promise;
    try {
      const text = await (await reopened.getPage(1)).getTextContent();
      assert.match(text.items.map(item=>item.str).join(''),/Field notes/);
    } finally { await reopened.loadingTask.destroy(); }
    await edge('left').fill('30');
    assert.equal(await link.count(),0);
    await press('Clear');
    assert.ok(await photo.isHidden());
    check();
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
    if (process.env.PDF_EXPECT_NO_CANVAS==='1') {
      for (const id of ['scan','organize','crop']) {
        await open(id);
        check();
      }
      console.log(disk?'Disk':'HTTP','missing canvas warning passed. Editing untested.');
      return;
    }
    const editors = {SCAN:scan,CONTACT:contact,SHEETS:sheets,MARKS:marks,CREATE:createForm,FILL:fill,ANNOTATE:annotate,SIGN:sign,REDACT:redact,ORDER:organize};
    const only = Object.keys(editors).filter(key=>process.env['PDF_ONLY_'+key]);
    for (const key of only.length?only:Object.keys(editors)) {
      await editors[key]();
      console.log(key,disk?'disk':'HTTP',touch?'touch':'mouse','passed');
    }
    if (only.length) return;
    await crop();
    await open('straighten');
    await setFile(file);await ready(1);await fits();
    if(touch){
      for(const [w,h] of [[320,720],[768,1024],[844,390],[360,800]]){
        await tab.setViewportSize({width:w,height:h});
        await fits();
      }
    }
    const angle = label('Clockwise angle in degrees');
    if (touch) assert.ok(await photo.evaluate(img=>img.naturalWidth*img.naturalHeight<805000));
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
    const stage=q('.scan-stage');
    await stage.press('PageDown');await ready(2);
    await stage.press('PageUp');await ready(1);
    assert.ok(await stage.evaluate(el=>el===document.activeElement));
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
  for(const disk of [false,true])for(const touch of touchModes)await exercise(disk,touch);
} finally { await browser.close();server.close(); }
