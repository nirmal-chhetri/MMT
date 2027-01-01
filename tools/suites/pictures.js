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
  function history(root,signal,actions,restore){
    const past=[],future=[];
    const undo=button('Undo',()=>travel(past,future)),redo=button('Redo',()=>travel(future,past));
    function sync(){undo.disabled=!past.length;redo.disabled=!future.length}
    function travel(from,to){
      const edit=from.pop();
      if(!edit)return;
      to.push(edit);
      restore(edit,from===past);
      sync();
    }
    actions.append(undo,redo);
    root.addEventListener('keydown',e=>{
      if(!(e.ctrlKey||e.metaKey)||e.altKey||e.target.matches('input:not([type=range]),textarea'))return;
      const key=e.key.toLowerCase();
      if(key==='z'||key==='y'){
        e.preventDefault();
        (key==='y'||e.shiftKey?redo:undo).click();
      }
    },{signal});
    sync();
    return {push(edit){past.push(edit);future.length=0;sync();return past.length>40?past.shift():null},
      clear(){past.length=future.length=0;sync()}};
  }
  register('paint',(root,ctx)=>{
    const controls=element('div','','fields');
    const color=field(controls,'Brush',{type:'color',value:'#2456da'});
    const width=field(controls,'Width',{type:'range',min:1,max:90,value:10});
    const mode=choice(controls,'Mode',['Brush','Eraser']);
    const canvas=element('canvas','','large'),p=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=1200;canvas.height=800;
    function clear(){p.fillStyle='white';p.fillRect(0,0,1200,800);}
    clear();
    // Store strokes instead of 40 full-size pixel buffers.
    const base=element('canvas'),strokes=[],actions=element('div','','panel-actions');
    base.width=canvas.width;base.height=canvas.height;
    let stroke,revision=0;
    function line(g,s,i){
      const [x,y]=s.points[i];
      g.strokeStyle=s.color;g.lineWidth=s.width;g.lineCap='round';
      g.beginPath();g.moveTo(...(s.points[i-1]||[x-.01,y]));g.lineTo(x,y);g.stroke();
    }
    function paint(g,s){
      if(s.clear){g.clearRect(0,0,1200,800);return}
      for(let i=0;i<s.points.length;i++)line(g,s,i);
    }
    const edits=history(root,ctx.signal,actions,(s,back)=>{
      stroke=null;revision++;
      if(back)strokes.pop();else strokes.push(s);
      clear();p.drawImage(base,0,0);
      for(const item of strokes)paint(p,item);
    });
    function record(s){
      revision++;strokes.push(s);
      const oldest=edits.push(s);
      if(oldest){strokes.shift();paint(base.getContext('2d'),oldest)}
    }
    canvas.onpointerdown=e=>{
      if(!e.isPrimary||e.button)return;
      canvas.focus({preventScroll:true});
      canvas.setPointerCapture(e.pointerId);
      stroke={color:mode.selectedIndex?'white':color.value,width:+width.value,points:[where(canvas,e)]};
      record(stroke);line(p,stroke,0);
    };
    canvas.onpointermove=e=>{
      if(!stroke||!canvas.hasPointerCapture(e.pointerId))return;
      if(stroke.points.length>=8192){
        stroke={...stroke,points:stroke.points.slice(-1)};
        record(stroke);
      }
      stroke.points.push(where(canvas,e));line(p,stroke,stroke.points.length-1);
    };
    canvas.onlostpointercapture=()=>{stroke=null};
    actions.append(button('Clear',()=>{record({clear:true});clear()}),button('Download PNG',()=>{
      const id=revision;
      canvas.toBlob(blob=>{
        if(ctx.signal.aborted||revision!==id)return;
        if(blob)download(blob,'drawing.png');else ctx.setNotice('PNG export failed. Try another browser.');
      });
    },true));
    canvas.tabIndex=-1;
    canvas.setAttribute('aria-label','Drawing area');
    root.append(controls,canvas,actions);
  });
  register('photo-collage color-from-image raster-converter',(root,ctx)=>{
    const collage=ctx.id==='photo-collage',picker=ctx.id==='color-from-image';
    const input=field(root,collage?'Choose up to 9 images · 12 MiB total':'Choose image · 12 MiB maximum',{type:'file',accept,multiple:collage});
    const controls=element('div','','fields');
    const format=choice(controls,'Output',canEncodeWebP()?['PNG','JPEG','WebP','BMP']:['PNG','JPEG','BMP']);
    const columns=collage && choice(controls,'Columns',[2,3,1]);
    const canvas=element('canvas','','large'),pen=canvas.getContext('2d',{willReadFrequently:true});
    const sample=element('pre','','answer');
    const layout=element('div','','fields'),actions=element('div','','panel-actions');
    const photo=choice(layout,'Adjust photo',[]);
    const sliders=['Zoom (%)','Horizontal position (%)','Vertical position (%)'].map((label,i)=>
      field(layout,label,{type:'range',min:i?0:100,max:i?100:300}));
    const centered=()=>[100,50,50];
    let crops=[],start;
    const edits=history(root,ctx.signal,actions,({index,before,after},back)=>{
      crops[index]=back?before:after;photo.selectedIndex=index;sync();draw();
    });
    function sync(){
      const values=crops[photo.selectedIndex];
      if(!values)return;
      sliders.forEach((f,i)=>f.value=values[i]);
      const {width,height}=images[photo.selectedIndex];
      sliders[1].disabled=values[0]===100&&width<=height;
      sliders[2].disabled=values[0]===100&&height<=width;
      start=values;
    }
    function update(values){
      const index=photo.selectedIndex;
      if(!start||index<0)return;
      if(start.some((v,i)=>v!==values[i]))edits.push({index,before:start,after:values});
      crops[index]=values;sync();draw();
    }
    photo.onchange=sync;
    layout.oninput=e=>{
      if(!sliders.includes(e.target))return;
      crops[photo.selectedIndex]=sliders.map(f=>+f.value);
      draw();
    };
    for(const f of sliders)f.onchange=()=>update(sliders.map(s=>+s.value));
    actions.append(button('Reset crop',()=>update(centered())));
    canvas.classList.add('scrollable');
    if(collage)canvas.onclick=e=>{
      const [x,y]=where(canvas,e);
      const index=Math.floor(y/600)*(canvas.width/600)+Math.floor(x/600);
      if(crops[index]){photo.selectedIndex=index;sync();sliders[0].focus({preventScroll:true})}
    };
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
          const [zoom,x,y]=crops[i],size=Math.min(img.width,img.height)*100/zoom;
          pen.drawImage(img,(img.width-size)*x/100,(img.height-size)*y/100,size,size,i*600%canvas.width+5,Math.floor(i*600/canvas.width)*600+5,590,590);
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
      layout.hidden=actions.hidden=true;
      edits.clear();crops=[];start=null;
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
        images=next;
        if(collage){
          crops=images.map(centered);
          photo.replaceChildren(...images.map((_,i)=>new Option('Photo '+(i+1),i)));
          layout.hidden=actions.hidden=false;sync();
        }
        draw();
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
    }else{
      root.append(controls,canvas);
      if(collage){
        layout.hidden=actions.hidden=true;
        root.append(layout,actions);
      }
      root.append(save);
    }
    return release;
  });
})();
