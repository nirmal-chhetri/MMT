import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { startDistServer } from './lib/static-server.mjs';

const { chromium } = createRequire(new URL('./pdf/package.json',import.meta.url))('playwright-core');
const { server,baseUrl }=await startDistServer({distDir:path.resolve('dist'),host:'127.0.0.1',port:0});
const browser=await chromium.launch({channel:process.env.PDF_BROWSER||'msedge',headless:true,
  args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const context=await browser.newContext({viewport:{width:360,height:800},serviceWorkers:'block'});
const tab=await context.newPage();
tab.setDefaultTimeout(6000);
const errors=[];
tab.on('pageerror',e=>errors.push(e.message));
const requests=[];
tab.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
const png={ name:'image.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64') };
const open=async (id,disk=false)=>{
  if(disk)await tab.goto('about:blank');
  await context.setOffline(disk);
  await tab.goto(disk?pathToFileURL(path.resolve('index.html')).href+'#/'+id:baseUrl+'/tools/'+id+'/');
  await tab.waitForSelector('#workspace.utility > *, #workspace.photo .drop');
  await context.setOffline(true);
  requests.length=0;
};
const verify=async id=>{
  assert.deepEqual(errors,[],id);
  assert.deepEqual(requests,[],id);
  assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id);
};
const press=label=>tab.getByRole('button',{name:label,exact:true}).click();
try{
  for(const disk of [false,true]){
    await open('graphing-calculator',disk);
    const formula=tab.locator('#workspace input').first();
    await formula.fill('x^2');
    await press('Plot');
    assert.ok(await tab.locator('canvas').isVisible());
    await formula.fill('sqrt(');await press('Plot');
    assert.ok(await tab.locator('canvas').isHidden());
    await verify('graph');
    await open('chart-maker',disk);
    await tab.locator('#workspace select').selectOption('XY scatter');
    assert.ok(await tab.locator('canvas').isHidden());
    await tab.locator('#workspace textarea').fill('1,2\n2,4');
    assert.ok(await tab.locator('canvas').isVisible());
    await verify('chart');
    await open('photo-editor',disk);
    await tab.locator('#workspace input[type=file]').setInputFiles(png);
    await tab.waitForSelector('canvas.large');
    const [download]=await Promise.all([tab.waitForEvent('download'),press('Download image')]);
    assert.equal(download.suggestedFilename(),'image.png');
    const huge=Buffer.from(png.buffer);
    huge.writeUInt32BE(20000,16);
    await tab.locator('#workspace input[type=file]').setInputFiles({...png,buffer:huge});
    await tab.waitForFunction(()=>document.querySelector('#notice').textContent.includes('16 megapixels'));
    assert.ok(await tab.locator('canvas.large').isHidden());
    await verify('image');
    for(const id of ['photo-collage','raster-converter','color-from-image']){
      await open(id,disk);
      await tab.locator('#workspace input[type=file]').setInputFiles(png);
      const canvas=tab.locator('canvas.large');
      await canvas.waitFor();
      assert.equal(await canvas.getAttribute('width'),id==='photo-collage'?'600':'1');
      await verify(id);
    }
    await open('svg-editor',disk);
    await tab.waitForSelector('#workspace img');
    await tab.locator('#workspace textarea').fill('<svg><image href="https://example.invalid/a"></image></svg>');
    await press('Preview');
    assert.ok(await tab.locator('#workspace img').isHidden());
    await verify('svg');
    await open('html-editor',disk);
    await tab.locator('#workspace textarea').fill('<img src="https://example.invalid/"><b onclick="bad()">Hello</b>');
    assert.equal(await tab.locator('.preview b').innerText(),'Hello');
    assert.equal(await tab.locator('.preview [onclick],.preview img').count(),0);
    await verify('html');
    await open('task-list',disk);
    await tab.getByLabel('Task',{exact:true}).fill('Exercise');await press('Add');
    await tab.locator('#workspace input[type=checkbox]').check();
    assert.match(await tab.locator('#notice').innerText(),/1 of 1/);
    await verify('tasks');
    await open('archive',disk);
    await tab.locator('#workspace input[type=file]').setInputFiles(png);
    await press('Process files');
    await tab.getByRole('button',{name:/Save archive/}).waitFor();
    await verify('zip');
  }
  // Only Chromium's generated test pattern and synthetic microphone are used.
  await open('camera');
  await press('Start camera');await tab.waitForSelector('canvas.large');
  await press('Stop');assert.ok(await tab.locator('canvas.large').isHidden());
  await verify('camera');
  await open('voice-recorder');
  await press('Start recording');
  await tab.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Recording'));
  await tab.waitForTimeout(1100);
  await press('Stop');await tab.getByRole('button',{name:'Download recording'}).waitFor();
  await verify('microphone');
  await open('mic-test');
  await press('Start microphone');
  await tab.waitForFunction(()=>document.querySelector('.answer').textContent.includes('dBFS'));
  await press('Stop');await verify('microphone test');
  // Supply only the speed. Reading coordinates would fail this test.
  await tab.addInitScript(()=>{
    window.watches=0;
    Object.defineProperty(navigator,'geolocation',{value:{
      watchPosition(next){
        window.watches++;
        window.readSpeed=(speed,timestamp)=>next({coords:{speed},timestamp});
        return 42;
      },
      clearWatch(id){if(id===42)window.watches--;}
    }});
  });
  await open('speedometer');
  assert.equal(await tab.evaluate(()=>window.watches),0);
  await press('Start');
  assert.equal(await tab.evaluate(()=>window.watches),1);
  await tab.evaluate(()=>{window.readSpeed(10,1000);window.readSpeed(10,3000);});
  assert.match(await tab.locator('.answer').innerText(),/36.0 km\/h.*22.4 mph\s+Max 36.0 km\/h.*0.02 km/);
  await press('Stop');
  assert.equal(await tab.evaluate(()=>window.watches),0);
  await tab.evaluate(()=>window.readSpeed(15,6000));
  assert.equal(await tab.locator('.answer').textContent(),'');
  await press('Start');
  await tab.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  assert.equal(await tab.evaluate(()=>window.watches),0);
  await verify('speedometer');
  // A late permission grant after cancellation must release its tracks immediately.
  await open('camera');
  await tab.evaluate(()=>{
    navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{
      window.grant=()=>resolve({getTracks:()=>[{stop:()=>window.released=true}]});
    });
  });
  await press('Start camera');
  await press('Stop');
  await tab.evaluate(()=>window.grant());
  await tab.waitForFunction(()=>window.released);
  await verify('cancelled camera');
  await open('speedometer');
  await tab.evaluate(()=>navigator.geolocation.watchPosition=(_,deny)=>{
    queueMicrotask(()=>deny({code:1}));
    window.watches++;
    return 42;
  });
  await press('Start');
  await tab.waitForFunction(()=>document.querySelector('#notice').textContent.includes('permissions'));
  assert.equal(await tab.evaluate(()=>window.watches),0);
  await verify('denied location');
  console.log('Offline interactions passed, including simulated camera, microphone and GPS. No HTTP requests after readiness.');
}finally{
  await browser.close();server.close();
}
