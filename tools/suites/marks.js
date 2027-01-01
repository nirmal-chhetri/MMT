(() => {
  'use strict';
  const labels = {watermark:'Add watermark', number:'Add numbers', headers:'Apply text'};
  for (const id in labels) window.MMT.pdfPreview('pdf-'+id, api=>setup(id,api));

  function setup(id,{adjust,paper,hint,add,group,input,button,state,discard,record}) {
    const water = id==='watermark', numbering = id==='number';
    const measure = document.createElement('canvas').getContext('2d');
    measure.font = '100px Arial, sans-serif';
    measure.fontKerning = 'none';
    paper.style.containerType = 'inline-size';
    paper.style.overflow = 'clip';
    adjust.style.gridTemplateColumns = 'minmax(0,1fr)';
    const fields = [], marks = [];
    let width, height, drag, clean;
    function field(parent,name,title,value='',props={}) {
      const el = input(add(parent,'label',title),title,{name,defaultValue:value,maxLength:200,...props});
      fields.push(el);
      return el;
    }
    function mark(key,title,value) {
      const source = numbering ? null : field(adjust,key,title,value);
      const box = group(paper,'crop-frame sign-mark');
      box.dataset.mark = key;
      box.tabIndex = 0;
      box.setAttribute('aria-label','Move '+title+' with arrow keys');
      Object.assign(box.style,{minWidth:'44px',minHeight:'44px',width:'max-content',display:'grid',placeItems:'center',
        whiteSpace:'pre',fontFamily:'Arial, sans-serif',fontKerning:'none',lineHeight:1.25});
      const ink = add(box,'div');
      const m = {key,box,ink,source};
      marks.push(m);
      box.onkeydown = e=>{
        const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
        if (!delta) return;
        e.preventDefault();
        const step = e.shiftKey?10:1;
        move(m,m.x+step*delta[0],m.y+step*delta[1]);
        record();
      };
    }
    if (water) mark('label','Watermark','DRAFT');
    else if (numbering) mark('number','Page number');
    else {
      mark('header','Header');
      mark('footer','Footer');
    }
    const pair = group(adjust,'scan-settings');
    const numeric = (name,title,value,min,max)=>field(pair,name,title,value,{type:'number',required:true,min,max});
    const size = numeric('size','Size (pt)',water?64:12,6,water?240:72);
    const angle = water && numeric('angle','Angle (°)',30,-90,90);
    const start = numbering && numeric('start','First number',1,0,9999999);
    const opacity = water && field(adjust,'opacity','Opacity',30,{type:'range',min:1,max:100});
    const level = water && add(opacity.parentNode,'output');
    let place;
    if (!water) {
      place = add(add(numbering?adjust:pair,'label',numbering?'Placement':'Align'),'select');
      place.name = 'place';
      for (const t of numbering?['Bottom','Top','Center']:['Left','Center','Right']) place.add(new Option(t,t));
      if (numbering) place.add(Object.assign(new Option('Custom'),{disabled:true}));
    }
    const pages = field(adjust,'pages','Pages (blank for all)','',{placeholder:'e.g. 2, 4-6',maxLength:1000});
    const row = group(adjust,'crop-pages');
    button(row,'Reset position',resetPositions);
    const toggle = button(row,'Hide guides',()=>{clean=!clean; paint()});
    add(adjust,'small',numbering?'Numbers follow the page order entered. Drag to reposition on all selected pages.':
      'Drag to reposition on all selected pages. Long text shrinks to fit. Use Western European text.');
    adjust.oninput = e=>{
      if (e.target===place) return resetPositions();
      discard();
      paint();
      record(e.target);
    };
    function resetPositions() {
      for (const m of marks) m.at = null;
      if (numbering && place.value==='Custom') place.value=preset;
      discard();
      paint();
      record();
    }
    function selection() {
      if (!pages.value.trim()) return state.page-1;
      const set = new Set();
      let count = 0;
      for (const part of pages.value.split(',')) {
        const match = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
        if (!match) return;
        const a=+match[1], b=+(match[2]||a);
        count += Math.abs(a-b)+1;
        if (!a || !b || Math.max(a,b)>state.count || count>250) return;
        for (let n=a;;n+=a<b?1:-1) {
          set.add(n);
          if (n===b) break;
        }
      }
      return [...set].indexOf(state.page);
    }
    let preset;
    function paint() {
      const index = selection();
      const invalid = fields.find(el=>!el.validity.valid);
      const degrees = water ? +angle.value : 0;
      if (numbering) {
        if (place.value!=='Custom') preset=place.value;
        place.value=marks[0].at?'Custom':preset;
      }
      const c = Math.cos(degrees*Math.PI/180), s = Math.abs(Math.sin(degrees*Math.PI/180));
      if (water) level.textContent = opacity.value+'%';
      toggle.textContent = clean?'Show guides':'Hide guides';
      let any = false;
      for (const m of marks) {
        const text = numbering?String(+start.value+index):m.source.value.trim();
        any ||= !!text;
        m.box.hidden = !!invalid || !(index>=0) || !text;
        if (m.box.hidden) continue;
        // Mirror pageMarks in the PDF writer using local font metrics.
        const len = measure.measureText(text).width/100;
        const w = c*len+s*1.25, h = s*len+c*1.25;
        const pt = Math.min(+size.value,.9*width/w,.9*height/h);
        m.dx = w*pt/2;
        m.dy = h*pt/2;
        const align = water || numbering?'Center':place.value;
        const edge = water?'Center':numbering?place.value:m.key==='header'?'Top':'Bottom';
        m.x = m.at?m.at[0]*width:align==='Center'?width/2:align==='Left'?20+m.dx:width-20-m.dx;
        m.y = m.at?m.at[1]*height:edge==='Center'?height/2:edge==='Top'?20+m.dy:height-20-m.dy;
        clamp(m);
        m.ink.textContent = text;
        m.ink.style.color = 'rgba(0,0,0,'+(water?opacity.value/100:1)+')';
        // Leave space for accumulated glyph rounding on long, auto-shrunk labels.
        const previewSize = pt < +size.value ? pt*.99 : pt;
        Object.assign(m.box.style,{left:100*m.x/width+'%',top:100*m.y/height+'%',fontSize:100*previewSize/width+'cqw',
          transform:'translate(-50%,-50%) rotate('+(-degrees)+'deg)',outline:clean?'none':'1px dashed #2557db'});
      }
      const error = invalid?'Check '+invalid.getAttribute('aria-label')+'.':index===undefined?
        'Choose pages from 1 to '+state.count+' (up to 250 entries).':!any?'Enter text to preview.':'';
      const help = clean?'Guides hidden.':'Drag text or use arrow keys to move it.';
      const number = numbering?'Number '+marks[0].ink.textContent+'. ':'';
      hint.textContent = error || (index<0?'This page is excluded.':number+help);
      return !error;
    }
    function clamp(m) {
      m.x = Math.max(m.dx,Math.min(width-m.dx,m.x));
      m.y = Math.max(m.dy,Math.min(height-m.dy,m.y));
    }
    function move(m,x,y) {
      m.x=x; m.y=y;
      clamp(m);
      m.at=[m.x/width,m.y/height];
      discard();
      paint();
    }
    return {
      id,label:labels[id],
      reset() {
        drag=null; clean=false;
        for (const el of fields) el.value=el.defaultValue;
        if (place) { place.selectedIndex=0; preset=place.value; }
        for (const m of marks) {m.at=null; m.ink.textContent=''}
      },
      snapshot:()=>({values:fields.map(el=>el.value),at:marks.map(m=>m.at),place:place?.value,preset}),
      restore(saved) {
        fields.forEach((el,i)=>el.value=saved.values[i]);
        marks.forEach((m,i)=>m.at=saved.at[i]);
        if (place) { preset=saved.preset; place.value=saved.place; }
        paint();
      },
      show(data) { width=data.width; height=data.height; paint() },
      down(e) {
        const m=marks.find(m=>m.box.contains(e.target));
        if (!m) return;
        drag={m,at:m.at,x:m.x,y:m.y,event:e};
        return true;
      },
      move(e) {
        if (!drag) return;
        const rect=paper.getBoundingClientRect();
        move(drag.m,drag.x+(e.clientX-drag.event.clientX)*width/rect.width,
          drag.y+(e.clientY-drag.event.clientY)*height/rect.height);
      },
      up() { if (drag && drag.at!==drag.m.at) record(); drag=null },
      zoom() { this.cancel() },
      cancel() { if (drag) {drag.m.at=drag.at; drag=null; paint()} },
      exportOptions() {
        if (!paint()) return;
        const options = Object.fromEntries(fields.map(el=>[el.name,el.value.trim()]));
        options.place=place?.value;
        options.positions=Object.fromEntries(marks.map(m=>[m.key,m.at]));
        return options;
      }
    };
  }
})();
