const maxPixels = 16000000;

function validDimensions(width, height) {
  return Number.isInteger(width) && Number.isInteger(height)
    && width > 0 && height > 0 && width <= 16384 && height <= 16384
    && width * height <= maxPixels;
}

function fileSize(bytes) {
  if (bytes < 1000) return bytes + ' B';
  if (bytes < 1000000) return (bytes / 1000).toFixed(1) + ' KB';
  return (bytes / 1000000).toFixed(2) + ' MB';
}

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

async function exportImage(image, width, height, type, quality) {
  if (!validDimensions(width, height)) {
    throw new Error('Use whole pixels, up to 16 megapixels and 16,384 pixels per side.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  try {
    const context = canvas.getContext('2d',{willReadFrequently:true});
    if (!context) throw new Error('Canvas unavailable');
    if (type === 'image/jpeg') {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, width, height);
    }
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, width, height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, type, quality));
    if (!blob || blob.type !== type) throw new Error('Format unavailable');
    return blob;
  } catch {
    throw new Error('Could not export this image. Try a smaller image or another format.');
  } finally {
    canvas.width = canvas.height = 0;
  }
}

// Use the output pixel grid for both layers. Clip the result at the
// viewport divider so it stays put when the images move underneath it.
function imageDetail(stage, preview, comparison, after, split) {
  const divider = comparison.querySelector('.divider');
  const bar = document.createElement('div');
  const modes = document.createElement('div');
  const help = document.createElement('small');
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
      const b=document.createElement('button');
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
  const stats = document.createElement('small');
  stats.style.display = 'block';
  stats.style.marginTop = '8px';
  stats.setAttribute('role','status');
  download.after(stats);
  let live=false, timer, encoding=false, queued=false;
  let source;
  let version = 0;
  if (!resizer && !converter) format.querySelector('[value="image/png"]').remove();
  if (!canEncodeWebP()) format.querySelector('[value="image/webp"]').remove();
  f('resize').hidden = !resizer;
  process.textContent = converter ? 'Convert image' : resizer ? 'Resize image' : 'Compress image';

  // Changing options, clearing or closing invalidates pending file reads and exports.
  function invalidate() {
    version++;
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
    f('quality-label').hidden = format.value === 'image/png';
    ws.querySelector('output').textContent = quality.value + '%';
    view.update(live);
    if (live) timer=setTimeout(convert,300);
  }

  function clear() {
    live=false;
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

  file.onchange = () => load(file.files[0]);
  f('choose').onclick = () => file.click();
  area.ondragover = event => event.preventDefault();
  area.ondrop = event => {
    event.preventDefault();
    load(event.dataTransfer.files[0]);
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

  process.onclick = ()=>convert(true);
  async function convert(manual=false) {
    if (!source) return;
    clearTimeout(timer);
    if (encoding) { queued=true; return; }
    encoding=true;
    const request = version;
    const type = format.value;
    process.disabled = true;
    nt.textContent = 'Preparing image…';
    try {
      const q = converter ? converter.normalizeQuality(quality.value,type) : quality.value/100;
      const blob = await exportImage(source.image, width.valueAsNumber, height.valueAsNumber, type, q);
      if (request !== version) return;
      download.href = URL.createObjectURL(blob);
      after.src = download.href;
      await after.decode();
      if (request !== version) return;
      live=true;
      comparison.hidden = false;
      view.update(false);
      download.download = converter ? converter.buildDownloadFilename(type) : 'mmt-image.' + type.split('/')[1];
      download.textContent = 'Download ' + fileSize(blob.size);
      process.hidden = true;
      download.hidden = false;
      if (manual) download.focus({preventScroll:true});
      const delta=(blob.size/source.size-1)*100;
      stats.textContent=after.naturalWidth+' × '+after.naturalHeight+' px · '+blob.size.toLocaleString()+' bytes · '+
        (delta===0?'Same size':Math.abs(delta).toFixed(1)+'% '+(delta<0?'smaller':'larger'));
      nt.textContent=converter ? converter.describeResult(source.type,type,source.size,blob.size)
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
  return ()=>{clear();view.close()};
}

window.MMT = window.MMT || {};
window.MMT.imageLib = { readImage, exportImage, fileSize, validDimensions, parseImageDimensions };
