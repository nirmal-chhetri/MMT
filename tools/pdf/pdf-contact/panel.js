window.MMT.panels['pdf-contact']={
  mount:(root,ctx)=>window.MMT.mountOrder(root,ctx,contactSheet)
};

function contactSheet({panel,bar,grid,help,label,save,build,discard,add,group,button,record}) {
  const settings=group(panel,'order-bar');
  settings.style.flexWrap='wrap';
  panel.prepend(settings);
  const menus=[];
  function menu(title,name,options) {
    const field=add(settings,'label',title);
    field.style.flex='1 1 124px';
    const select=add(field,'select');
    select.name=name;
    for (const v of options) select.add(new Option(v,v));
    select.onchange=()=>{
      record();
      if (preview.hidden) discard();
      else build();
    };
    menus.push(select);
    return select;
  }
  menu('Columns','columns',[3,2,4,5,6]);
  menu('Page labels','labels',['Source page','Position','None']);
  menu('Background','background',['Gray','White']);
  const note=add(panel,'small');
  bar.before(note);
  const preview=group(panel,'pdf-output');
  const tools=group(preview,'order-bar');
  tools.style.flexWrap='wrap';
  const dims=add(tools,'strong');
  button(tools,'Edit pages',()=>{edit();discard()});
  const zoom=button(tools,'100%',()=>scale(zoom.textContent==='100%'));
  const viewport=group(preview);
  viewport.style.cssText='overflow:auto;max-height:60svh;margin-top:10px;border:1px solid var(--edge);border-radius:8px';
  viewport.tabIndex=0;
  viewport.setAttribute('role','region');
  viewport.setAttribute('aria-label','Contact sheet preview');
  const img=add(viewport,'img');
  img.alt='Contact sheet';
  img.style.cssText='display:block;margin:auto';
  function scale(actual) {
    img.style.maxWidth=actual?'none':'100%';
    img.style.maxHeight=actual?'none':'60svh';
    zoom.textContent=actual?'Fit':'100%';
  }
  function edit() {
    preview.hidden=true;
    img.removeAttribute('src');
    for (const el of [bar,help,grid,label,save,note]) el.hidden=false;
  }
  return {
    edit,
    restore(values) {
      edit();
      for (const el of menus) el.value=values[el.name];
    },
    options:()=>Object.fromEntries(menus.map(el=>[el.name,el.value])),
    start(total) {
      note.textContent=total>36?'This PDF has '+total+' pages. Enter up to 36 below. Reset selects the first 36.':
        'Arrange up to 36 pages, then make the sheet to preview your PNG.';
    },
    reset() {
      edit();
      for (const el of menus) el.selectedIndex=0;
    },
    show(url,{width,height}) {
      const first=preview.hidden;
      for (const el of [bar,help,grid,label,save,note]) el.hidden=true;
      preview.hidden=false;
      dims.textContent=width+' × '+height+' px';
      img.src=url;
      if (first) {
        scale(false);
        viewport.scrollTop=viewport.scrollLeft=0;
        settings.scrollIntoView({block:'nearest'});
      }
    }
  };
}
