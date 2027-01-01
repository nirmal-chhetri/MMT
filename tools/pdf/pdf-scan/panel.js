(() => {
  'use strict';
  const mmt=window.MMT ||= {};
  mmt.panels ||= {};
  mmt.panels['pdf-scan']={mount};

  function add(parent,tag,text='',cls='') {
    const el=document.createElement(tag);
    el.textContent=text;
    el.className=cls;
    parent.append(el);
    return el;
  }
  const group=(parent,cls)=>add(parent,'div','',cls);
  function button(parent,text,fn,label) {
    const el=add(parent,'button',text);
    if (label) el.setAttribute('aria-label',label);
    el.onclick=fn;
    return el;
  }
  const full=()=>[[0,0],[1,0],[1,1],[0,1]];
  const names=['Top left','Top right','Bottom right','Bottom left'];

  function mount(root,ctx) {
    const tool=group(root,'pdf-tool pdf-live');
    const sources=group(tool,'scan-bar');
    const drop=add(sources,'label','','drop');
    drop.style.flex='1';
    drop.append(ctx.icon('image'));
    const title=add(drop,'strong','Choose photos or drop them here');
    add(drop,'small','JPEG, PNG or WebP · 16 MP each · 50 photos · 25 MiB total');
    const picker=Object.assign(add(drop,'input'),{type:'file',accept:'image/jpeg,image/png,image/webp',multiple:true});
    picker.setAttribute('aria-label','Choose photos');
    const camera=Object.assign(document.createElement('input'),{type:'file',accept:'image/*',hidden:true});
    camera.setAttribute('capture','environment');
    if (matchMedia('(pointer:coarse)').matches) {
      sources.append(camera);
      button(sources,'Take photo',()=>camera.click());
    }
    const editor=group(tool,'scan-editor');
    const main=group(editor,'scan-main');
    const bar=group(main,'scan-bar');
    const prev=button(bar,'‹',()=>open(index-1),'Previous photo');
    const count=add(bar,'span');
    const next=button(bar,'›',()=>open(index+1),'Next photo');
    const minus=button(bar,'−',()=>zoomTo(zoom/2),'Zoom out');
    const fit=button(bar,'Fit',()=>zoomTo(1));
    const plus=button(bar,'+',()=>zoomTo(zoom*2),'Zoom in');
    const stage=group(main,'scan-stage');
    mmt.previewNavigation(bar,stage,prev,next,'Photo');
    const paper=group(stage,'scan-paper cropping');
    const image=add(paper,'img');
    image.draggable=false;
    const frame=group(paper,'crop-frame pan');
    Object.assign(frame.style,{inset:0,outline:'none',boxShadow:'none'});
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 1 1');
    svg.setAttribute('preserveAspectRatio','none');
    svg.style.cssText='width:100%;height:100%;position:absolute;inset:0;pointer-events:none';
    const mask=document.createElementNS(svg.namespaceURI,'path');
    for(const [key,value] of Object.entries({fill:'#07183688','fill-rule':'evenodd',stroke:'#2557db',
      'stroke-width':2,'vector-effect':'non-scaling-stroke'})) mask.setAttribute(key,value);
    svg.append(mask);
    frame.append(svg);
    const hint=add(main,'p','','scan-hint');
    hint.setAttribute('role','status');
    const side=group(editor,'scan-side');
    const history=mmt.pdfHistory(tool,group(side,'crop-pages'),button,
      ()=>({photos:photos.map(p=>({...p})),index,paper:size.value}),
      saved=>{
        cancelDrag();
        photos=saved.photos.map(p=>({...p}));
        size.value=saved.paper;
        open(saved.index);
      });
    const edit=group(side,'crop-pages');
    const toggle=button(edit,'View corrected',()=>{corrected=!corrected; display()});
    button(edit,'Rotate result',()=>{current().turn=(current().turn+1)%4; change();history.record()});
    const corners=group(side,'scan-settings');
    const select=add(add(corners,'label','Adjust corner'),'select');
    for (const [i,name] of names.entries()) select.add(new Option(name,i));
    button(corners,'Reset corners',()=>{current().points=full(); change();history.record()});
    const pair=group(corners,'scan-settings');
    const axes=['X','Y'].map((axis,i)=>{
      const field=Object.assign(add(add(pair,'label',axis+' (%)'),'input'),{type:'number',min:0,max:100,step:.1});
      field.onchange=()=>{
        if (!current()) return;
        const p=current().points[select.selectedIndex].slice();
        p[i]=field.valueAsNumber/100;
        move(p);
      };
      return field;
    });
    const proof=group(side,'scan-settings');
    const sample=group(proof);
    add(sample,'small','Corrected preview');
    const thumb=add(sample,'img');
    thumb.alt='Corrected scan';
    thumb.style.cssText='display:block;width:100%;height:112px;margin-top:6px;object-fit:contain;background:var(--active);border-radius:6px';
    const size=add(add(proof,'label','Paper size'),'select');
    size.name='paper';
    for (const name of ['A4','Letter','Legal','A5']) size.add(new Option(name,name));
    size.onchange=()=>{discard();history.record()};
    const controls=group(side,'crop-pages');
    const earlier=button(controls,'Earlier',()=>reorder(-1));
    const later=button(controls,'Later',()=>reorder(1));
    button(controls,'Remove',()=>{
      photos.splice(index,1);
      if (photos.length) {
        open(Math.min(index,photos.length-1));
        history.reset();
      }
      else reset();
    });
    add(side,'small','The preview is a sample. Each corrected photo fits one PDF page. Text stays in the image.');
    const actions=group(side,'pdf-actions');
    button(actions,'Clear',()=>{reset();picker.focus()}).className='link';
    button(actions,'Build PDF',()=>{
      discard();
      request('scan',photos.map(p=>p.file),{paper:size.value,photos:photos.map(settings)});
    }).className='primary';
    const output=group(side,'pdf-output');
    const status=add(tool,'p','','pdf-status');
    status.setAttribute('role','status');
    const cancel=button(tool,'Cancel',cancelJob);
    const retry=button(tool,'Restart',()=>restart());

    let worker,timer,job,queued,delay,revision=0;
    let photos=[],index,lastBatch,source,sourceUrl,proofUrl,resultUrl,corrected,zoom,drag;
    const current=()=>photos[index];
    const settings=({points,turn})=>({points,turn});
    function discard() {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      resultUrl=null;
      output.replaceChildren();
      status.textContent='';
    }
    function release() {
      clearTimeout(delay);
      revision++;
      queued=drag=null;
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      if (proofUrl) URL.revokeObjectURL(proofUrl);
      source=sourceUrl=proofUrl=null;
      image.removeAttribute('src');
      thumb.removeAttribute('src');
      paper.hidden=true;
      discard();
    }
    function reset() {
      release();
      photos=[];
      lastBatch=null;
      size.selectedIndex=0;
      history.reset();
      tool.classList.remove('has-file');
      title.textContent='Choose photos or drop them here';
      editor.hidden=true;
      loading(false);
    }
    function open(n) {
      release();
      index=n;
      corrected=false;
      select.selectedIndex=0;
      editor.hidden=false;
      tool.classList.add('has-file');
      title.textContent='Add photos';
      prev.disabled=earlier.disabled=n===0;
      next.disabled=later.disabled=n===photos.length-1;
      count.textContent='Photo '+(n+1)+' of '+photos.length;
      hint.textContent='Loading photo…';
      request('scan-source',[current().file],{});
    }
    function append(files) {
      if (!files.length || sources.inert) return;
      const batch=Array.from(files,file=>({file,points:full(),turn:0}));
      const all=photos.concat(batch);
      if (all.length>50 || all.reduce((n,p)=>n+p.file.size,0)>26214400) {
        status.textContent='Choose up to 50 photos totaling 25 MiB.';
        return;
      }
      photos=all;
      open(all.length-batch.length);
      history.reset();
    }
    for (const el of [picker,camera]) el.onchange=()=>{append(el.files);el.value=''};
    drop.ondragover=e=>e.preventDefault();
    drop.ondrop=e=>{e.preventDefault();append(e.dataTransfer.files)};
    function reorder(step) {
      const n=index+step;
      photos.splice(n,0,...photos.splice(index,1));
      open(n);
      history.record();
    }
    function layout() {
      if (paper.hidden) return;
      const w=image.naturalWidth,h=image.naturalHeight;
      if (!w) return;
      const s=zoom*Math.min((stage.clientWidth-48)/w,(stage.clientHeight-48)/h);
      paper.style.width=w*s+'px';
      paper.style.height=h*s+'px';
    }
    function zoomTo(n) {
      zoom=n;
      layout();
      minus.disabled=n===1;
      plus.disabled=n===4;
      fit.setAttribute('aria-pressed',n===1);
      stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;
      stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2;
    }
    function display() {
      corners.hidden=frame.hidden=corrected;
      toggle.textContent=corrected?'Edit corners':'View corrected';
      image.alt=corrected?'Corrected photo':'Original photo';
      image.src=corrected?proofUrl:sourceUrl;
      paper.hidden=false;
      hint.textContent=corrected?'Corrected preview · '+(current().turn*90)+'° clockwise':
        'Drag each corner or select one and tap its position on the photo.';
      zoomTo(1);
    }
    image.onload=()=>zoomTo(1);
    const observer=new ResizeObserver(layout);
    observer.observe(stage);
    const handles=names.map((name,i)=>{
      const el=add(frame,'span');
      el.tabIndex=0;
      el.setAttribute('role','button');
      el.setAttribute('aria-label',name+' corner');
      Object.assign(el.style,{cursor:'move',width:'44px',height:'44px'});
      el.onfocus=()=>{select.selectedIndex=i;paint()};
      el.onpointerdown=e=>{
        if (!e.isPrimary || e.button) return;
        el.focus({preventScroll:true});
        drag={x:e.clientX,y:e.clientY,point:current().points[i]};
        el.setPointerCapture(e.pointerId);
      };
      el.onpointermove=e=>{
        if (!drag || !el.hasPointerCapture(e.pointerId)) return;
        const r=paper.getBoundingClientRect();
        move([drag.point[0]+(e.clientX-drag.x)/r.width,drag.point[1]+(e.clientY-drag.y)/r.height]
          .map(v=>Math.max(0,Math.min(1,v))));
      };
      el.onpointercancel=cancelDrag;
      el.onlostpointercapture=()=>{
        if (drag && drag.point!==current().points[i]) history.record();
        drag=null;
      };
      el.onkeydown=e=>{
        if (e.key==='Enter' || e.key===' ') {
          e.preventDefault();
          axes[0].focus();
          return;
        }
        const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
        if (!d) return;
        e.preventDefault();
        move(current().points[i].map((v,k)=>v+d[k]*(e.shiftKey ? .01 : .001)));
      };
      return el;
    });
    select.onchange=paint;
    frame.onclick=e=>{
      if (e.target!==frame) return;
      const r=paper.getBoundingClientRect();
      move([(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]);
    };
    function paint() {
      if (!current()) return;
      const {points}=current();
      mask.setAttribute('d','M0 0H1V1H0Z M'+points.join(' L')+'Z');
      points.forEach(([x,y],i)=>{
        const active=select.selectedIndex===i;
        Object.assign(handles[i].style,{left:x*100+'%',top:y*100+'%',zIndex:active?1:0,
          borderRadius:'50%',background:active?'#2557db38':''});
        if (active) axes.forEach((field,k)=>field.value=+(points[i][k]*100).toFixed(1));
      });
    }
    function move(point) {
      const p=current().points.slice();
      p[select.selectedIndex]=point;
      const valid=p.every(([x,y],i)=>{
        const [u,v]=p[(i+1)%4],[a,b]=p[(i+2)%4];
        return x>=0 && x<=1 && y>=0 && y<=1 && (u-x)*(b-y)-(v-y)*(a-x)>.0004;
      });
      if (!valid) {
        paint();
        hint.textContent='Keep corners inside the photo without crossing edges.';
        return;
      }
      current().points=p;
      change();
      if (!drag) history.record();
    }
    function cancelDrag() {
      if (drag) {move(drag.point);drag=null}
    }
    tool.onkeydown=e=>{if(e.key==='Escape') cancelDrag()};
    function change() {
      discard();
      paint();
      clearTimeout(delay);
      queued=null;
      revision++;
      toggle.disabled=true;
      thumb.style.visibility='hidden';
      if (corrected) paper.hidden=true;
      else hint.textContent='Drag corners, tap to place the selected corner or use arrow keys.';
      delay=setTimeout(()=>request('scan-proof',[source],settings(current())),100);
    }
    function loading(busy) {
      sources.inert=editor.inert=busy;
      cancel.hidden=!busy;
      edit.inert=corners.inert=actions.querySelector('.primary').disabled=!source;
    }
    function cancelJob() {
      // Keep the offline worker. Ignore the in-flight reply and replace queued work.
      revision++;
      queued=null;
      if (job?.id==='scan') worker.postMessage({id:'cancel'});
      if (source) {
        loading(false);
        status.textContent='Canceled.';
        if (toggle.disabled) request('scan-proof',[source],settings(current()));
      } else if (lastBatch) {
        photos=lastBatch.photos;
        open(lastBatch.index);
        history.reset();
        cancel.hidden=true;
      } else reset();
    }
    function request(id,files,options) {
      const proof=id==='scan-proof';
      if (!proof) {
        clearTimeout(delay);
        loading(true);
        status.textContent=id==='scan'?'Processing on this device…':'Reading photo…';
      }
      queued={id,files,options,revision:++revision};
      pump();
    }
    function pump() {
      if (job || !queued) return;
      job=queued;
      queued=null;
      worker.postMessage({id:job.id,files:job.files,options:job.options,track:job.id==='scan'});
      timer=setTimeout(()=>stop('Time limit reached. Try smaller photos.'),60000);
    }
    function receive({data}) {
      if (data.progress) {
        if (job?.revision===revision) mmt.pdfProgress(status,data);
        return;
      }
      clearTimeout(timer);
      if (data.ready) {
        if (data.canvas===false) {
          worker.terminate();
          status.textContent=mmt.canvasNotice;
          return;
        }
        loading(false);
        status.textContent='Ready offline';
        return;
      }
      const done=job;
      job=null;
      if (done.revision!==revision) return pump();
      // Snapshot the order after a photo loads, sharing each photo's live edits.
      if (done.id==='scan-source') lastBatch={photos:photos.slice(),index};
      if (done.id!=='scan-proof') status.textContent='';
      if (data.error) {
        status.textContent=data.error;
        if (!source) hint.textContent='Remove this photo or choose another.';
        else if (corrected) {corrected=false;display()}
      } else if (done.id==='scan-source') {
        source=data.blob;
        sourceUrl=URL.createObjectURL(source);
        display();
        change();
      } else if (done.id==='scan-proof') {
        if (proofUrl) URL.revokeObjectURL(proofUrl);
        proofUrl=URL.createObjectURL(data.blob);
        thumb.src=proofUrl;
        thumb.style.visibility='';
        toggle.disabled=false;
        if (corrected) display();
      } else {
        resultUrl=URL.createObjectURL(data.blob);
        const link=add(output,'a','Download PDF','primary');
        link.href=resultUrl;
        link.download=data.name;
        status.textContent='Ready · '+Math.ceil(data.blob.size/1024)+' KiB';
        if (toggle.disabled) request('scan-proof',[source],settings(current()));
      }
      loading(false);
    }
    function destroy() {
      clearTimeout(timer);
      worker?.terminate();
      job=worker=null;
      reset();
    }
    function stop(message) {
      destroy();
      sources.inert=true;
      retry.hidden=false;
      status.textContent=message;
    }
    async function restart() {
      destroy();
      retry.hidden=sources.inert=true;
      status.textContent='Preparing local scanner…';
      try {
        worker=await mmt.startPdfWorker('edit',ctx);
        if (!worker) return;
        worker.onmessage=receive;
        worker.onerror=()=>stop('Unable to process photos.');
        timer=setTimeout(()=>stop('Unable to start scanner.'),20000);
      } catch {stop('Unable to start scanner.')}
    }
    restart();
    return ()=>{observer.disconnect();destroy()};
  }
})();
