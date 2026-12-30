(() => {
  const {register,button,field,element,choice,download,requireValue:check}=window.MMT.utilities;
  const {accept,limit,dimensions,bmp}=window.MMT.pictureIO;
  const where=(canvas,e)=>{
    const b=canvas.getBoundingClientRect();
    return [Math.floor((e.clientX-b.left)*canvas.width/b.width),Math.floor((e.clientY-b.top)*canvas.height/b.height)];
  };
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
  register('photo-collage color-from-image raster-converter',(root,ctx)=>{
    const collage=ctx.id==='photo-collage',picker=ctx.id==='color-from-image';
    const input=field(root,collage?'Choose up to 9 images · 12 MiB total':'Choose image · 12 MiB maximum',{type:'file',accept,multiple:collage});
    const controls=element('div','','fields');
    const format=choice(controls,'Output',['PNG','JPEG','WebP','BMP']);
    const columns=collage && choice(controls,'Columns',[2,3,1]);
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
        pen.fillStyle='white';pen.fillRect(0,0,canvas.width,canvas.height);
        images.forEach((img,i)=>{
          const size=Math.min(img.width,img.height);
          pen.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,i*600%canvas.width+5,Math.floor(i*600/canvas.width)*600+5,590,590);
        });
      }else{
        canvas.width=b.width;canvas.height=b.height;
        if(['JPEG','BMP'].includes(format.value)){pen.fillStyle='white';pen.fillRect(0,0,canvas.width,canvas.height);}
        pen.drawImage(b,0,0);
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
