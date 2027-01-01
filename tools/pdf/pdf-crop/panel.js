window.MMT.pdfPreview('pdf-crop', api => {
  'use strict';
  const {add, group, button, input, adjust, paper, photo, hint, state, discard, layout} = api;
  const shade = group(group(paper, 'crop-mask'), 'crop-shade');
  const frame = group(paper, 'crop-frame');
  frame.tabIndex = 0;
  frame.setAttribute('role','group');
  frame.setAttribute('aria-label','Crop frame. Use arrow keys to move.');
  frame.onkeydown = e => {
    const offset = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if (!offset || drag) return;
    e.preventDefault();
    const [l,r,t,b] = values();
    const dx = Math.min(r,Math.max(-l,offset[0])), dy = Math.min(b,Math.max(-t,offset[1]));
    set(l+dx,r-dx,t+dy,b-dy);
  };
  for (const dir of ['n','s','e','w','nw','ne','sw','se']) {
    const dot = add(frame, 'span');
    dot.dataset.dir = dir;
    dot.style.left = dir.includes('w') ? '0' : dir.includes('e') ? '100%' : '50%';
    dot.style.top = dir.includes('n') ? '0' : dir.includes('s') ? '100%' : '50%';
    dot.style.cursor = dir+'-resize';
  }
  let width, height, preview = false, drag;
  const toggle = button(adjust, 'Preview crop', () => {
    preview = !preview;
    paint();
  });
  button(adjust, 'Reset margins', () => {
    preview = false;
    set(0,0,0,0);
  });
  const fields = group(adjust, 'scan-settings crop-fields');
  const edges = ['Left','Right','Top','Bottom'].map(edge => {
    const label = add(fields,'label',edge+' (pt)');
    const el = input(label,edge+' margin',{name:edge.toLowerCase(),type:'number',min:0,step:'any',required:true});
    el.oninput = change;
    return el;
  });
  const scope = add(adjust, 'label', 'Pages to crop');
  const range = input(scope,'Pages to crop',{name:'pages',placeholder:'All pages',maxLength:500});
  range.oninput = change;
  add(scope,'small','Use ranges like 1, 3–5. Other pages stay in the PDF.');
  const shortcuts = group(adjust,'crop-pages');
  const current = button(shortcuts, 'This page', () => { range.value = state.page; change(); });
  const all = button(shortcuts, 'All pages', () => { range.value = ''; change(); });
  add(adjust, 'small', 'Cropping hides content. Anyone can recover it. Use redaction for sensitive details.');

  function set(...values) {
    edges.forEach((el,i) => el.value = values[i]);
    change();
  }
  function change(e) {
    if (width && !drag) api.record(e?.target);
    discard();
    if (width) paint();
  }
  const pages = () => range.value.trim().replaceAll('–','-');
  function selected() {
    if (!pages()) return true;
    let hit = false, count = 0;
    for (const part of pages().split(',')) {
      const m = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
      if (!m) return null;
      const a = +m[1], b = +(m[2] || a);
      if (Math.min(a,b)<1 || Math.max(a,b)>state.count) return null;
      count += Math.abs(a-b)+1;
      if (count>250) return null;
      if (state.page>=Math.min(a,b) && state.page<=Math.max(a,b)) hit = true;
    }
    return hit;
  }
  const values = () => edges.map(el => +el.value);
  const percent = (v,total) => 100*v/total+'%';
  const round = v => Math.round(v*10)/10;
  function paint() {
    const [l,r,t,b] = values();
    const w = width-l-r, h = height-t-b;
    const hit = selected();
    current.setAttribute('aria-pressed',pages() === String(state.page));
    all.setAttribute('aria-pressed',!pages());
    const error = hit === null ? 'Enter pages from 1 to '+state.count+' (up to 250 selections).' :
      edges.some(el => !el.validity.valid) ? 'Enter four nonnegative margins.' :
      hit && (w<1 || h<1) ? 'Reduce margins to leave at least 1 pt on this page.' : '';
    const show = hit && !error;
    const clip = show && preview;
    const edit = show && !preview;
    toggle.disabled = !show;
    toggle.textContent = preview ? 'Edit crop' : 'Preview crop';
    frame.hidden = shade.hidden = !edit;
    paper.classList.toggle('cropping', edit);
    photo.removeAttribute('style');
    editor.size = clip ? [w,h] : [width,height];
    if (clip) {
      Object.assign(photo.style, {position:'absolute',width:percent(width,w),height:percent(height,h),
        left:percent(-l,w),top:percent(-t,h)});
    } else if (edit) {
      const inset = [percent(t,height),percent(r,width),percent(b,height),percent(l,width)].join(' ');
      frame.style.inset = inset;
      shade.style.inset = inset;
    }
    hint.textContent = error || (!hit ? 'Page '+state.page+' stays unchanged.' :
      round(w)+' × '+round(h)+' pt · '+(clip ? 'Cropped page' :
        state.zoom>1 ? 'Drag handles to trim. Drag the page to pan.' : 'Drag edges or move the frame.'));
    layout();
    return !error;
  }

  // Measure from the initial grab so rounding cannot accumulate during a drag.
  function move(e) {
    if (!drag) return;
    const {dir,x,y,box,start} = drag;
    if (!drag.moved && e.clientX===x && e.clientY===y) return;
    drag.moved = true;
    let [l,r,t,b] = start;
    const dx = (e.clientX-x)*width/box.width, dy = (e.clientY-y)*height/box.height;
    const limit = (v,max) => Math.max(0,Math.min(round(v),Math.floor(max*10)/10));
    if (!dir) {
      const a = limit(l+dx,l+r), c = limit(t+dy,t+b);
      set(a,round(l+r-a),c,round(t+b-c));
    } else {
      if (dir.includes('w')) l = limit(l+dx,width-r-1);
      if (dir.includes('e')) r = limit(r-dx,width-l-1);
      if (dir.includes('n')) t = limit(t+dy,height-b-1);
      if (dir.includes('s')) b = limit(b-dy,height-t-1);
      set(l,r,t,b);
    }
  }
  function cancel() {
    if (drag) set(...drag.start);
    drag = null;
  }
  const editor = {
    label:'Crop pages', id:'crop',
    reset() {
      width = drag = null;
      preview = false;
      range.value = '';
      set(18,18,18,18);
    },
    snapshot:()=>[...edges,range].map(el=>el.value),
    restore(value) {
      [...edges,range].forEach((el,i)=>el.value=value[i]);
      paint();
    },
    show(data) {
      width = data.width;
      height = data.height;
      paint();
    },
    zoom() {
      cancel();
      frame.classList.toggle('pan',state.zoom>1);
      paint();
    },
    down(e) {
      if (!frame.contains(e.target) || (e.target===frame && state.zoom>1)) return false;
      frame.focus({preventScroll:true});
      drag = {dir:e.target.dataset.dir,x:e.clientX,y:e.clientY,box:paper.getBoundingClientRect(),start:values()};
      return true;
    },
    move,
    up(e) {
      move(e);
      if (drag && drag.start.join()!==values().join()) api.record();
      drag = null;
    },
    cancel,
    exportOptions() {
      if (!paint()) return;
      const [left,right,top,bottom] = values();
      return {left,right,top,bottom,pages:pages()};
    }
  };
  return editor;
});
