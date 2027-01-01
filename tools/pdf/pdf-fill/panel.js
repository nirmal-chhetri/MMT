window.MMT.pdfPreview('pdf-fill', api => {
  'use strict';
  const {add,group,button,adjust,side,paper,hint,state,discard} = api;
  adjust.style.gridTemplateColumns = 'minmax(0,1fr)';
  const bar = group(adjust,'crop-pages');
  const prev = button(bar,'Previous field',()=>step(-1));
  const next = button(bar,'Next field',()=>step(1));
  const heading = add(adjust,'strong');
  const fields = group(adjust,'scan-side');
  const summary = add(adjust,'small');
  const reset = button(adjust,'Reset changes',()=>{ clear(); sync(); api.record(); });
  const advanced = add(adjust,'details');
  const toggle = add(advanced,'summary','Edit changes as JSON');
  Object.assign(toggle.style,{cursor:'pointer',color:'var(--accent)',paddingBlock:'8px'});
  const bulk = add(advanced,'label','Changes across pages');
  const json = add(bulk,'textarea');
  json.name = 'json';
  json.autocomplete = 'off';
  json.spellcheck = false;
  json.placeholder = '{"Name":"Sam"}';
  add(bulk,'small','Edit fields above or paste a JSON object. Only changed values are saved into the original form.');
  add(side,'small','Check the downloaded copy before sharing. Form scripts and calculations do not run.');
  const layer = group(paper,'form-fields');
  layer.onpointerdown = e=>e.stopPropagation();
  paper.style.containerType = 'inline-size';
  let pairs = [], changes, error, index;
  function clear() {
    changes = Object.create(null);
    error = json.value = '';
    discard();
  }
  function status() {
    const count = Object.keys(changes).length;
    summary.textContent = error || count+' changed field'+(count===1?'':'s')+' in this PDF';
    reset.disabled = !count && !error;
    prev.disabled = next.disabled = !!error || !pairs.some(p=>!p.f.locked);
    hint.textContent = error || (pairs.length ?
      'Tap a field or use the page list. Gray fields are read-only.' :
      'No supported fields on this page. For a flat PDF, use Annotate PDF.');
  }
  function value(f) {
    return !f.locked && Object.hasOwn(changes,f.name)?changes[f.name]:f.value;
  }
  function sync(source) {
    for (const {f,controls} of pairs) {
      const v = value(f);
      for (const el of controls) {
        el.disabled = f.locked || !!error;
        if (el===source) continue;
        if (f.type==='checkbox') el.checked = v===true;
        else if (f.type==='radio') el.checked = v===f.option;
        else if (f.type==='select') {
          const chosen = Array.isArray(v)?v:[v];
          for (const o of el.options) o.selected = chosen.includes(o.value) ||
            (!f.options.some(([key])=>chosen.includes(key)) && chosen.includes(o.text));
        } else el.value = v;
      }
    }
    status();
  }
  function change(f,el) {
    discard();
    const v = f.type==='checkbox'?el.checked:f.type==='radio'?f.option:
      f.multiple?Array.from(el.selectedOptions,o=>o.value):el.value;
    if (JSON.stringify(v)===JSON.stringify(f.value)) delete changes[f.name];
    else changes[f.name] = v;
    json.value = Object.keys(changes).length?JSON.stringify(changes,null,2):'';
    sync(el);
    api.record(['text','textarea'].includes(el.type)?el:null);
  }
  json.oninput = ()=>{
    discard();
    try {
      const data = JSON.parse(json.value.trim()||'{}');
      if (!data || typeof data!=='object' || Array.isArray(data)) throw Error();
      changes = data;
      error = '';
    } catch { error = 'Enter a valid JSON object or reset changes.'; }
    sync();
    api.record(json);
  };
  function step(by) {
    const open = pairs.filter(p=>!p.f.locked);
    const i = open.indexOf(pairs[index]);
    const p = open[i<0?(by>0?0:open.length-1):(i+by+open.length)%open.length];
    if (p) {
      p.controls[0].scrollIntoView({block:'nearest'});
      p.controls[1].focus();
    }
  }
  function control(parent,f,title,side) {
    const el = add(parent,['select','textarea'].includes(f.type)?f.type:'input');
    if (el.tagName==='INPUT') el.type = f.type;
    el.autocomplete = 'off';
    el.spellcheck = false;
    el.setAttribute('aria-label',(side?'Field list · ':'')+title);
    if (f.required) el.setAttribute('aria-required','true');
    if (f.limit) el.maxLength = f.limit;
    if (f.type==='select') {
      el.multiple = f.multiple;
      if (!f.multiple) el.add(new Option('Choose…',''));
      for (const [key,label] of f.options) el.add(new Option(label,key));
    }
    el.oninput = ()=>change(f,el);
    return el;
  }
  function show({fields:data,width,height}) {
    pairs = [];
    index = -1;
    fields.replaceChildren();
    layer.replaceChildren();
    heading.textContent = 'Page '+state.page+' · '+data.length+' field'+(data.length===1?'':'s');
    for (const f of data) {
      const title = f.name+(f.type==='radio'?' · '+f.option:'');
      const label = add(fields,'label',title+(f.required?' *':'')+(f.locked?' (read-only)':''));
      const onPage = control(layer,f,title,false);
      const inList = control(label,f,title,true);
      const check = ['checkbox','radio'].includes(f.type);
      if (check) {
        label.prepend(inList);
        Object.assign(label.style,{display:'flex',alignItems:'center',gap:'10px',minHeight:'42px'});
        Object.assign(inList.style,{width:'20px',height:'20px',flex:'none'});
      }
      const swap = f.rotation%180;
      const w = swap?f.h:f.w, h = swap?f.w:f.h;
      const pct = (n,d)=>100*n/d+'%';
      Object.assign(onPage.style,{
        position:'absolute',left:pct(f.left+(f.w-w)/2,width),top:pct(f.top+(f.h-h)/2,height),
        width:pct(w,width),height:pct(h,height),transform:'rotate('+f.rotation+'deg)',
        margin:'0',minHeight:'0',padding:check?'0':'0 1%',resize:'none',borderRadius:'2px',
        fontSize:100*Math.min(18,h*.65)/width+'cqw',lineHeight:'1.1',userSelect:'text',
        background:f.locked?'#eee':'#e8f1ff',color:'#102651',border:'1px solid '+(f.locked?'#999':'#5985dd')
      });
      const i = pairs.length;
      const controls = [onPage,inList];
      for (const el of controls) {
        el.onfocus = ()=>{
          index = i;
          onPage.style.outline = '2px solid #2557db';
          label.style.color = 'var(--accent)';
          hint.textContent = title+(f.required?' · required':'');
        };
        el.onblur = ()=>{
          onPage.style.outline = label.style.color = '';
          status();
        };
      }
      pairs.push({f,controls});
    }
    sync();
  }
  return {
    id:'fill',label:'Fill fields',
    reset() {
      fields.replaceChildren();
      layer.replaceChildren();
      pairs = [];
      advanced.open = false;
      clear();
    },
    snapshot:()=>({changes:{...changes},text:json.value,error}),
    restore(value) {
      changes=Object.assign(Object.create(null),value.changes);
      json.value=value.text;
      error=value.error;
      sync();
    },
    show,
    down:()=>false,move(){},up(){},cancel(){},zoom(){},
    exportOptions() {
      if (error || !Object.keys(changes).length) {
        hint.textContent = error || 'Change a form field before saving.';
        return;
      }
      return {json:JSON.stringify(changes)};
    }
  };
});
