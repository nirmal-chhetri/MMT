(() => {
  const {accept,limit,dimensions,readStrips,bmp}=window.MMT.pictureIO;
  function el(parent,tag='div',cls='',text=''){
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=text;
    parent.append(node);
    return node;
  }

  function render(canvas,image,s,crop,scale,opaque){
    const w=crop?s.w:s.W,h=crop?s.h:s.H;
    canvas.width=Math.max(1,Math.round(w*scale));
    canvas.height=Math.max(1,Math.round(h*scale));
    const g=canvas.getContext('2d',{willReadFrequently:true});
    g.scale(canvas.width/w,canvas.height/h);
    g.translate(s.W/2-(crop?s.x:0),s.H/2-(crop?s.y:0));
    g.rotate(s.turns*Math.PI/2);
    g.drawImage(image,-image.width/2,-image.height/2);
    const {light,contrast,effect}=s;
    if(effect||light!==100||contrast!==100)adjustPixels(g,light,contrast,effect);
    if(opaque){
      g.resetTransform();
      g.globalCompositeOperation='destination-over';
      g.fillStyle='white';
      g.fillRect(0,0,canvas.width,canvas.height);
    }
  }

  function adjustPixels(g,light,contrast,effect){
    // Use the same adjustment math even on browsers without canvas filters.
    const gain=light*contrast/10000,bias=127.5*(1-contrast/100);
    readStrips(g,(frame,top)=>{
      const p=frame.data;
      for(let i=0;i<p.length;i+=4){
        const r=p[i]*gain+bias,g=p[i+1]*gain+bias,b=p[i+2]*gain+bias;
        if(effect===1||effect===2){
          const y=.213*r+.715*g+.072*b;
          p[i]=p[i+1]=p[i+2]=effect===1?y:y>=128?255:0;
        }else if(effect===4){
          p[i]=.393*r+.769*g+.189*b;
          p[i+1]=.349*r+.686*g+.168*b;
          p[i+2]=.272*r+.534*g+.131*b;
        }else{
          p[i]=effect===3?255-r:r;
          p[i+1]=effect===3?255-g:g;
          p[i+2]=effect===3?255-b:b;
        }
      }
      g.putImageData(frame,0,top);
    });
  }

  function mount(root,ctx){
    const {preset,rotate,drag}=ctx.core;
    root.classList.add('photo');
    const button=(parent,label,fn)=>{
      const b=el(parent,'button','',label);
      b.onclick=fn;
      return b;
    };
    function field(parent,label,type,choices){
      const wrap=el(parent,'label','',label);
      const f=el(wrap,choices?'select':'input');
      if(choices)for(const name of choices)f.add(new Option(name));
      else f.type=type;
      return f;
    }
    let image,originalFile,s,initial,gesture,frame,revision=0,zoom=1,preview=false;
    const past=[],future=[];
    const file=el(root,'input');
    Object.assign(file,{type:'file',accept,hidden:true});
    const pick=()=>file.click();
    const drop=button(root,'',pick);
    drop.className='drop';
    drop.append(ctx.icon('image'));
    el(drop,'strong','','Choose an image or drop it here');
    el(drop,'small','','Up to 12 MiB · 16 megapixels · Stays on this device');

    const panel=document.createElement('div'),main=el(panel);
    panel.className='ph-panel';
    const bar=el(main,'div','ph-bar');
    const undo=button(bar,'Undo',()=>travel(past,future));
    const redo=button(bar,'Redo',()=>travel(future,past));
    button(bar,'Reset',()=>{zoom=1;commit(initial)});
    const view=button(bar,'Preview',()=>{preview=!preview;zoom=1;draw()});
    view.className='ph-view';
    view.prepend(ctx.icon('eye'));
    const stage=el(main,'div','ph-stage'),sheet=el(stage,'div','ph-sheet');
    stage.tabIndex=0;
    stage.setAttribute('role','group');
    stage.setAttribute('aria-label','Image preview. Use arrow keys to pan when zoomed in.');
    const canvas=el(sheet,'canvas','large'),mask=el(sheet,'div','ph-mask');
    const shade=el(mask),box=el(sheet,'div','ph-box');
    box.tabIndex=0;
    box.setAttribute('role','group');
    box.setAttribute('aria-label','Crop area. Use arrow keys to move, Shift for ten pixels.');
    for(const edge of ['n','e','s','w','nw','ne','sw','se']){
      const handle=el(box,'i');
      handle.dataset.edge=edge;
      handle.style.left=edge.includes('w')?'0':edge.includes('e')?'100%':'50%';
      handle.style.top=edge.includes('n')?'0':edge.includes('s')?'100%':'50%';
      handle.style.cursor=edge+'-resize';
    }
    const tools=el(main,'div','ph-bar'),size=el(tools,'strong');
    tools.setAttribute('role','group');
    tools.setAttribute('aria-label','Image size and zoom');
    size.setAttribute('role','status');
    const minus=button(tools,'−',()=>magnify(zoom/2));
    minus.setAttribute('aria-label','Zoom out');
    const fitView=button(tools,'Fit',()=>magnify(1));
    const plus=button(tools,'+',()=>magnify(zoom*2));
    plus.setAttribute('aria-label','Zoom in');
    const pan=button(tools,'Pan',()=>{box.classList.toggle('pan');layout()});
    const hint=el(main,'small');
    const side=el(panel,'div','ph-side');
    el(side,'strong','','Aspect ratio');
    const ratios=el(side,'div','ph-ratios');
    const options=['','1:1','4:3','3:4','16:9','9:16'];
    options.forEach(r=>button(ratios,r||'Free',()=>commit(preset(s,r))));
    const turns=el(side,'div','ph-bar');
    button(turns,'↶ Rotate left',()=>commit(rotate(s,-1))).setAttribute('aria-label','Rotate left');
    button(turns,'↷ Rotate right',()=>commit(rotate(s,1))).setAttribute('aria-label','Rotate right');
    const exact=el(side,'details');
    el(exact,'summary','','Exact crop in pixels');
    const grid=el(exact,'div','ph-grid');
    const keys=['x','y','w','h'];
    const error=el(exact,'small');
    error.setAttribute('role','alert');
    el(exact,'small','','Changing width or height switches to Free.');
    const fields=['Left','Top','Width','Height'].map((label,i)=>{
      const f=field(grid,label,'number');
      f.min=i<2?0:1;f.required=true;
      function draft(){
        const r={...s,[keys[i]]:f.valueAsNumber};
        // Let the user set the origin first, even with a full-size frame.
        r.w=Math.min(r.w,s.W-r.x);
        r.h=Math.min(r.h,s.H-r.y);
        if(r.w!==s.w||r.h!==s.h)r.ratio='';
        return r;
      }
      f.oninput=()=>{
        if(!image)return;
        invalidate();
        error.textContent=f.validity.valid?'':'Enter a whole number from '+f.min+' to '+f.max+'. ';
        if(f.validity.valid){
          const r=draft();
          if(preview){
            preview=false;zoom=1;box.hidden=mask.hidden=false;
            view.lastChild.textContent='Preview';layout();paint(s);
          }
          position(r,false);
        }
      };
      f.onchange=()=>{
        if(image&&f.validity.valid)commit(draft());
      };
      f.onblur=()=>{if(image&&f.validity.valid&&save.disabled)draw()};
      f.onkeydown=e=>{if(e.key==='Enter')f.blur();if(e.key==='Escape')draw()};
      return f;
    });
    const adjust=el(side,'details');
    el(adjust,'summary','','Adjust & filter');
    const effects=field(adjust,'Effect',null,['None','Grayscale','Black and white','Invert','Sepia']);
    effects.onchange=()=>commit({...s,effect:effects.selectedIndex},false);
    const sliders=['light','contrast'].map((key,i)=>{
      const name=i?'Contrast':'Brightness';
      const f=field(adjust,name,'range');
      f.setAttribute('aria-label',name);
      const value=el(f.parentNode,'span');
      f.before(value);
      f.max=200;
      f.oninput=()=>{
        invalidate();
        value.textContent=f.value+'%';
        cancelAnimationFrame(frame);
        frame=requestAnimationFrame(()=>paint({...s,[key]:+f.value}));
      };
      f.onchange=()=>commit({...s,[key]:+f.value},false);
      return f;
    });
    const format=field(side,'Output',null,canEncodeWebP()?['PNG','JPEG','WebP','BMP']:['PNG','JPEG','BMP']);
    const opaque=()=>['JPEG','BMP'].includes(format.value);
    format.onchange=draw;
    const save=button(side,'Download image',download);
    save.className='primary';
    const flow=window.MMT.imageWorkflow(side,()=>{
      const out=document.createElement('canvas');
      render(out,image,s,true,1,opaque());
      return out;
    });
    function invalidate(){revision++;save.disabled=true;flow()}
    window.MMT.photoProject?.({root,side,ctx,load,read:()=>({file:originalFile,state:s,format:format.value,revision,valid:image&&!save.disabled})});
    const files=el(side,'div','ph-bar');
    button(files,'Replace image',pick);
    button(files,'Clear',()=>{clear();drop.focus()});

    function commit(next,crop=true){
      if(crop){preview=false;box.classList.remove('pan')}
      if(JSON.stringify(s)!==JSON.stringify(next)){
        past.push(s);
        if(past.length>60)past.shift();
        future.length=0;
        s=next;
      }
      draw();
    }
    function travel(from,to){
      if(!from.length)return;
      to.push(s);s=from.pop();
      draw();
    }
    function magnify(z){
      zoom=z;layout();
      stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;
      stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2;
    }
    function layout(){
      if(!image)return;
      const w=preview?s.w:s.W,h=preview?s.h:s.H;
      const fit=Math.min((stage.clientWidth-44)/w,(stage.clientHeight-44)/h);
      sheet.style.width=w*fit*zoom+'px';
      sheet.style.height=h*fit*zoom+'px';
      minus.disabled=zoom===1;plus.disabled=zoom===8;
      fitView.setAttribute('aria-pressed',zoom===1);
      pan.hidden=preview||zoom===1;
      if(pan.hidden)box.classList.remove('pan');
      const panning=box.classList.contains('pan');
      pan.setAttribute('aria-pressed',panning);
      stage.classList.toggle('panning',panning||preview&&zoom>1);
      hint.textContent=panning?'Drag to pan. Tap Pan again to resume cropping.':
        preview?'Preview of the cropped image. Choose Edit crop to adjust.':
        'Drag the handles to crop or the center to move.';
      position(gesture?.next||s,false);
    }
    function position(r,sync=true){
      const {x,y,w,h,W,H}=r;
      for(const node of [box,shade]){
        Object.assign(node.style,{left:100*x/W+'%',top:100*y/H+'%',width:100*w/W+'%',height:100*h/H+'%'});
      }
      size.textContent=w+' × '+h+' px';
      box.classList.toggle('full',w===W&&h===H);
      if(sync)fields.forEach((f,i)=>{f.value=r[keys[i]];f.max=[W-1,H-1,W-x,H-y][i]});
    }
    let painted;
    function paint(r){
      if(!image)return;
      // Moving the crop overlay leaves the underlying bitmap unchanged.
      const key=[r.turns,r.light,r.contrast,r.effect,opaque(),preview,
        ...(preview?[r.x,r.y,r.w,r.h]:[])].join(',');
      if(key===painted)return;
      painted=null;
      const area=preview?r.w*r.h:r.W*r.H;
      render(canvas,image,r,preview,Math.min(1,Math.sqrt(1600000/area)),opaque());
      painted=key;
    }
    function draw(){
      if(!image)return;
      invalidate();
      gesture=null;
      cancelAnimationFrame(frame);
      ctx.setNotice('');
      box.hidden=mask.hidden=preview;
      view.lastChild.textContent=preview?'Edit crop':'Preview';
      undo.disabled=!past.length;redo.disabled=!future.length;
      effects.selectedIndex=s.effect;
      error.textContent='';
      sliders.forEach((f,i)=>{
        f.value=i?s.contrast:s.light;
        f.previousSibling.textContent=f.value+'%';
      });
      options.forEach((r,i)=>{
        const b=ratios.children[i];
        b.disabled=!preset(s,r);
        b.setAttribute('aria-pressed',s.ratio===r);
      });
      layout();position(s);
      try{paint(s);save.disabled=false;flow(s.w,s.h)}
      catch{save.disabled=true;ctx.setNotice('Cannot preview this image. Try a smaller file.')}
    }
    // Touch uses native scrolling in pan mode. A mouse can grab the page too.
    let grab;
    stage.onpointerdown=e=>{
      if(!stage.classList.contains('panning')||e.pointerType!=='mouse'||e.button)return;
      stage.setPointerCapture(e.pointerId);
      grab={x:e.clientX+stage.scrollLeft,y:e.clientY+stage.scrollTop};
    };
    stage.onpointermove=e=>{
      if(grab)stage.scrollTo(grab.x-e.clientX,grab.y-e.clientY);
    };
    stage.onlostpointercapture=()=>{grab=null};
    box.onpointerdown=e=>{
      if(gesture||e.button!==0||box.classList.contains('pan'))return;
      box.setPointerCapture(e.pointerId);
      gesture={id:e.pointerId,x:e.clientX,y:e.clientY,edge:e.target.dataset.edge,
        bounds:sheet.getBoundingClientRect(),next:s};
      invalidate();
    };
    box.onpointermove=e=>{
      const g=gesture;
      if(!g||g.id!==e.pointerId)return;
      g.next=drag(s,g.edge,(e.clientX-g.x)*s.W/g.bounds.width,(e.clientY-g.y)*s.H/g.bounds.height);
      position(g.next);
    };
    box.onpointerup=e=>{
      if(gesture?.id===e.pointerId)commit(gesture.next);
    };
    box.onlostpointercapture=box.onpointercancel=e=>{
      if(gesture?.id===e.pointerId)draw();
    };
    box.onkeydown=e=>{
      if(e.key==='Escape')return draw();
      const i=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);
      if(i<0)return;
      e.preventDefault();
      const d=(i%2?1:-1)*(e.shiftKey?10:1);
      commit(drag(s,'',i<2?d:0,i<2?0:d));
    };
    panel.onkeydown=e=>{
      if(e.target.tagName==='INPUT'||!(e.ctrlKey||e.metaKey))return;
      const key=e.key.toLowerCase();
      if(key==='z'||key==='y'){
        e.preventDefault();
        (e.shiftKey||key==='y'?redo:undo).click();
      }
    };
    function clear(){
      invalidate();gesture=grab=originalFile=null;
      cancelAnimationFrame(frame);
      painted=null;
      image?.close();image=s=initial=null;
      past.length=future.length=0;
      file.value='';canvas.width=canvas.height=1;
      panel.remove();drop.hidden=false;preview=false;zoom=1;
      exact.open=adjust.open=false;format.selectedIndex=0;
      ctx.setNotice('');
    }
    async function load(f,project){
      if(!f)return;
      if(!project)clear();
      let id=++revision,b;
      ctx.setNotice('Opening image…');
      function check(b){
        if(!b||!b.width||!b.height)throw Error('Choose a supported image such as PNG or JPEG.');
        if(b.width*b.height>16000000||Math.max(b.width,b.height)>8192)
          throw Error('Use up to 16 megapixels with sides up to 8192 px.');
      }
      try{
        if(f.size>limit)throw Error('Choose an image up to 12 MiB.');
        check(await dimensions(f));
        if(id!==revision)return;
        b=await createImageBitmap(f);
        if(id!==revision)return b.close();
        check(b);
        const {width:W,height:H}=b;
        if(project){
          const state=project.state,odd=state.turns%2;
          if(state.W!==(odd?H:W)||state.H!==(odd?W:H))throw Error('Unsupported project dimensions.');
          clear();id=revision;
        }
        image=b;
        s=initial={W,H,w:W,h:H,x:0,y:0,turns:0,light:100,contrast:100,effect:0,ratio:''};
        if(project?.state){
          s=project.state;
          format.value=project.format;
          if(!format.value&&project.format==='WebP')format.value='PNG';
        }
        originalFile=f;
        root.append(panel);drop.hidden=true;
        draw();
        if(project?.format==='WebP'&&format.value==='PNG')ctx.setNotice('WebP unavailable. Output set to PNG.');
        view.focus({preventScroll:true});
      }catch(e){
        if(id!==revision)return;
        if(b&&b===image)clear();else b?.close();
        ctx.setNotice(e.name==='Error'?e.message:'Cannot open this image. Try a PNG or JPEG.');
      }
    }
    async function download(){
      const id=revision,out=document.createElement('canvas'),ext=format.value.toLowerCase();
      const type='image/'+ext;
      save.disabled=true;
      try{
        render(out,image,s,true,1,opaque());
        const blob=ext==='bmp'?bmp(out):await new Promise(done=>out.toBlob(done,type,.94));
        if(id!==revision)return;
        if(blob?.type!==type)throw Error();
        const a=document.createElement('a');
        a.href=URL.createObjectURL(blob);a.download='image.'+ext;a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      }catch{if(id===revision)ctx.setNotice('Cannot export. Try a smaller crop or PNG.')}
      finally{out.width=out.height=1;if(id===revision)save.disabled=false}
    }
    file.onchange=()=>load(file.files[0]);
    drop.ondragover=e=>e.preventDefault();
    drop.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0])};
    const observer=new ResizeObserver(layout);
    observer.observe(stage);
    clear();
    return ()=>{observer.disconnect();clear()};
  }
  (window.MMT.panels??={})['photo-editor']={mount};
})();
