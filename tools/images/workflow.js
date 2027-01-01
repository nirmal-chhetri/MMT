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

// Each step reads the previous encoded result. The original crop is rendered
// at full resolution only when requested, never from the scaled preview.
(window.MMT ??= {}).imageWorkflow = (parent,original) => {
  function add(tag,text='',host=panel){
    const node=document.createElement(tag);
    node.textContent=text;
    host.append(node);
    return node;
  }
  const panel=add('div','',parent);
  panel.className='workflow';
  const title=add('small','Continue with this image');
  title.style.width='100%';
  const link=add('a');
  link.className='link';
  let version=0,result,step=0,w,h;
  const tasks=['Compress','Resize','Convert'];
  tasks.forEach((name,i)=>{add('button',name).onclick=()=>edit(i)});
  const restart=add('button','Start over');
  const editor=add('div');
  editor.className='workflow';
  const status=add('small');
  status.setAttribute('aria-live','polite');

  function reset(width,height){
    version++;
    if(result)URL.revokeObjectURL(link.href);
    result=null;step=0;
    w=width;h=height;
    panel.hidden=!w;
    restart.hidden=link.hidden=editor.hidden=true;
    link.removeAttribute('href');
    link.removeAttribute('download');
    link.textContent='';
    editor.replaceChildren();
    status.textContent='';
  }
  reset();
  function edit(i){
    version++;
    editor.replaceChildren();
    editor.hidden=false;
    status.textContent='';
    const width=add('input','',add('label','New width (px)',editor));
    Object.assign(width,{type:'number',value:w,min:1,max:16384});
    width.parentNode.hidden=i!==1;
    const format=add('select','',add('label','Next format',editor));
    for(const name of ['JPEG','PNG','WebP']){
      if((name==='PNG'&&!i)||(name==='WebP'&&!canEncodeWebP()))continue;
      format.add(new Option(name,'image/'+name.toLowerCase()));
    }
    if(i)format.value='image/png';
    const quality=add('input','',add('label','Quality (%)',editor));
    Object.assign(quality,{type:'number',min:10,max:100,value:80});
    format.onchange=()=>{quality.parentNode.hidden=format.value==='image/png'};
    format.onchange();
    const apply=add('button','Apply '+['compression','resize','conversion'][i],editor);
    const cancel=add('button','Cancel',editor);
    cancel.onclick=()=>{version++;editor.hidden=true;status.textContent=''};
    editor.oninput=()=>{version++;apply.disabled=false;status.textContent=''};
    (i===1?width:format).focus();
    apply.onclick=async()=>{
      const id=++version,type=format.value,x=width.valueAsNumber,y=Math.max(1,Math.round(x*h/w));
      let image;
      try{
        if(type!=='image/png'&&(!quality.value||!quality.checkValidity()))throw Error('Choose 10 to 100%.');
        if(!validDimensions(x,y))throw Error('Choose a whole width up to 16 megapixels and 16,384 px per side.');
        apply.disabled=true;
        status.textContent='Preparing image…';
        image=result?await createImageBitmap(result):original();
        if(id!==version)return;
        const blob=await exportImage(image,x,y,type,quality.value/100);
        if(id!==version)return;
        if(result)URL.revokeObjectURL(link.href);
        result=blob;w=x;h=y;
        link.href=URL.createObjectURL(blob);
        const ext=type.slice(6);
        link.download='mmt-step-'+(++step)+'.'+ext;
        link.textContent='Download '+ext.toUpperCase()+' · '+w+' × '+h+' · '+fileSize(blob.size);
        restart.hidden=link.hidden=false;
        editor.hidden=true;
        status.textContent='Step '+step+' complete. Continue from this result.';
        link.focus();
      }catch(e){
        if(id===version){status.textContent=e.message;apply.disabled=false}
      }finally{
        image?.close?.();
        if(image instanceof HTMLCanvasElement)image.width=image.height=0;
      }
    };
  }
  return (width,height)=>{
    restart.onclick=()=>reset(width,height);
    reset(width,height);
  };
};
