async function readImage(file) {
  if (file.size > 12000000) throw new Error('Choose an image up to 12 MB.');
  const probe = new Uint8Array(await file.slice(0, Math.min(file.size, 65536)).arrayBuffer());
  if (probe.length < 12) throw new Error('Choose a JPEG, PNG, or WebP image.');
  const header = probe.subarray(0, 12);
  const signature = String.fromCharCode(...header);
  const png = signature.startsWith('\x89PNG\r\n\x1a\n');
  const jpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;
  const webp = signature.startsWith('RIFF') && signature.slice(8, 12) === 'WEBP';
  if (!png && !jpeg && !webp) throw new Error('Choose a JPEG, PNG, or WebP image.');

  // Decode only the recognized raster format, regardless of the filename.
  const type = png ? 'image/png' : jpeg ? 'image/jpeg' : 'image/webp';
  let dims = parseImageDimensions(type, probe);
  if (!dims && type === 'image/jpeg' && file.size > probe.length) {
    dims = parseImageDimensions(type, new Uint8Array(await file.arrayBuffer()));
  }
  if (dims && !validDimensions(dims.width, dims.height)) {
    throw new Error('Use up to 16 megapixels and 16,384 pixels per side.');
  }
  const url = URL.createObjectURL(file.slice(0, file.size, type));
  const image = new Image();
  return new Promise((resolve, reject) => {
    image.onload = () => {
      if (!validDimensions(image.naturalWidth, image.naturalHeight)) {
        URL.revokeObjectURL(url);
        reject(new Error('Use up to 16 megapixels and 16,384 pixels per side.'));
        return;
      }
      resolve({ image, url, type, size: file.size });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be opened. Try another file.'));
    };
    image.src = url;
  });
}

// Use the output pixel grid for both layers. Clip the result at the
// viewport divider so it stays put when the images move underneath it.
function imageDetail(stage, preview, comparison, after, split) {
  const divider = comparison.querySelector('.divider');
  const mk=t=>document.createElement(t);
  const bar = mk('div');
  const modes = mk('div');
  const help = mk('small');
  stage.before(bar);
  stage.after(modes,help);
  Object.assign(help.style,{display:'block',minHeight:'3em'});
  stage.tabIndex=0;
  stage.setAttribute('role','group');
  stage.setAttribute('aria-label','Image preview. Use the arrow keys to pan when zoomed in.');
  const zooms = [0,1,2,4];
  const views = ['Original','Compare','Result'];
  let zoom, mode, cx, cy, w, h, drag, pan, updating;
  let gridWidth, gridHeight;
  function buttons(row, names, choose) {
    row.className='row';
    row.style.marginBlock='8px';
    for (const name of names) {
      const b=mk('button');
      b.textContent=name;
      b.className='link';
      Object.assign(b.style,{flex:'1',minHeight:'42px',borderRadius:'6px'});
      b.onclick=()=>choose(name);
      row.append(b);
    }
  }
  function highlight(row,index) {
    [...row.children].forEach((b,i)=>{
      b.setAttribute('aria-pressed',i===index);
      b.style.background=i===index?'var(--active)':'';
      b.style.color=i===index?'var(--accent)':'var(--secondary)';
    });
  }
  buttons(bar,['Fit','100%','200%','400%'],name=>{
    zoom=parseInt(name,10)/100 || 0;
    layout();
  });
  buttons(modes,views,name=>{
    mode=name;
    if (name==='Compare') split.value=50;
    layout();
  });
  split.oninput=()=>{
    const value=mode==='Compare'?split.value:mode==='Original'?100:0;
    comparison.style.setProperty('--split',value+'%');
    split.setAttribute('aria-valuetext',value+'% original');
  };
  function layout() {
    if (stage.hidden) return;
    // Keep the last result's pixel grid while a replacement is encoding.
    if (!updating) {
      const image=comparison.hidden?preview:after;
      gridWidth=image.naturalWidth;
      gridHeight=image.naturalHeight;
    }
    const sw=stage.clientWidth, sh=stage.clientHeight;
    if (!sw || !sh || !gridWidth || !gridHeight) return;
    const scale=zoom || Math.min(sw/gridWidth,sh/gridHeight);
    w=gridWidth*scale;
    h=gridHeight*scale;
    const edge=(v,len,space)=>len<=space?(space-len)/2:Math.max(space-len,Math.min(0,space/2-v*len));
    const left=edge(cx,w,sw), top=edge(cy,h,sh);
    cx=(sw/2-left)/w;
    cy=(sh/2-top)/h;
    for (const img of [preview,after]) Object.assign(img.style,{
      width:w+'px',height:h+'px',left:left+'px',top:top+'px',objectFit:'fill'
    });
    pan=w>sw+.01 || h>sh+.01;
    const compare=!comparison.hidden && mode==='Compare';
    stage.style.touchAction=pan?'none':'pan-y';
    stage.style.cursor=pan?'grab':compare?'ew-resize':'default';
    divider.style.cursor='ew-resize';
    divider.hidden=split.hidden=!compare;
    split.oninput();
    bar.hidden=help.hidden=false;
    modes.hidden=comparison.hidden && !updating;
    modes.inert=updating;
    highlight(bar,zooms.indexOf(zoom));
    highlight(modes,views.indexOf(mode));
    help.textContent=updating?'Updating result…':(compare?'Original left, result right. ':'')+
      (pan?'Drag to pan or tap to center.':compare?'Drag the divider to compare.':'Choose 100% to inspect detail.');
  }
  stage.onkeydown=e=>{
    if (e.target!==stage || !pan) return;
    const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if (!step) return;
    e.preventDefault();
    cx+=step[0]*48/w;
    cy+=step[1]*48/h;
    layout();
  };
  function slide(e) {
    const rect=stage.getBoundingClientRect();
    split.value=100*(e.clientX-rect.left)/rect.width;
    split.oninput();
  }
  stage.onpointerdown=e=>{
    if (e.button || !e.isPrimary || !w) return;
    const line=!divider.hidden && (!pan ||
      Math.abs(e.clientX-divider.getBoundingClientRect().left)<23);
    if (!line && !pan) return;
    stage.setPointerCapture(e.pointerId);
    drag={line,x:e.clientX,y:e.clientY,cx,cy};
    if (line) slide(e);
  };
  stage.onpointermove=e=>{
    if (!drag || !stage.hasPointerCapture(e.pointerId)) return;
    if (drag.line) return slide(e);
    cx=drag.cx+(drag.x-e.clientX)/w;
    cy=drag.cy+(drag.y-e.clientY)/h;
    layout();
  };
  stage.onpointerup=e=>{
    if (!drag || drag.line || !stage.hasPointerCapture(e.pointerId)) return;
    if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4) return;
    const rect=stage.getBoundingClientRect();
    cx=drag.cx+(drag.x-rect.left-rect.width/2)/w;
    cy=drag.cy+(drag.y-rect.top-rect.height/2)/h;
    layout();
  };
  stage.onlostpointercapture=()=>{drag=null};
  const observer=new ResizeObserver(layout);
  observer.observe(stage);
  preview.onload=layout;
  return {
    update(pending) {
      updating=pending;
      layout();
    },
    reset() {
      zoom=0; mode='Compare'; cx=cy=.5;
      drag=null; w=h=0;
      split.value=50;
      bar.hidden=modes.hidden=help.hidden=true;
    },
    close(){observer.disconnect()}
  };
}

function setupImage(id, converter) {
  const resizer = id === 'resize';
  const ws = document.querySelector('#workspace');
  const nt = document.querySelector('#notice');
  const f = name => (window.MMT?.ui?.field ? window.MMT.ui.field(name) : ws.querySelector('#' + name));
  const file = f('file');
  const drop = ws.querySelector('.drop');
  const preview = f('preview');
  const stage = f('stage');
  const comparison = f('comparison');
  const after = f('after');
  const split = f('split');
  const area = ws.querySelector('.image-area');
  const format = f('format');
  const quality = f('quality');
  const width = f('width');
  const height = f('height');
  const process = f('process');
  const download = f('download');
  const view = imageDetail(stage,preview,comparison,after,split);
  view.reset();
  const mk=t=>document.createElement(t);
  const stats = mk('small');
  stats.style.display = 'block';
  stats.style.marginTop = '8px';
  stats.setAttribute('role','status');
  download.after(stats);
  const options=f('image-options');
  const flow=window.MMT.imageWorkflow(options,()=>after);
  const list=mk('div');
  list.className='batch-results';
  list.style.overflowWrap='anywhere';
  area.append(list);
  const progress=mk('progress');
  progress.setAttribute('aria-label','Images processed');
  const cancel=mk('button');
  cancel.className='link';
  cancel.textContent='Cancel';
  options.append(progress,cancel);
  file.multiple=true;
  drop.querySelector('strong').textContent='Choose or drop up to 20 images';
  let batch=[];
  let live=false, timer, encoding=false, queued=false;
  let source;
  let version = 0;
  if (!resizer && !converter) format.querySelector('[value="image/png"]').remove();
  if (!canEncodeWebP()) format.querySelector('[value="image/webp"]').remove();
  let tIn,tVal=()=>tIn&&tIn.valueAsNumber>=1&&tIn.valueAsNumber<=12000?tIn.valueAsNumber*1000:0;
  const fit=(im,w,h,t,b)=>window.MMT.cores.compress.fitTargetBytes((a,c,q)=>exportImage(im,a,c,t,q),w,h,b);
  if(!resizer&&!converter){
    const tw=mk('label'),pr=mk('div');
    tw.textContent='Target max size (KB)';tIn=mk('input');
    Object.assign(tIn,{type:'number',min:1,max:12000,inputMode:'numeric',placeholder:'e.g. 100'});
    tw.append(tIn);pr.className='row';pr.style.marginBlock='6px';
    [20,50,100,200].forEach(k=>{const b=mk('button');b.type='button';b.className='link';b.textContent=k+' KB';b.onclick=()=>{tIn.value=k;invalidate()};pr.append(b)});
    f('quality-label').after(tw,pr);tIn.oninput=invalidate;
  }
  f('resize').hidden = !resizer;
  process.textContent = converter ? 'Convert image' : resizer ? 'Resize image' : 'Compress image';
  const single=process.textContent;

  // Changing options, clearing or closing invalidates pending file reads and exports.
  function invalidate() {
    version++;
    flow();
    progress.hidden=cancel.hidden=true;
    for(const a of list.querySelectorAll('a'))URL.revokeObjectURL(a.href);
    list.replaceChildren();
    for(const item of batch){
      const row=mk('p');
      row.textContent=item.name;
      list.append(row);
    }
    clearTimeout(timer);
    queued=false;
    stats.textContent='';
    nt.textContent = '';
    comparison.hidden = true;
    after.removeAttribute('src');
    if (download.hasAttribute('href')) URL.revokeObjectURL(download.href);
    download.removeAttribute('href');
    download.hidden = true;
    process.disabled = live;
    process.hidden = false;
    f('quality-label').hidden = format.value === 'image/png' || tVal() > 0;
    ws.querySelector('output').textContent = quality.value + '%';
    view.update(live);
    if (live) timer=setTimeout(convert,300);
  }

  function clear() {
    live=false;
    if(batch.length) options.before(area);
    batch=[];
    process.textContent=single;
    height.parentNode.hidden=false;
    stage.hidden=true;
    invalidate();
    view.reset();
    if (source) URL.revokeObjectURL(source.url);
    source = null;
    file.value = '';
    preview.removeAttribute('src');
    f('original').textContent='';
    drop.hidden = false;
    f('image-options').hidden = true;
  }

  async function load(fileToRead) {
    if (!fileToRead) return;
    clear();
    const request = version;
    nt.textContent = 'Reading image…';
    try {
      converter?.validateInputSize(fileToRead.size);
      const next = await readImage(fileToRead);
      if (request !== version) {
        URL.revokeObjectURL(next.url);
        return;
      }
      source = next;
      preview.src = source.url;
      stage.hidden = false;
      drop.hidden = true;
      width.value = source.image.naturalWidth;
      height.value = source.image.naturalHeight;
      f('original').textContent = width.value + ' × ' + height.value + ' px · ' + fileSize(source.size)
        + ' · ' + source.type.split('/')[1].toUpperCase();
      f('image-options').hidden = false;
      format.value = converter ? converter.defaultTargetFormat(source.type)
        : !resizer && source.type === 'image/png' ? 'image/webp' : source.type;
      if (!format.value) format.value = resizer ? 'image/png' : 'image/jpeg';
      invalidate();
    } catch (error) {
      if (request === version) nt.textContent = error.message;
    }
  }

  function select(files){
    if(files.length<2)return load(files[0]);
    const selected=[...files];
    clear();
    if(selected.length>20||selected.reduce((n,f)=>n+f.size,0)>96000000){
      nt.textContent='Choose up to 20 images totaling 96 MB or less.';
      return;
    }
    batch=selected;
    // Put the action before a long file list in both reading and keyboard order.
    options.after(area);
    drop.hidden=true;
    options.hidden=false;
    width.value=1200;
    height.parentNode.hidden=true;
    f('original').textContent=batch.length+' images'+(resizer?' · Keeps each aspect ratio':'');
    process.textContent=single+'s';
    invalidate();
  }
  const onPaste=e=>{const el=e.target;if(el&&/INPUT|TEXTAREA/.test(el.tagName)&&el.type!='file')return;const fs=[...(e.clipboardData?.files||[])].filter(x=>x.type.startsWith('image/'));if(fs.length){e.preventDefault();select(fs)}};
  const onDrag=e=>{if(e.dataTransfer?.types?.includes('Files'))e.preventDefault()};
  const onDrop=e=>{if(e.dataTransfer?.files?.length&&!area.contains(e.target)){e.preventDefault();select(e.dataTransfer.files)}};
  const ev=m=>{document[m]('paste',onPaste);document[m]('dragover',onDrag);document[m]('drop',onDrop)};
  ev('addEventListener');
  file.onchange = () => select(file.files);
  f('choose').onclick = () => file.click();
  area.ondragover = event => event.preventDefault();
  area.ondrop = event => {
    event.preventDefault();
    select(event.dataTransfer.files);
  };
  f('remove').onclick = clear;
  format.onchange = quality.oninput = invalidate;
  width.oninput = height.oninput = event => {
    invalidate();
    if (!source) return;
    const ratio = source.image.naturalWidth / source.image.naturalHeight;
    if (event.target === width) {
      height.value = width.value ? Math.max(1, Math.round(width.value / ratio)) : '';
    } else {
      width.value = height.value ? Math.max(1, Math.round(height.value * ratio)) : '';
    }
  };

  cancel.onclick=()=>{
    live=false;
    invalidate();
    nt.textContent='Canceled. You can try again.';
    process.focus();
  };
  process.onclick = ()=>batch.length?runBatch():convert(true);
  async function runBatch(){
    invalidate();
    const id=version,type=format.value,total=batch.length;
    const ext=type==='image/jpeg'?'jpg':type.slice(6);
    const packed=[];
    let bytes=0,ready=0;
    process.disabled=true;
    progress.max=total;progress.value=0;
    progress.hidden=cancel.hidden=false;
    for(const [i,item] of batch.entries()){
      stats.textContent='Processing '+(i+1)+' of '+total;
      const row=list.children[i];
      row.append(' · ');
      let input;
      try{
        input=await readImage(item);
        if(id!==version)return;
        const {naturalWidth:w,naturalHeight:h}=input.image;
        const x=resizer?width.valueAsNumber:w,y=Math.max(1,Math.round(x*h/w)),tb=tVal();
        const res=tb?await fit(input.image,x,y,type,tb):null;
        const blob=res?res.blob:await exportImage(input.image,x,y,type,quality.value/100);
        const ow=res?res.width:x,oh=res?res.height:y;
        if(id!==version)return;
        if(bytes+blob.size>96000000)throw Error('96 MB result limit. Try a smaller batch.');
        bytes+=blob.size;
        const raw=new Uint8Array(await blob.arrayBuffer());
        if(id!==version)return;
        const filename='mmt-image-'+(i+1)+'.'+ext;
        const a=mk('a');
        a.className='link';
        a.download=filename;
        a.href=URL.createObjectURL(blob);
        a.textContent='Download '+ow+' × '+oh+' · '+fileSize(blob.size)+(res&&!res.met?' (over target)':'');
        row.append(a);
        packed.push({name:filename,blob,size:blob.size,crc:crc32(raw)});
        ready++;
      }catch(e){
        if(id!==version)return;
        row.append(e.message);
      }finally{
        if(input)URL.revokeObjectURL(input.url);
      }
      progress.value=i+1;
    }
    stats.textContent=ready+' of '+total+' ready · '+fileSize(bytes);
    if(packed.length>=2){
      const archive=buildStoreZip(packed);
      download.href=URL.createObjectURL(archive);
      download.download='mmt-images.zip';
      download.textContent='Download all (.zip · '+fileSize(archive.size)+')';
      download.hidden=false;
    }
    cancel.hidden=true;
    process.disabled=false;
  }
  async function convert(manual=false) {
    if (!source) return;
    clearTimeout(timer);
    if (encoding) { queued=true; return; }
    encoding=true;
    cancel.hidden=false;
    const request = version;
    const type = format.value;
    process.disabled = true;
    nt.textContent = 'Preparing image…';
    try {
      const q = converter ? converter.normalizeQuality(quality.value,type) : quality.value/100;
      const tb = tVal();
      const res=tb?await fit(source.image,width.valueAsNumber,height.valueAsNumber,type,tb):null;
      const blob = res ? res.blob : await exportImage(source.image, width.valueAsNumber, height.valueAsNumber, type, q);
      if (request !== version) return;
      download.href = URL.createObjectURL(blob);
      after.src = download.href;
      await after.decode();
      if (request !== version) return;
      live=true;
      comparison.hidden = false;
      flow(after.naturalWidth,after.naturalHeight);
      cancel.hidden=true;
      view.update(false);
      download.download = converter ? converter.buildDownloadFilename(type) : 'mmt-image.' + (type === 'image/jpeg' ? 'jpg' : type.split('/')[1]);
      download.textContent = 'Download ' + fileSize(blob.size);
      process.hidden = true;
      download.hidden = false;
      if (manual) download.focus({preventScroll:true});
      const delta=(blob.size/source.size-1)*100;
      stats.textContent=after.naturalWidth+' × '+after.naturalHeight+' px · '+blob.size.toLocaleString()+' bytes · '+
        (delta===0?'Same size':Math.abs(delta).toFixed(1)+'% '+(delta<0?'smaller':'larger'));
      nt.textContent=res&&!res.met?'Smallest result is '+fileSize(blob.size)+'. Try a larger target or WebP.'
        :converter ? converter.describeResult(source.type,type,source.size,blob.size)
        : !resizer && delta>=0 ? 'Try a lower quality or another format to reduce the size.' : '';
    } catch (error) {
      if (request !== version) return;
      live=false;
      invalidate();
      nt.textContent = error.message;
    } finally {
      encoding=false;
      if (queued) { queued=false; convert(); }
    }
  }
  return ()=>{ev('removeEventListener');clear();view.close()};
}

let crcTable;
function crc32(bytes) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      crcTable[i] = c >>> 0;
    }
  }
  let sum = -1;
  for (let i = 0; i < bytes.length; i++) sum = crcTable[(sum ^ bytes[i]) & 255] ^ (sum >>> 8);
  return (sum ^ -1) >>> 0;
}

function buildStoreZip(entries) {
  const enc = new TextEncoder();
  const parts = [];
  const index = [];
  let offset = 0;
  let dirSize = 0;
  for (const entry of entries) {
    const name = enc.encode(entry.name);
    const local = new Uint8Array(30);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 2048, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(12, 33, true);
    lv.setUint32(14, entry.crc >>> 0, true);
    lv.setUint32(18, entry.size >>> 0, true);
    lv.setUint32(22, entry.size >>> 0, true);
    lv.setUint16(26, name.length, true);
    const central = new Uint8Array(46);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    central.set(local.subarray(4), 6);
    cv.setUint32(42, offset >>> 0, true);
    parts.push(local, name, entry.blob);
    index.push(central, name);
    offset += 30 + name.length + entry.size;
    dirSize += 46 + name.length;
  }
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, dirSize >>> 0, true);
  ev.setUint32(16, offset >>> 0, true);
  return new Blob([...parts, ...index, end], { type: 'application/zip' });
}

window.MMT = window.MMT || {};
window.MMT.imageLib = { readImage, parseImageDimensions, buildStoreZip,
  get exportImage(){return exportImage}, get fileSize(){return fileSize}, get validDimensions(){return validDimensions}
};
