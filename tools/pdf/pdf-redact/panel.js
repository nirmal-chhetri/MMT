window.MMT.pdfPreview('pdf-redact', api => {
  'use strict';
  const {add,group,button,input,adjust,options,side,paper,hint,dpi,discard,state} = api;
  let boxes, history, selected, preview, drag, error;
  const edit = button(adjust,'Draw & edit',()=>mode(false));
  const review = button(adjust,'Preview',()=>mode(true));
  const summary = add(adjust,'strong');
  const list = add(adjust,'select','','redact-list');
  list.setAttribute('aria-label','Boxes on this page');
  list.onchange = ()=>{ selected = +list.value; mode(false); };
  const row = group(adjust,'crop-pages');
  const remove = button(row,'Delete box',()=>commit(boxes.filter((_,i)=>i!==selected),-1));
  const undo = button(row,'Undo',()=>{
    const previous = !error && history.pop();
    if (previous) boxes = previous.boxes;
    selected = -1;
    sync();
    if (previous && previous.page!==state.page) api.navigate(previous.page);
  });
  const label = add(adjust,'label','Box coordinates');
  const regions = add(label,'textarea');
  regions.name = 'regions';
  regions.rows = 3;
  regions.placeholder = '1, 10, 15, 50, 8';
  regions.spellcheck = false;
  add(label,'small','One box per line. Page, left %, top %, width %, height %. Measure from the top left.');
  const quality = input(add(options,'label','JPEG quality (%)'),'JPEG quality (%)',
    {type:'number',name:'quality',min:10,max:100,required:true});
  quality.oninput = discard;
  add(side,'small','All pages become images. Text selection, forms and links are lost. Check every page of the downloaded copy before sharing.');

  function mode(value) {
    cancel();
    preview = value;
    paint();
  }
  function place(el,[,x,y,w,h]) {
    Object.assign(el.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
  }
  function paint() {
    const drawing = !preview && !error;
    paper.classList.toggle('marking',drawing);
    paper.classList.add('cropping');
    edit.setAttribute('aria-pressed',!preview);
    review.setAttribute('aria-pressed',preview);
    paper.querySelectorAll('.redact-box').forEach(el=>el.remove());
    list.replaceChildren();
    const page = state.page;
    boxes.forEach((box,i)=>{
      if (box[0]!==page) return;
      const el = group(paper,'redact-box');
      el.dataset.index = i;
      place(el,box);
      list.add(new Option('Box '+(i+1)+' · page '+page,i));
      if (!drawing || i!==selected) return;
      el.classList.add('crop-frame');
      for (const dir of ['nw','ne','sw','se']) {
        const handle = add(el,'span');
        handle.dataset.dir = dir;
        handle.style.left = dir.includes('w') ? '-5px' : 'calc(100% + 5px)';
        handle.style.top = dir.includes('n') ? '-5px' : 'calc(100% + 5px)';
        handle.style.cursor = dir+'-resize';
      }
    });
    const n = list.length;
    summary.textContent = n+' on page '+page+' · '+boxes.length+' total';
    if (boxes[selected]?.[0]!==page) selected = -1;
    list.add(new Option(n?'Select a box':'No boxes on this page',-1),0);
    list.value = selected;
    list.disabled = !n || !!error;
    remove.disabled = selected<0 || !drawing;
    undo.disabled = !history.length && !error;
    const last = history.at(-1);
    undo.textContent = !error && last && last.page!==page ? 'Undo on page '+last.page : 'Undo';
    hint.textContent = error || (preview ? 'Check coverage. Zoom in and drag to pan.' :
      'Drag to cover text. Move a box or resize its corners.');
    api.layout();
  }
  function sync() {
    discard();
    error = '';
    regions.value = boxes.map(b=>b.join(', ')).join('\n');
    paint();
  }
  function remember() {
    history.push({boxes,page:state.page});
    if (history.length>40) history.shift();
  }
  function commit(next,index) {
    remember();
    boxes = next;
    selected = index;
    sync();
  }
  regions.oninput = ()=>{
    discard();
    const text = regions.value.trim();
    const next = text ? text.split(/\r?\n/).map(line=>line.split(',').map(s=>s.trim()?Number(s):NaN)) : [];
    const bad = next.findIndex(b=>{
      const [p,x,y,w,h] = b;
      return b.length!==5 || !b.every(Number.isFinite) || !Number.isInteger(p) || p<1 || p>state.count ||
        x<0 || y<0 || w<=0 || h<=0 || x+w>100.00000001 || y+h>100.00000001;
    });
    error = bad<0 ? '' : 'Check line '+(bad+1)+'. Showing the last valid boxes.';
    if (!error) {
      remember();
      boxes = next;
      selected = -1;
    }
    paint();
  };
  const clamp = (v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const round = v=>Math.round(v*1000)/1000;
  function point(e,rect) {
    return [round(clamp(100*(e.clientX-rect.left)/rect.width,0,100)),
      round(clamp(100*(e.clientY-rect.top)/rect.height,0,100))];
  }
  function move(e) {
    if (!drag) return;
    const {rect,start,dir,a,b,el} = drag;
    const [x,y] = point(e,rect);
    const [page,l,t,w,h] = start;
    if (dir==='move') {
      drag.box = [page,clamp(round(l+x-a),0,100-w),clamp(round(t+y-b),0,100-h),w,h];
    } else {
      const left = dir.includes('w'), top = dir.includes('n');
      const x1 = left ? l+w : l, y1 = top ? t+h : t;
      const x2 = dir==='draw' ? x : clamp((left?l:l+w)+x-a,0,100);
      const y2 = dir==='draw' ? y : clamp((top?t:t+h)+y-b,0,100);
      drag.box = [page,round(Math.min(x1,x2)),round(Math.min(y1,y2)),
        round(Math.abs(x2-x1)),round(Math.abs(y2-y1))];
    }
    if (!drag.changed && drag.box.join()!==start.join()) {
      discard();
      drag.changed = true;
    }
    place(el,drag.box);
  }
  function cancel() {
    if (!drag) return;
    drag = null;
    paint();
  }
  return {
    label:'Create redacted copy',id:'redact',
    reset() {
      boxes = [];
      history = [];
      selected = -1;
      preview = false;
      drag = null;
      quality.value = '70';
      sync();
    },
    show() { selected = -1; paint(); },
    zoom:cancel, cancel,
    down(e) {
      if (preview || error) return false;
      const rect = paper.getBoundingClientRect();
      const [a,b] = point(e,rect);
      const hit = e.target.closest('.redact-box');
      selected = hit ? +hit.dataset.index : -1;
      const dir = hit ? e.target.dataset.dir || 'move' : 'draw';
      const start = boxes[selected] || [state.page,a,b,0,0];
      const el = hit || group(paper,'redact-box');
      paper.tabIndex = -1;
      paper.focus({preventScroll:true});
      drag = {rect,start,a,b,el,dir};
      return true;
    },
    move,
    up(e) {
      if (!drag) return;
      move(e);
      const {box,start,rect,dir} = drag;
      drag = null;
      if (box.join()===start.join() || box[3]*rect.width<200 || box[4]*rect.height<200) return paint();
      const next = boxes.slice();
      if (dir==='draw') selected = next.length;
      next[selected] = box;
      commit(next,selected);
    },
    exportOptions() {
      if (error || !boxes.length || drag) {
        hint.textContent = error || 'Draw a box over the content you want to redact.';
        return;
      }
      if (!quality.reportValidity()) return;
      return {regions:boxes.map(b=>b.join(',')).join('\n'),dpi:dpi.value,quality:quality.value};
    }
  };
});
