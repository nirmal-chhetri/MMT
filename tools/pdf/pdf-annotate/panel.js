window.MMT.pdfPreview('pdf-annotate', api => {
  'use strict';
  const {add,group,button,input,adjust,paper,hint,state,discard} = api;
  const layer = add(paper,'canvas','','note-layer');
  const g = layer.getContext('2d');
  const stamp = document.createElement('canvas');
  const pen = stamp.getContext('2d');
  const tools = group(adjust,'note-tools');
  const modes = ['Text','Highlight','Pen','Preview'];
  const buttons = modes.map(k=>button(tools,k,()=>select(k)));
  const summary = add(adjust,'small');
  const field = add(adjust,'label','Text box');
  const text = add(field,'textarea');
  text.name = 'label';
  text.placeholder = 'Type a note';
  text.maxLength = 240;
  const more = button(adjust,'New text box',()=>{select('Text');text.focus();});
  const size = add(adjust,'label');
  const title = add(size,'span');
  const scale = input(size,'Size',{type:'range'});
  const list = add(adjust,'select','','redact-list');
  list.setAttribute('aria-label','Annotations on this page');
  const row = group(adjust,'crop-pages');
  const remove = button(row,'Delete',()=>{save();notes=notes.filter(n=>n!==active);select(mode);});
  const undo = button(row,'Undo',()=>{
    const prev = history.pop();
    notes = prev.notes;
    discard();
    select(mode);
    if (prev.page!==state.page) api.navigate(prev.page);
  });
  add(adjust,'small','Open the saved PDF in a viewer that shows annotations. Highlights leave the underlying text readable.');
  let notes, history, mode, active, drag, W, H, anchor;
  const clamp = (v,m)=>Math.max(0,Math.min(m,v));
  const pageNotes = ()=>notes.filter(n=>n.page===state.page);
  function save() {
    history.push({notes:notes.slice(),page:state.page});
    if (history.length>40) history.shift();
    discard();
  }
  function select(kind,n) {
    mode = kind;
    active = n;
    anchor = null;
    text.value = n?.text || '';
    field.hidden = more.hidden = kind!=='Text';
    size.hidden = kind!=='Text' && kind!=='Pen';
    const type = kind==='Text';
    scale.min = type?8:1;
    scale.max = type?48:12;
    scale.value = n?.size || (type?20:3);
    paper.classList.toggle('marking',kind!=='Preview');
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',modes[i]===kind));
    hint.textContent = {
      Text:'Tap to place text. Drag a text box to move it.',
      Highlight:'Drag across the area to highlight.',
      Pen:'Draw on the page with your finger, pen or mouse.',
      Preview:'Zoom in and drag to pan.'
    }[kind];
    refresh();
  }
  list.onchange = ()=>{
    const n = notes[+list.value];
    select(n?.kind||mode,n);
  };
  function refresh() {
    title.textContent = (mode==='Pen'?'Line width':'Text size')+' · '+scale.value+' pt';
    summary.textContent = notes.length+' total · '+pageNotes().length+' on page '+state.page;
    list.replaceChildren(new Option('Select annotation',-1));
    for (const n of pageNotes()) {
      const i = notes.indexOf(n);
      list.add(new Option((i+1)+' · '+(n.text||n.kind).slice(0,28),i));
    }
    list.value = notes.indexOf(active);
    list.disabled = list.length===1;
    remove.disabled = !active;
    undo.disabled = !history.length;
    const last = history.at(-1);
    undo.textContent = last && last.page!==state.page?'Undo page '+last.page:'Undo';
    paint();
  }
  function bitmap(n) {
    pen.font = '60px sans-serif';
    const lines = n.text.split('\n').flatMap(s=>s.match(/.{1,36}/gu)||['']);
    const w = Math.max(...lines.map(s=>pen.measureText(s).width))+24, h = lines.length*80+12;
    const scale = Math.min(1,3000/Math.max(w,h),Math.sqrt(2000000/(w*h)));
    stamp.width = Math.ceil(w*scale);
    stamp.height = Math.ceil(h*scale);
    pen.scale(scale,scale);
    pen.font = '60px sans-serif';
    pen.fillStyle = '#14389e';
    lines.forEach((s,i)=>pen.fillText(s,12,66+i*80));
    return scale;
  }
  function paint() {
    g.clearRect(0,0,W,H);
    for (const n of pageNotes()) {
      if (n.kind==='Text') {
        bitmap(n);
        g.drawImage(stamp,n.x,n.y,n.w,n.h);
      } else if (n.kind==='Highlight') {
        g.fillStyle = 'rgba(255,209,0,.45)';
        g.fillRect(n.x,n.y,n.w,n.h);
      } else {
        g.beginPath();
        g.lineWidth = n.size;
        g.lineCap = g.lineJoin = 'round';
        g.strokeStyle = '#c71a2e';
        for (const p of n.points) g.lineTo(...p);
        g.stroke();
      }
      if (active===n && !drag) {
        g.lineWidth = W/320;
        g.strokeStyle = '#2557db';
        g.strokeRect(n.x,n.y,n.w,n.h);
      }
    }
  }
  function replace(n) {
    if (active) notes[notes.indexOf(active)] = n;
    else notes.push(n);
    active = n;
  }
  function edit() {
    if (mode==='Text' && !text.value.trim()) {
      if (active) remove.click();
    } else if (mode==='Text' || active) {
      save();
      const n = {...(active||anchor||{x:W*.1,y:H*.2}),kind:mode,page:state.page,size:+scale.value};
      if (mode==='Text') {
        n.text = text.value;
        const ratio = Math.min(n.size/60/bitmap(n),W/stamp.width,H/stamp.height);
        n.w = stamp.width*ratio;
        n.h = stamp.height*ratio;
        n.x = clamp(n.x,W-n.w);
        n.y = clamp(n.y,H-n.h);
      } else bounds(n);
      replace(n);
    }
    refresh();
  }
  text.oninput = scale.oninput = edit;
  function bounds(n) {
    const xs = n.points.map(p=>p[0]), ys = n.points.map(p=>p[1]);
    n.x = Math.min(...xs)-n.size;
    n.y = Math.min(...ys)-n.size;
    n.w = Math.max(...xs)-n.x+n.size;
    n.h = Math.max(...ys)-n.y+n.size;
  }
  function point(e) {
    const r = paper.getBoundingClientRect();
    return [clamp((e.clientX-r.left)*W/r.width,W),clamp((e.clientY-r.top)*H/r.height,H)];
  }
  function move(e) {
    if (!drag || !active) return;
    const [x,y] = point(e), {a,b,start} = drag;
    if (mode==='Text') {
      active.x = clamp(start.x+x-a,W-active.w);
      active.y = clamp(start.y+y-b,H-active.h);
    } else if (mode==='Highlight') {
      Object.assign(active,{x:Math.min(a,x),y:Math.min(b,y),w:Math.abs(a-x),h:Math.abs(b-y)});
    } else {
      // Draw just the new segment until the stroke is committed.
      const p = active.points.at(-1);
      g.beginPath();
      g.strokeStyle = '#c71a2e';
      g.lineWidth = active.size;
      g.lineCap = 'round';
      g.moveTo(...p);
      g.lineTo(x,y);
      g.stroke();
      active.points.push([x,y]);
      return;
    }
    paint();
  }
  function cancel() {
    if (drag) { notes = history.pop().notes; drag = null; select(mode); }
  }
  return {
    id:'annotate',label:'Save annotations',
    reset() {
      notes = []; history = []; drag = null;
      layer.width = stamp.width = 1;
      select('Text');
    },
    show({width,height}) {
      W = width; H = height;
      const s = 1800/Math.max(W,H);
      layer.width = Math.ceil(W*s);
      layer.height = Math.ceil(H*s);
      g.setTransform(layer.width/W,0,0,layer.height/H,0,0);
      select(mode);
    },
    zoom:cancel,cancel,
    down(e) {
      if (mode==='Preview') return false;
      const [a,b] = point(e);
      if (mode==='Text') {
        const pad = e.pointerType==='touch'?10*W/paper.clientWidth:0;
        const hit = pageNotes().reverse().find(n=>n.text && a>=n.x-pad && a<=n.x+n.w+pad && b>=n.y-pad && b<=n.y+n.h+pad);
        select(mode,hit);
        if (!hit) { e.preventDefault();anchor={x:a,y:b};text.focus();return true; }
      } else active = null;
      save();
      drag = {a,b,start:active};
      replace(active?{...active}:{page:state.page,kind:mode,points:[[a,b]],size:+scale.value});
      paper.tabIndex = -1;
      paper.focus({preventScroll:true});
      return true;
    },
    move,
    up(e) {
      if (!drag) return;
      move(e);
      if (mode==='Pen') bounds(active);
      if (!active.w || !active.h) return cancel();
      drag = null;
      refresh();
    },
    exportOptions() {
      if (!notes.length || drag) { hint.textContent = 'Add an annotation first.';return; }
      return {notes:notes.map(n=>{
        if (!n.text) return n;
        bitmap(n);
        return {...n,png:stamp.toDataURL()};
      })};
    }
  };
});
