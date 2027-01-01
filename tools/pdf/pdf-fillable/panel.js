window.MMT.pdfPreview('pdf-fillable', api => {
  'use strict';
  const {add,group,button,input,adjust,paper,hint,state,discard} = api;
  const tools = group(adjust,'crop-pages');
  const other = group(adjust,'crop-pages');
  adjust.style.gridTemplateColumns = 'minmax(0,1fr)';
  const kinds = ['Text','Multiline','Checkbox','Dropdown'];
  kinds.forEach((kind,i)=>button(i<2?tools:other,'Add '+kind.toLowerCase(),()=>insert(kind)));
  const answers = new Map();
  const test = button(adjust,'Test form',()=>{ answers.clear(); testing=!testing; show(); });
  const list = add(adjust,'select','','redact-list');
  list.setAttribute('aria-label','Fields on this page');
  list.onchange = ()=>{ current=fields[+list.value]; show(); };
  const props = group(adjust,'scan-settings');
  props.style.gridTemplateColumns = 'minmax(0,1fr)';
  const name = input(add(props,'label','Field name'),'Field name',{name:'fieldname',maxLength:100,autocomplete:'off'});
  const label = add(props,'label','Choices, one per line');
  const choices = add(label,'textarea');
  choices.rows = 3;
  const check = add(props,'label','','check-row');
  const required = input(check,'Required',{type:'checkbox'});
  check.append('Required');
  const coords = group(props,'scan-settings crop-fields');
  const numbers = ['Left','Top','Width','Height'].map((key,i)=>{
    const el = input(add(coords,'label',key+' (pt)'),key,{type:'number',min:i<2?0:8,step:'any'});
    el.onchange = ()=>{
      if (!el.value || !el.validity.valid) return position();
      current['xywh'[i]] = +el.value;
      discard();
      position();
      api.record();
    };
    return el;
  });
  button(props,'Delete field',()=>{
    fields.splice(fields.indexOf(current),1);
    current = local()[0];
    discard();
    show();
    api.record();
  });
  const count = add(adjust,'small');
  const layer = group(paper,'form-design');
  paper.classList.add('cropping');
  paper.style.containerType = 'inline-size';
  let fields,current,drag,testing,W,H,box;
  const local = ()=>fields.filter(f=>f.page===state.page);
  function insert(kind) {
    let i=1;
    while (fields.some(f=>f.name===kind+' '+i)) i++;
    const h = kind==='Multiline'?76:30;
    current = {kind,name:kind+' '+i,page:state.page,x:W*.12,
      y:H*.15+(local().length*52)%(H*.65),w:kind==='Checkbox'?30:W*.45,h,
      choices:'Option 1\nOption 2',required:false};
    fields.push(current);
    discard();
    show();
    api.record();
  }
  function change(e) {
    discard();
    current.name = name.value;
    current.required = required.checked;
    current.choices = choices.value;
    list.selectedOptions[0].text = caption(current);
    api.record(e.target===required?null:e.target);
    position();
  }
  name.oninput = required.onchange = choices.oninput = change;
  const caption = f=>f.kind+' · '+(f.name.trim()||'Unnamed')+(f.required?' *':'');
  const options = f=>f.choices.split('\n').map(s=>s.trim()).filter(Boolean);
  const pct = (x,w)=>100*x/w+'%';
  function position(f=current,el=box) {
    f.w = Math.min(W,f.w);
    f.h = Math.min(H,f.h);
    f.x = Math.max(0,Math.min(f.x,W-f.w));
    f.y = Math.max(0,Math.min(f.y,H-f.h));
    Object.assign(el.style,{left:pct(f.x,W),top:pct(f.y,H),width:pct(f.w,W),height:pct(f.h,H),
      fontSize:100*Math.min(18,f.h*.65)/W+'cqw'});
    if (!testing) el.firstChild.textContent = f.kind==='Checkbox'?'':f.name+(f.required?' *':'');
    if (f===current) numbers.forEach((n,i)=>n.value=+f['xywh'[i]].toFixed(2));
  }
  function render(f) {
    const tag = f.kind==='Multiline'?'textarea':f.kind==='Dropdown'?'select':'input';
    const el = add(layer,testing?tag:'div');
    const active = f===current && !testing;
    Object.assign(el.style,{position:'absolute',margin:'0',minHeight:'0',padding:'0',resize:'none',
      color:'#163571',background:testing?'#f2f7ff':'#dceaffda',border:'1px solid #4874cb',borderRadius:'2px'});
    if (testing) {
      el.onpointerdown = e=>e.stopPropagation();
      el.setAttribute('aria-label',f.name);
      el.autocomplete = 'off';
      if (f.kind==='Checkbox') el.type = 'checkbox';
      if (tag==='select') {
        el.add(new Option('',''));
        for (const item of options(f)) el.add(new Option(item));
      }
      const key = f.kind==='Checkbox'?'checked':'value';
      if (answers.has(f)) el[key] = answers.get(f);
      el.oninput = ()=>answers.set(f,el[key]);
    } else {
      el.dataset.index = fields.indexOf(f);
      el.className = 'crop-frame';
      if (!active) el.style.outline = 'none';
      Object.assign(add(el,'div').style,{overflow:'hidden',whiteSpace:'nowrap',height:'100%',
        textAlign:'center',alignContent:'center',pointerEvents:'none'});
      if (active) {
        box = el;
        el.style.zIndex = 1;
        for (const dir of ['nw','ne','sw','se']) {
          const dot = add(el,'span');
          dot.dataset.dir = dir;
          dot.style.width = dot.style.height = '32px';
          // Keep a draggable center even on a small checkbox at Fit zoom.
          const low = 'min(0px, 50% - 22px)', high = 'max(100%, 50% + 22px)';
          dot.style.left = dir.includes('w')?low:high;
          dot.style.top = dir.includes('n')?low:high;
          dot.style.cursor = dir+'-resize';
        }
      }
    }
    position(f,el);
  }
  function show() {
    layer.replaceChildren();
    list.replaceChildren();
    const page = local();
    for (const f of page) {
      list.add(new Option(caption(f),fields.indexOf(f)));
      render(f);
    }
    list.value = fields.indexOf(current);
    tools.hidden = other.hidden = testing;
    list.hidden = props.hidden = testing || !current;
    if (current) {
      name.value = current.name;
      required.checked = current.required;
      label.hidden = current.kind!=='Dropdown';
      choices.value = current.choices;
    }
    test.disabled = !fields.length;
    test.textContent = testing?'Edit fields':'Test form';
    count.textContent = page.length+' on this page · '+fields.length+' new in this PDF';
    hint.textContent = testing?'Try the new fields. Test answers are discarded.' :
      current?'Drag a field to move it. Resize from a corner.':'Add a field, then drag it into place.';
  }
  function move(e) {
    if (!drag) return;
    const {a,b,r,start,d} = drag;
    const dx = (e.clientX-a)*W/r.width, dy = (e.clientY-b)*H/r.height;
    let {x,y,w,h} = start;
    if (!d) { x+=dx; y+=dy; }
    else {
      if (d.includes('w')) { x=Math.max(0,Math.min(x+w-8,x+dx)); w+=start.x-x; }
      else w=Math.max(8,Math.min(W-x,w+dx));
      if (d.includes('n')) { y=Math.max(0,Math.min(y+h-8,y+dy)); h+=start.y-y; }
      else h=Math.max(8,Math.min(H-y,h+dy));
    }
    if (dx || dy) discard();
    Object.assign(current,{x,y,w,h});
    position();
  }
  function cancel() {
    if (drag) { Object.assign(current,drag.start); drag=null; position(); }
  }
  return {
    id:'fillable',label:'Create form',
    reset() {
      answers.clear();
      fields=[];
      drag=current=null;
      testing=false;
      name.value=choices.value='';
      show();
    },
    snapshot:()=>({items:fields.map(f=>({...f})),index:fields.indexOf(current)}),
    restore({items,index},same) {
      answers.clear();
      testing=false;
      fields=items.map(f=>({...f}));
      current=fields[index]?.page===state.page?fields[index]:local()[0];
      if (same) show();
    },
    show(data) {
      W=data.width; H=data.height;
      current=local()[0];
      show();
    },
    zoom:cancel,cancel,
    down(e) {
      const hit = e.target.closest('[data-index]');
      if (!hit || testing) return false;
      current=fields[+hit.dataset.index];
      const a=e.clientX,b=e.clientY,rect=hit.getBoundingClientRect();
      const center = Math.abs(a-rect.left-rect.width/2)<7 && Math.abs(b-rect.top-rect.height/2)<7;
      drag={a,b,r:paper.getBoundingClientRect(),start:{...current},d:!center && e.target.dataset.dir};
      paper.tabIndex=-1;
      paper.focus({preventScroll:true});
      show();
      return true;
    },
    move,
    up(e) {
      move(e);
      if (drag && [...'xywh'].some(k=>current[k]!==drag.start[k])) api.record();
      drag=null;
    },
    exportOptions() {
      const names = fields.map(f=>f.name.trim());
      if (!names.length || names.includes('') || new Set(names).size!==names.length) {
        hint.textContent='Add fields with unique, nonempty names.';
        return;
      }
      return {fields:fields.map((f,i)=>({...f,name:names[i],options:options(f)}))};
    }
  };
});
