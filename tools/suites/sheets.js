(() => {
  'use strict';
  const actions = {booklet:'Create booklet',nup:'Arrange sheets',resize:'Fit to paper'};
  for (const id in actions) window.MMT.pdfPreview('pdf-'+id,api=>setup(id,api));

  function setup(id,{add,group,button,paper,hint,adjust,state,navigate,record}) {
    const booklet = id==='booklet';
    const fields = [];
    function menu(name,title,values) {
      const select = add(add(adjust,'label',title),'select');
      select.name = name;
      for (const v of values) select.add(new Option(v,v));
      fields.push(select);
      select.onchange = ()=>{
        record();
        navigate(name==='layout'?1:state.page);
      };
      return select;
    }
    menu('paper','Paper size',['A4','Letter','Legal','A5']);
    if (id==='nup') menu('layout','Pages per sheet',[2,4,9]);
    if (id==='resize') menu('orientation','Orientation',['Portrait','Landscape']);
    const margin = menu('margin','Margin per page (pt)',[0,9,18,27,36]);
    const overlay = group(paper,'note-layer');
    const dimensions = add(adjust,'small');
    const tools = group(adjust,'crop-pages');
    function guides(visible) {
      overlay.hidden = !visible;
      toggle.textContent = visible?'Hide guides':'Show guides';
    }
    const toggle = button(tools,'',()=>guides(overlay.hidden));
    const flip = booklet && button(tools,'Flip sheet',()=>navigate(state.page+(state.page%2?1:-1)));
    if (booklet) add(adjust,'small','Print double-sided in landscape. Flip on the short edge and fold down the center.');
    add(adjust,'small','Blue guides and page labels won’t print. Check your printer’s margins. Form fields and annotations are omitted.');
    const options = ()=>Object.fromEntries(fields.map(el=>[el.name,el.value]));

    function show({width,height,slots,cols,rows}) {
      const n = state.page;
      const side = n%2?'Front':'Back';
      const title = booklet?'Sheet '+Math.ceil(n/2)+' of '+state.count/2+' · '+side:'Output page '+n+' of '+state.count;
      if (flip) flip.textContent = n%2?'Show back':'Show front';
      const mm = pt=>Math.round(pt*25.4/72);
      dimensions.textContent = mm(width)+' × '+mm(height)+' mm · '+(width>height?'Landscape':'Portrait');
      const labels = slots.map(i=>i===null?'Blank':i+1);
      hint.textContent = title+' · Source '+(slots.length===1?'page ':'pages ')+labels.join(', ');
      overlay.replaceChildren();
      for (const [pos,label] of labels.entries()) {
        const cell = group(overlay);
        Object.assign(cell.style,{position:'absolute',width:100/cols+'%',height:100/rows+'%',
          left:pos%cols*100/cols+'%',top:Math.floor(pos/cols)*100/rows+'%',
          outline:'1px dashed #2557db',outlineOffset:'-1px'});
        if (+margin.value) {
          const box = group(cell);
          Object.assign(box.style,{position:'absolute',border:'1px solid #2557db99',
            inset:100*margin.value*rows/height+'% '+100*margin.value*cols/width+'%'});
        }
        const badge = add(cell,'span',label);
        Object.assign(badge.style,{position:'absolute',top:'3px',left:'3px',background:'#2557db',
          color:'white',borderRadius:'4px',fontSize:'12px',padding:'1px 5px'});
      }
    }
    return {
      id,label:actions[id],show,
      preview:()=>({print:id,...options()}),
      exportOptions:options,
      snapshot:options,
      restore(value) {
        fields.forEach(el=>el.value=value[el.name]);
        navigate(1);
      },
      reset() {
        for (const el of fields) el.selectedIndex=0;
        overlay.replaceChildren();
        dimensions.textContent='';
        guides(true);
      }
    };
  }
})();
