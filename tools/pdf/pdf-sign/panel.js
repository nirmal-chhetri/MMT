window.MMT.pdfPreview('pdf-sign', api => {
  'use strict';
  const {add,group,button,input,adjust,paper,hint,discard,state} = api;
  const type = button(adjust,'Type',()=>{mode(false);api.record()});
  const draw = button(adjust,'Draw',()=>{mode(true);api.record()});
  const label = add(adjust,'label','Name');
  const name = input(label,'Name',{name:'signer',placeholder:'Type your name',maxLength:100,autocomplete:'off'});
  const pad = add(adjust,'canvas','','sign-pad');
  pad.width = 960;
  pad.height = 320;
  pad.setAttribute('aria-label','Draw your signature');
  const pen = pad.getContext('2d',{willReadFrequently:true});
  const erase = button(adjust,'Clear drawing',()=>{clearPad();api.record()});
  const summary = add(adjust,'small');
  const place = button(adjust,'Place on this page',()=>{
    if (current()) marks.delete(state.page);
    else insert();
    discard();
    paint();
    api.record();
  });
  const size = add(adjust,'label','Signature width');
  const slider = input(size,'Signature width',{type:'range',min:1,max:100,step:0.1});
  const preview = button(adjust,'Preview',()=>{ clean = !clean; paint(); });
  add(adjust,'small','One signature is shared across marked pages. Edits to the name or drawing update every copy.');
  add(adjust,'small','Visible mark only. No identity verification or digital certificate. Changes can invalidate existing signatures.');
  paper.classList.add('cropping');
  const frame = group(paper,'sign-mark');
  frame.tabIndex = 0;
  frame.setAttribute('role','group');
  frame.setAttribute('aria-label','Signature. Move with arrow keys.');
  const ink = add(frame,'canvas');
  const brush = ink.getContext('2d',{willReadFrequently:true});
  for (const d of ['nw','ne','sw','se']) {
    const dot = add(frame,'span');
    dot.dataset.dir = d;
    dot.style.left = d.includes('w')?'-5px':'calc(100% + 5px)';
    dot.style.top = d.includes('n')?'-7px':'calc(100% + 7px)';
    dot.style.cursor = d+'-resize';
  }
  const marks = new Map();
  const current = ()=>marks.get(state.page);
  let strokes, drawing, bounds, ready, clean, ratio, drag, writing;
  const clamp = (x,max)=>Math.max(0,Math.min(max,x));
  function insert() {
    marks.set(state.page,{page:state.page,ratio,x:.1,y:.73,w:.32});
    clean = false;
  }
  function fit(m) {
    const r = m.ratio*ink.height/ink.width;
    m.w = Math.min(m.w,1,1/r);
    m.h = m.w*r;
    m.x = clamp(m.x,1-m.w);
    m.y = clamp(m.y,1-m.h);
  }
  const pct = n=>100*n+'%';
  function paint() {
    const m = current();
    frame.hidden = !ready || !m;
    frame.classList.toggle('crop-frame',!clean);
    for (const dot of frame.querySelectorAll('span')) dot.hidden = clean;
    frame.tabIndex = clean ? -1 : 0;
    place.textContent = m?'Remove from this page':'Place on this page';
    place.disabled = !ready;
    slider.disabled = preview.disabled = frame.hidden;
    preview.textContent = clean ? 'Edit position' : 'Preview';
    summary.textContent = marks.size ? 'Marked pages · '+[...marks.keys()].sort((a,b)=>a-b).join(', ') : 'No marked pages';
    hint.textContent = !ready ? (drawing?'Draw in the pad to start.':'Enter your name to start.') :
      !m?'Choose Place on this page to add a copy.' :
      clean?'Zoom in and drag the page to inspect.':'Drag to move. Resize from any corner.';
    if (!m || !ready) return;
    fit(m);
    slider.value = m.w*100;
    Object.assign(frame.style,{left:pct(m.x),top:pct(m.y),width:pct(m.w),height:pct(m.h)});
  }
  function update(restoring=false) {
    discard();
    clean = false;
    const text = name.value.trim();
    ready = drawing ? !!bounds : !!text;
    ink.width = ink.height = 1;
    if (ready && drawing) {
      const {l,t,r,b} = bounds;
      ink.width = r-l+24;
      ink.height = b-t+24;
      brush.drawImage(pad,12-l,12-t);
    } else if (ready) {
      const font = 'italic 144px Georgia, serif';
      brush.font = font;
      const w = brush.measureText(text).width+64;
      const scale = Math.min(1,3000/w);
      ink.width = Math.ceil(w*scale);
      ink.height = Math.ceil(208*scale);
      brush.scale(scale,scale);
      brush.font = font;
      brush.fillStyle = '#152e68';
      brush.fillText(text,28,149);
    }
    if (!restoring && ready && !marks.size) insert();
    paint();
  }
  function mode(value,restoring) {
    drawing = label.hidden = value;
    pad.hidden = erase.hidden = !value;
    type.setAttribute('aria-pressed',!value);
    draw.setAttribute('aria-pressed',value);
    update(restoring);
  }
  function clearPad() {
    strokes = [];
    bounds = null;
    pen.clearRect(0,0,pad.width,pad.height);
    if (drawing) update();
  }
  function stroke(e,start=false) {
    const box = pad.getBoundingClientRect();
    const x = Math.round(clamp((e.clientX-box.left)/box.width,1)*960);
    const y = Math.round(clamp((e.clientY-box.top)/box.height,1)*320);
    if (start) {
      writing = true;
      strokes.push([]);
      discard();
    }
    strokes.at(-1).push([x,y]);
    drawPoint(x,y,start);
  }
  function drawPoint(x,y,start) {
    if (start) {
      pen.beginPath();
      pen.moveTo(x,y);
      pen.strokeStyle = '#152e68';
      pen.lineWidth = 8;
      pen.lineCap = pen.lineJoin = 'round';
    }
    pen.lineTo(x,y);
    pen.stroke();
    pen.beginPath();
    pen.moveTo(x,y);
    const {l,t,r,b} = bounds || {l:x,t:y,r:x,b:y};
    bounds = {l:Math.min(l,x),t:Math.min(t,y),r:Math.max(r,x),b:Math.max(b,y)};
  }
  pad.onpointerdown = e=>{
    if (e.isPrimary && !e.button) { pad.setPointerCapture(e.pointerId); stroke(e,true); }
  };
  pad.onpointermove = e=>{ if (e.isPrimary && pad.hasPointerCapture(e.pointerId)) stroke(e); };
  pad.onlostpointercapture = e=>{
    if (e.isPrimary && writing) {
      writing = false;
      update();
      api.record();
    }
  };
  name.oninput = ()=>{update();api.record(name)};
  slider.oninput = ()=>{
    current().w = +slider.value/100;
    discard();
    paint();
    api.record(slider);
  };
  frame.onkeydown = e=>{
    const dir = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if (!dir) return;
    e.preventDefault();
    current().x += dir[0]/500;
    current().y += dir[1]/500;
    discard();
    paint();
    api.record();
  };
  function move(e) {
    if (!drag) return;
    const {rect,x,y,d,start} = drag;
    const dx = (e.clientX-x)/rect.width, dy = (e.clientY-y)/rect.height;
    const m = current();
    if (!d) {
      m.x = start.x+dx;
      m.y = start.y+dy;
    } else {
      const left = d.includes('w'), top = d.includes('n');
      // Project onto the diagonal and hold the opposite corner fixed.
      const r = start.h/start.w;
      const dw = ((left?-dx:dx)+(top?-dy:dy)*r)/(1+r*r);
      m.w = Math.min(Math.max(.01,start.w+dw),left?start.x+start.w:1-start.x,
        (top?start.y+start.h:1-start.y)/r);
      fit(m);
      m.x = start.x+(left?start.w-m.w:0);
      m.y = start.y+(top?start.h-m.h:0);
    }
    discard();
    paint();
  }
  function cancel() {
    if (drag) marks.set(drag.start.page,drag.start);
    drag = null;
    paint();
  }
  return {
    label:'Add signature',id:'sign',
    reset() {
      drag = null;
      marks.clear();
      name.value = '';
      writing = drawing = false;
      clearPad();
      mode(false);
    },
    snapshot:()=>({text:name.value,drawing,strokes:strokes.slice(),marks:structuredClone(marks)}),
    restore(value) {
      writing=drawing=false;
      clearPad();
      strokes=value.strokes.slice();
      for (const line of strokes) line.forEach(([x,y],i)=>drawPoint(x,y,!i));
      marks.clear();
      value.marks.forEach((m,k)=>marks.set(k,{...m}));
      name.value=value.text;
      mode(value.drawing,true);
    },
    show(data) { ratio = data.width/data.height; paint(); },
    zoom:cancel,cancel,
    down(e) {
      if (clean || !frame.contains(e.target)) return false;
      frame.focus({preventScroll:true});
      drag = {rect:paper.getBoundingClientRect(),x:e.clientX,y:e.clientY,d:e.target.dataset.dir,start:{...current()}};
      return true;
    },
    move,
    up(e) {
      move(e);
      if (drag && ['x','y','w'].some(k=>current()[k]!==drag.start[k])) api.record();
      drag = null;
    },
    exportOptions() {
      if (writing || drag || !ready || !marks.size) { hint.textContent = 'Place a signature before saving.'; return; }
      marks.forEach(fit);
      return {ink:ink.toDataURL(),marks:[...marks.values()]};
    }
  };
});
