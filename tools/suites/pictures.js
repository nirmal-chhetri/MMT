(() => {
  const {register,button,field,element,choice,download,requireValue:check}=window.MMT.utilities;
  const accept='.png,.jpeg,.jpg,.webp,.bmp,.gif,.heic,.heif';
  const limit=12*1024**2;
  async function dimensions(file) {
    const b=new Uint8Array(await file.slice(0,262144).arrayBuffer());
    const v=new DataView(b.buffer),sig=(offset,n=4)=>String.fromCharCode(...b.subarray(offset,offset+n));
    if(b.length<26)return null;
    if(sig(0)==='GIF8')return {width:v.getUint16(6,true),height:v.getUint16(8,true)};
    if(sig(0,2)==='BM' && v.getUint32(14,true)>=40)return {width:v.getInt32(18,true),height:Math.abs(v.getInt32(22,true))};
    if(sig(4)==='ftyp' && /^(heic|heix|mif1|hevc|msf1)$/.test(sig(8))){
      let size;
      for(let i=8;i+16<=b.length;i++){
        if(b[i]!==105 || sig(i)!=='ispe' || v.getUint32(i-4)!==20)continue;
        const width=v.getUint32(i+8),height=v.getUint32(i+12);
        if(!size || width*height>size.width*size.height)size={width,height};
      }
      return size;
    }
    const type=v.getUint16(0)===0xffd8?'jpeg':v.getUint32(0)===0x89504e47?'png':
      sig(0)==='RIFF' && sig(8)==='WEBP'?'webp':'';
    return parseImageDimensions('image/'+type,b);
  }
  const where=(canvas,e)=>{
    const b=canvas.getBoundingClientRect();
    return [Math.floor((e.clientX-b.left)*canvas.width/b.width),Math.floor((e.clientY-b.top)*canvas.height/b.height)];
  };
  function bmp(canvas){
    const w=canvas.width,h=canvas.height,row=(w*3+3)&~3;
    const data=new Uint8Array(54+row*h),header=new DataView(data.buffer);
    data.set([66,77]);
    for(const [k,v] of [[2,data.length],[10,54],[14,40],[18,w],[22,h],[34,row*h]])header.setUint32(k,v,true);
    header.setUint16(26,1,true);header.setUint16(28,24,true);
    const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const pos=54+(h-y-1)*row+x*3,i=(y*w+x)*4;
      data[pos]=pixels[i+2];data[pos+1]=pixels[i+1];data[pos+2]=pixels[i];
    }
    return new Blob([data],{type:'image/bmp'});
  }
  register('image-base64',(root,ctx)=>{
    const input=field(root,'Image up to 3 MiB',{type:'file',accept:'.png,.jpeg,.jpg,.webp,.bmp,.gif'});
    const text=field(root,'Base64 or image data URL',{rows:6,maxLength:4300000,spellcheck:false},'textarea');
    let revision=0;
    text.oninput=()=>{revision++;ctx.setNotice('');};
    input.onchange=async()=>{
      const id=++revision;
      text.value='';
      const f=input.files[0];if(!f)return;
      if(f.size>3*1024**2)return ctx.setNotice('Use a file up to 3 MiB.');
      const bytes=new Uint8Array(await f.arrayBuffer());
      if(id!==revision || ctx.signal.aborted)return;
      let data='';
      for(let i=0;i<bytes.length;i+=8192)data+=String.fromCharCode(...bytes.subarray(i,i+8192));
      text.value=btoa(data);ctx.setNotice('');
    };
    root.append(button('Copy Base64',()=>ctx.copyResult(text)),button('Decode and download image',()=>{
      try{
        const data=atob(text.value.trim().replace(/^data:image\/[\w+.-]+;base64,/i,''));
        const ext=data.startsWith('\x89PNG\r\n\x1a\n')?'png':data.startsWith('\xff\xd8\xff')?'jpeg':data.startsWith('GIF8')?'gif':
          data.startsWith('BM')?'bmp':data.startsWith('RIFF') && data.slice(8,12)==='WEBP'?'webp':'';
        if(!ext || data.length>3*1024**2)throw Error();
        download(new Blob([Uint8Array.from(data,c=>c.charCodeAt(0))],{type:'image/'+ext}),'image.'+ext);
      }catch{ctx.setNotice('Enter valid PNG, JPEG, BMP, GIF or WebP data up to 3 MiB.');}
    },true));
  });
  register('paint',(root)=>{
    const controls=element('div','','fields');
    const color=field(controls,'Brush',{type:'color',value:'#2456da'});
    const width=field(controls,'Width',{type:'range',min:1,max:90,value:10});
    const mode=choice(controls,'Mode',['Brush','Eraser']);
    const canvas=element('canvas','','large'),p=canvas.getContext('2d');
    canvas.width=1200;canvas.height=800;
    function clear(){p.fillStyle='white';p.fillRect(0,0,1200,800);}
    clear();
    let last;
    function draw(e){
      const [x,y]=where(canvas,e);
      p.strokeStyle=mode.selectedIndex?'white':color.value;p.lineWidth=+width.value;p.lineCap='round';
      p.beginPath();p.moveTo(...(last||[x-.01,y]));p.lineTo(x,y);p.stroke();last=[x,y];
    }
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=null;draw(e);};
    canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))draw(e);};
    root.append(controls,canvas,button('Download PNG',()=>canvas.toBlob(blob=>download(blob,'drawing.png')),true),
      button('Clear',()=>{if(confirm('Clear this drawing?'))clear();}));
  });
  register('photo-editor photo-collage color-from-image raster-converter',(root,ctx)=>{
    const collage=ctx.id==='photo-collage',picker=ctx.id==='color-from-image',edit=ctx.id==='photo-editor';
    const input=field(root,collage?'Choose up to 9 images · 12 MiB total':'Choose image · 12 MiB maximum',{type:'file',accept,multiple:collage});
    const controls=element('div','','fields');
    const format=choice(controls,'Output',['PNG','JPEG','WebP','BMP']);
    const columns=collage && choice(controls,'Columns',[2,3,1]);
    let rotate,effect,light,contrast,crops;
    if(edit){
      rotate=choice(controls,'Rotate clockwise',['0','90','180','270']);
      effect=choice(controls,'Effect',['None','Grayscale','Black and white','Invert','Sepia']);
      light=field(controls,'Brightness (%)',{type:'range',min:0,max:200,value:100});
      contrast=field(controls,'Contrast (%)',{type:'range',min:0,max:200,value:100});
      crops=['Left','Top','Right','Bottom'].map(s=>field(controls,'Crop '+s+' (%)',{type:'number',min:0,max:99,value:0}));
    }
    const canvas=element('canvas','','large'),pen=canvas.getContext('2d',{willReadFrequently:true});
    const sample=element('pre','','answer');
    let revision=0,images=[];
    const save=button('Download image',()=>{
      const ext=format.value.toLowerCase(),type='image/'+ext;
      if(ext==='bmp')return download(bmp(canvas),'image.bmp');
      const id=revision;
      canvas.toBlob(blob=>{
        if(id!==revision || ctx.signal.aborted)return;
        if(blob?.type!==type)return ctx.setNotice('Choose a supported format such as PNG.');
        download(blob,'image.'+ext);
      },type,.94);
    },true);
    function reset(){
      canvas.hidden=save.disabled=true;sample.textContent='';canvas.width=1;ctx.setNotice('');
    }
    function release(){images.forEach(b=>b.close());images=[];}
    function draw(){
      if(!images.length)return;
      ++revision;reset();
      const b=images[0];
      if(collage){
        const cols=Math.min(images.length,+columns.value);
        canvas.width=600*cols;canvas.height=600*Math.ceil(images.length/cols);
      }else{
        if(edit && crops.some(c=>!c.value || !c.validity.valid))return ctx.setNotice('Use whole percentages from 0 to 99.');
        const [l,t,r,d]=edit?crops.map(c=>+c.value):[0,0,0,0];
        const w=Math.round(b.width*(100-l-r)/100),h=Math.round(b.height*(100-t-d)/100);
        if(w<1 || h<1)return ctx.setNotice('Leave a visible area after cropping.');
        const angle=edit?+rotate.value:0;
        canvas.width=angle%180?h:w;canvas.height=angle%180?w:h;
        if(['JPEG','BMP'].includes(format.value)){pen.fillStyle='white';pen.fillRect(0,0,canvas.width,canvas.height);}
        pen.translate(canvas.width/2,canvas.height/2);pen.rotate(angle*Math.PI/180);
        if(edit){
          if(!('filter' in pen))return ctx.setNotice('Image filters require canvas filter support.');
          const filter=['','grayscale(1)','grayscale(1)','invert(1)','sepia(1)'][effect.selectedIndex];
          pen.filter='brightness('+light.value+'%) contrast('+contrast.value+'%) '+filter;
        }
        pen.drawImage(b,b.width*l/100,b.height*t/100,w,h,-w/2,-h/2,w,h);
        if(edit && effect.selectedIndex===2){
          const frame=pen.getImageData(0,0,canvas.width,canvas.height);
          for(let i=0;i<frame.data.length;i+=4)frame.data[i]=frame.data[i+1]=frame.data[i+2]=frame.data[i]>127?255:0;
          pen.putImageData(frame,0,0);
        }
      }
      if(collage){
        pen.fillStyle='white';pen.fillRect(0,0,canvas.width,canvas.height);
        images.forEach((img,i)=>{
          const size=Math.min(img.width,img.height);
          pen.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,i*600%canvas.width+5,Math.floor(i*600/canvas.width)*600+5,590,590);
        });
      }
      save.disabled=canvas.hidden=false;
      ctx.setNotice(picker?'Tap a pixel to sample it.':canvas.width+' × '+canvas.height+' px');
    }
    input.onchange=async()=>{
      const id=++revision;
      reset();release();
      const files=[...input.files],next=[];
      try{
        check(files.length>0 && files.length<=9 && files.reduce((s,f)=>s+f.size,0)<=limit,'Choose up to nine images within 12 MiB total.');
        let area=0;
        for(const f of files){
          const size=await dimensions(f);
          if(ctx.signal.aborted || revision!==id)throw Error();
          check(size && size.width>0 && size.height>0,'Cannot read image dimensions. Try a PNG or JPEG.');
          check(area+size.width*size.height<=16000000 && Math.max(size.width,size.height)<=8192,'Use at most 16 megapixels in total with sides up to 8192 px.');
          const img=await createImageBitmap(f);
          next.push(img);
          if(ctx.signal.aborted || revision!==id)throw Error();
          area+=img.width*img.height;
          check(area<=16000000 && Math.max(img.width,img.height)<=8192,'Use at most 16 megapixels in total with sides up to 8192 px.');
        }
        images=next;draw();
      }catch(e){
        next.forEach(b=>b.close());images=images===next?[]:images;
        if(id===revision && !ctx.signal.aborted)ctx.setNotice(e.name==='Error'?e.message:'Cannot decode this image. Try a PNG or JPEG.');
      }
    };
    controls.oninput=draw;
    reset();
    if(picker){
      canvas.onclick=e=>{
        const [x,y]=where(canvas,e),[r,g,b]=pen.getImageData(x,y,1,1).data;
        sample.textContent='#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('')+' · rgb('+[r,g,b].join(', ')+')';
      };
      root.append(canvas,sample,button('Copy color',()=>ctx.copyResult(sample)));
    }else root.append(controls,canvas,save);
    return release;
  });
})();
