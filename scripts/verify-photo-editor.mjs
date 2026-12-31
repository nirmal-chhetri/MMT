// Run after scripts/build.mjs with the packages described in docs/pdf.md.
import assert from 'node:assert/strict';
import {launchEditorBrowser,touchModes} from './lib/editor-browser.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {startDistServer} from './lib/static-server.mjs';

const browser=await launchEditorBrowser();
const {server,baseUrl}=await startDistServer({distDir:path.resolve('dist'),host:'127.0.0.1',port:0});

async function exercise(disk,touch){
  const width=touch?360:1366,height=touch?800:900;
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,
    deviceScaleFactor:touch?2:1,serviceWorkers:'block'});
  const tab=await context.newPage();
  tab.setDefaultTimeout(6000);
  const errors=[],requests=[];
  tab.on('pageerror',e=>errors.push(e.message));
  tab.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  tab.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
  try{
    await context.setOffline(disk);
    await tab.goto(disk?pathToFileURL(path.resolve('index.html')).href+'#/photo-editor':baseUrl+'/tools/photo-editor/');
    const q=sel=>tab.locator('#workspace '+sel);
    const button=name=>tab.getByRole('button',{name,exact:true});
    async function press(name){
      if(!touch)return button(name).click();
      await button(name).tap();
    }
    const fits=async()=>assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
    await q('.drop').waitFor();
    await fits();
    requests.length=0;
    await context.setOffline(true);
    // A border and four quadrants make a wrong crop or rotation visible in the download.
    const png=await tab.evaluate(()=>{
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=1000;c.height=600;
      g.fillStyle='black';g.fillRect(0,0,1000,600);
      ['#ff0000','#00ff00','#0000ff','#ffff00'].forEach((color,i)=>{
        g.fillStyle=color;g.fillRect(100+i%2*400,60+Math.floor(i/2)*240,400,240);
      });
      return c.toDataURL().split(',')[1];
    });
    const file={name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')};
    const input=q('input[type=file]');
    await input.setInputFiles(file);
    const box=q('.ph-box'),size=q('[role=status]');
    await box.waitFor();
    const expectSize=async label=>assert.equal(await size.textContent(),label+' px');
    await expectSize('1000 × 600');
    await fits();
    async function drag(selector,dx,dy){
      const target=q(selector);
      await target.scrollIntoViewIfNeeded();
      const rect=await target.boundingBox();
      const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
      if(touch){
        const session=await context.newCDPSession(tab);
        const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
        await send('touchStart',[{x,y}]);
        for(let i=1;i<=5;i++){
          await send('touchMove',[{x:x+dx*i/5,y:y+dy*i/5}]);
        }
        // Pause at the destination so Chromium treats this as a drag, not a fling.
        await tab.waitForTimeout(150);
        await send('touchEnd',[]);
        await session.detach();
      }else{
        await tab.mouse.move(x,y);await tab.mouse.down();
        await tab.mouse.move(x+dx,y+dy,{steps:6});await tab.mouse.up();
      }
    }
    await drag('[data-edge=nw]',35,25);
    assert.ok((await box.boundingBox()).width<(await q('.ph-sheet').boundingBox()).width);
    const smaller=await size.textContent();
    await press('Undo');await expectSize('1000 × 600');
    await press('Redo');assert.equal(await size.textContent(),smaller);
    await press('1:1');await expectSize('600 × 600');
    if(process.env.PHOTO_SHOTS && !disk){
      await q('.ph-panel').screenshot({path:path.join(process.env.PHOTO_SHOTS,width+'.png'),scale:'css'});
    }
    const before=await box.boundingBox();
    await drag('.ph-box',28,0);
    assert.ok((await box.boundingBox()).x>before.x+15);
    await press('Undo');
    await box.focus();await tab.keyboard.press('ArrowRight');
    assert.equal(await tab.getByLabel('Left',{exact:true}).inputValue(),'201');
    await press('Zoom in');await fits();
    assert.ok((await box.boundingBox()).width>before.width*1.8);
    await press('Pan');
    assert.equal(await button('Pan').getAttribute('aria-pressed'),'true');
    const scroll=()=>q('.ph-stage').evaluate(stage=>stage.scrollLeft);
    const origin=await scroll();
    await drag('.ph-stage',42,0);
    assert.ok(await scroll()<origin-15);
    const start=await scroll();
    await q('.ph-stage').press('ArrowRight');
    await tab.waitForFunction(x=>document.querySelector('.ph-stage').scrollLeft>x,start);
    assert.equal(await tab.getByLabel('Left',{exact:true}).inputValue(),'201');
    await press('Pan');
    await press('Fit');
    await press('Reset');
    await q('summary').first().click();
    const widthInput=tab.getByLabel('Width',{exact:true});
    await widthInput.fill('0');await widthInput.blur();
    assert.ok(await button('Download image').isDisabled());
    for(const [label,n] of [['Width',800],['Height',480],['Left',100],['Top',60]]){
      const f=tab.getByLabel(label,{exact:true});
      await f.fill(String(n));await f.blur();
    }
    await expectSize('800 × 480');
    await press('Rotate right');await expectSize('480 × 800');
    await press('Preview');assert.ok(await box.isHidden());
    await expectSize('480 × 800');
    const [download]=await Promise.all([tab.waitForEvent('download'),press('Download image')]);
    const bytes=fs.readFileSync(await download.path());
    const corners=await tab.evaluate(async bytes=>{
      const b=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}));
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=b.width;c.height=b.height;g.drawImage(b,0,0);
      return [b.width,b.height,...[[0,0],[479,0],[0,799],[479,799]].map(([x,y])=>[...g.getImageData(x,y,1,1).data])];
    },Array.from(bytes));
    assert.deepEqual(corners,[480,800,[0,0,255,255],[255,0,0,255],[255,255,0,255],[0,255,0,255]]);
    await press('Edit crop');await press('Undo');await expectSize('800 × 480');
    await q('summary').last().click();
    await tab.getByRole('combobox',{name:'Effect'}).selectOption({label:'Invert'});
    await press('Preview');
    const pixel=()=>q('canvas').evaluate(c=>[...c.getContext('2d').getImageData(20,20,1,1).data]);
    assert.deepEqual(await pixel(),[0,255,255,255]);
    await press('Undo');assert.deepEqual(await pixel(),[255,0,0,255]);
    const brightness=tab.getByRole('slider',{name:'Brightness'});
    await brightness.press('Home');
    assert.deepEqual(await pixel(),[0,0,0,255]);
    await press('Undo');assert.deepEqual(await pixel(),[255,0,0,255]);
    for(const format of ['JPEG','WebP','BMP']){
      await tab.getByRole('combobox',{name:'Output'}).selectOption({label:format});
      const name='image.'+format.toLowerCase();
      if(process.env.PHOTO_CHECK_BLOBS==='1' && format!=='JPEG'){
        // Verify the encoded bytes when the browser emits no download event.
        const result=await tab.evaluate(async()=>{
          const proto=HTMLAnchorElement.prototype,click=proto.click,create=URL.createObjectURL;
          let exported;
          URL.createObjectURL=blob=>{exported=blob;return create.call(URL,blob)};
          try{
            const link=await new Promise((resolve,reject)=>{
              setTimeout(()=>reject(Error('Missing export')),6000);
              proto.click=function(){resolve(this)};
              document.querySelector('.ph-side .primary').click();
            });
            const b=await createImageBitmap(exported);
            const info=[link.download,exported.type,b.width,b.height];
            b.close();
            return info;
          }finally{proto.click=click;URL.createObjectURL=create}
        });
        assert.deepEqual(result,[name,'image/'+format.toLowerCase(),800,480]);
        console.log(format,'bytes checked, save untested');
        continue;
      }
      const [output]=await Promise.all([tab.waitForEvent('download'),press('Download image')]);
      assert.equal(output.suggestedFilename(),name);
      const data=fs.readFileSync(await output.path()).toString('base64');
      const dims=await tab.evaluate(async data=>{
        const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
        const b=await createImageBitmap(new Blob([bytes]));
        return [b.width,b.height];
      },data);
      assert.deepEqual(dims,[800,480]);
    }
    if(touch){
      for(const w of [320,768,844]){
        await tab.setViewportSize({width:w,height:w===844?390:740});
        await fits();
      }
    }
    await press('Clear');assert.ok(await box.isHidden());
    await input.setInputFiles({...file,buffer:Buffer.from('invalid')});
    await tab.waitForFunction(()=>document.querySelector('#notice').textContent.includes('PNG'));
    assert.ok(await button('Download image').isHidden());
    await input.setInputFiles(file);await box.waitFor();
    assert.ok(await button('Undo').isDisabled());
    await expectSize('1000 × 600');
    // The bounded canvas must never set export size on phone-camera images.
    const big=await tab.evaluate(()=>{
      const c=document.createElement('canvas');
      c.width=4032;c.height=3024;
      const g=c.getContext('2d');
      g.fillStyle='#1674a9';g.fillRect(504,0,3024,3024);
      return c.toDataURL().split(',')[1];
    });
    await input.setInputFiles({...file,buffer:Buffer.from(big,'base64')});
    await tab.getByText('4032 × 3024 px',{exact:true}).waitFor();
    await press('1:1');await expectSize('3024 × 3024');
    assert.equal(await tab.getByLabel('Left',{exact:true}).inputValue(),'504');
    assert.ok(await q('canvas').evaluate(c=>c.width*c.height<1700000));
    const [square]=await Promise.all([tab.waitForEvent('download'),press('Download image')]);
    const header=fs.readFileSync(await square.path());
    assert.deepEqual([header.readUInt32BE(16),header.readUInt32BE(20)],[3024,3024]);
    // Delay the encoding callback until the user has discarded this photo.
    const stale=await tab.evaluate(async()=>{
      const original=HTMLCanvasElement.prototype.toBlob;
      let finish,downloads=0;
      HTMLCanvasElement.prototype.toBlob=function(done){finish=done};
      document.addEventListener('click',e=>{
        if(e.target.download){downloads++;e.preventDefault()}
      },true);
      document.querySelector('.ph-side .primary').click();
      document.querySelector('.ph-side .ph-bar:last-child button:last-child').click();
      HTMLCanvasElement.prototype.toBlob=original;
      finish(new Blob(['late'],{type:'image/png'}));
      await Promise.resolve();
      return downloads;
    });
    assert.equal(stale,0);
    assert.ok(await q('.drop').isVisible());
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    // Small type and fine rules make detail loss easier to see at 100%.
    const proof=await tab.evaluate(()=>{
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=1000;c.height=600;
      g.fillStyle='#f9f6ed';g.fillRect(0,0,1000,600);
      g.fillStyle='#183c49';g.font='bold 52px Georgia';g.fillText('Tide observations',85,108);
      g.font='20px Arial';g.fillText('Field notes    /    Sample transect',86,147);
      for(let n=0;n<6;n++){
        const y=206+54*n;
        g.fillStyle='#b5c8c4';g.fillRect(86,y,828,1);
        g.fillStyle='#183c49';g.font='18px Arial';
        g.fillText('Station 0'+(n+1),86,y+33);
        g.font=(12+2*n)+'px Arial';g.fillText('Sample depth    '+(12+n*3)+' cm',292,y+33);
        g.fillStyle='#087f83';g.fillRect(582,y+16,100+36*n,20);
      }
      return c.toDataURL().split(',')[1];
    });
    const fixture={...file,buffer:Buffer.from(proof,'base64')};
    for (const id of ['compress','resize','image-convert']) {
      await tab.goto('about:blank');
      await context.setOffline(disk);
      await tab.setViewportSize({width,height});
      await tab.goto(disk?pathToFileURL(path.resolve('index.html')).href+'#/'+id:baseUrl+'/tools/'+id+'/');
      await q('#file').waitFor({state:'attached'});
      requests.length=0;
      await context.setOffline(true);
      await q('#file').setInputFiles(fixture);
      await q('#preview').waitFor();
      if (id==='image-convert') assert.equal(await q('#format').inputValue(),'image/webp');
      if (id==='resize') await q('#width').fill('800');
      await q('#format').selectOption('image/jpeg');
      await press(id==='resize'?'Resize image':id==='compress'?'Compress image':'Convert image');
      await q('#download').waitFor();
      await press('100%');
      const pixelWidth=id==='resize'?800:1000;
      const original=await q('#preview').boundingBox();
      assert.equal(original.width,pixelWidth);
      assert.deepEqual(await q('#after').boundingBox(),original);
      await drag('#stage',-65,0);
      assert.ok(+await q('#split').inputValue()<48);
      await press('Result');
      assert.ok(await q('.divider').isHidden());
      await press('200%');
      const old=await q('#after').boundingBox();
      await drag('#stage',60,30);
      const moved=await q('#after').boundingBox();
      assert.ok(moved.x>old.x+40 && moved.y>old.y+15);
      assert.deepEqual(await q('#preview').boundingBox(),moved);
      const point={position:{x:30,y:60}};
      if(touch) await q('#stage').tap(point);
      else await q('#stage').click(point);
      assert.ok((await q('#after').boundingBox()).x>moved.x+40);
      await press('Original');
      const prior=await q('#preview').boundingBox();
      await q('#stage').press('ArrowRight');
      assert.ok((await q('#preview').boundingBox()).x<prior.x);
      await press('Compare');
      await q('#split').press('ArrowRight');
      assert.equal(await q('#split').inputValue(),'51');
      const oldUrl=await q('#download').getAttribute('href');
      const sliderY=()=>q('#quality').evaluate(el=>el.getBoundingClientRect().top+scrollY);
      const beforeEdit=await sliderY();
      const imageFrame=()=>q('#preview').evaluate(img=>[img.offsetWidth,img.offsetHeight,img.offsetLeft,img.offsetTop]);
      const beforeFrame=await imageFrame();
      await q('#quality').press('ArrowLeft');
      await q('#quality').press('ArrowLeft');
      assert.ok(await q('#download').isHidden());
      assert.deepEqual(await imageFrame(),beforeFrame,'comparison shifted during encoding');
      assert.equal(await sliderY(),beforeEdit);
      await q('#download').waitFor();
      assert.deepEqual(await imageFrame(),beforeFrame,'comparison shifted after encoding');
      assert.notEqual(await q('#download').getAttribute('href'),oldUrl);
      assert.equal((await q('#after').boundingBox()).width,2*pixelWidth);
      const [save]=await Promise.all([tab.waitForEvent('download'),q('#download').click()]);
      const bytes=fs.statSync(await save.path()).size;
      if (id==='image-convert') assert.equal(save.suggestedFilename(),'mmt-converted.jpg');
      const summary=await q('#download + small').textContent();
      assert.ok(summary.includes(bytes.toLocaleString()+' bytes'));
      assert.match(summary,bytes>fixture.buffer.length?/larger/:/smaller/);
      await press('Fit');
      await fits();
      await q('#stage').focus();
      if(process.env.PHOTO_SHOTS && !disk) await tab.locator('#workspace').screenshot({
        path:path.join(process.env.PHOTO_SHOTS,id+'-'+width+'.png'),scale:'css'});
      if(touch) for (const w of [320,768,844]) {
        await tab.setViewportSize({width:w,height:w===844?390:760});
        await fits();
      }
      if (id==='image-convert') {
        await q('#format').selectOption('image/png');
        await q('#download').waitFor();
        assert.ok(await q('#quality').isHidden());
        assert.equal(await q('#download').getAttribute('download'),'mmt-converted.png');
      }
      await q('#format').selectOption('image/webp');
      await press('Clear');
      await tab.waitForTimeout(360);
      assert.ok(await q('#stage').isHidden());
      assert.equal(await q('#download').getAttribute('href'),null);
      assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    }
    console.log(disk?'Disk':'HTTP',touch?'touch':'mouse','passed');
  }finally{await context.close()}
}

try{
  for(const disk of [false,true])for(const touch of touchModes)await exercise(disk,touch);
}finally{await browser.close();server.close()}
