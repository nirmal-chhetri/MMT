(() => {
  const {register,calculator,button,element,choice,field,download,requireValue:check}=window.MMT.utilities;
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  function address(value){
    const target=new URL(value);
    check(['http:','https:'].includes(target.protocol) && !target.username && !target.password,'Use an HTTP or HTTPS destination without credentials.');
    return target.href;
  }
  calculator('html-link html-table redirect-rule line-count',{
    'html-link':{Link:[{Destination:'https://example.org/',Label:'Read more',Open:['Same tab','New tab']},(url,label,mode)=>
      '<a href="'+escape(address(url))+'"'+(mode==='New tab'?' target="_blank" rel="noopener noreferrer"':'')+'>'+escape(label)+'</a>']},
    'html-table':{Table:[{Caption:'Inventory','Rows separated by newlines, columns by tabs':'Item\tCount\nBooks\t5'},(caption,s)=>{
      const rows=s.split('\n').map(r=>r.split('\t'));
      check(rows.every(r=>r.length===rows[0].length),'Use the same number of columns on every line.');
      const head=rows.shift().map(cell=>'<th scope="col">'+escape(cell)+'</th>').join('');
      return '<table>\n<caption>'+escape(caption)+'</caption>\n<thead><tr>'+head+'</tr></thead>\n<tbody>\n'+rows.map(row=>
        '<tr>'+row.map(v=>'<td>'+escape(v)+'</td>').join('')+'</tr>').join('\n')+'\n</tbody>\n</table>';
    }]},
    'redirect-rule':{Redirect:[{Server:['Cloudflare Pages','Apache','Nginx'],'Old path':'/before',Destination:'https://example.org/after'},(server,path,url)=>{
      const dest=address(url);
      check(/^\/[\w./-]*$/.test(path)&&/^https?:\/\/[a-z0-9.:-]+\/[\w./-]*$/i.test(dest),'Use simple paths without spaces, parameters or special characters.');
      if(server==='Apache')return 'RedirectMatch 301 ^'+path.replaceAll('.','\\.')+'$ '+dest;
      if(server==='Nginx')return 'location = '+path+' { return 301 '+dest+'; }';
      return path+' '+dest+' 301';
    }]},
    'line-count':{Count:[{Text:'One\n\nThree'},s=>{
      const rows=s.split(/\r?\n/),blank=rows.filter(r=>!r.trim()).length;
      return 'Lines  '+rows.length+'\nBlank  '+blank+'\nNonblank  '+(rows.length-blank)+'\nLongest  '+Math.max(...rows.map(r=>[...r].length));
    }]}
  });

  // Only construct allowed HTML elements. No parser can request a remote resource.
  register('html-editor',(root,ctx)=>{
    const allowed=new Set('h1 h2 h3 h4 h5 h6 p b strong i em s u blockquote code pre br hr ul ol li table caption thead tbody tr th td span div sup sub mark'.split(' '));
    const input=field(root,'HTML source',{rows:8,maxLength:30000,spellcheck:false,value:'<h2>Shopping</h2>\n<ul><li>Rice</li><li>Tea</li></ul>'},'textarea');
    const preview=element('div','','preview');
    function render(){
      preview.replaceChildren();
      const stack=[preview];
      let skipped=0;
      for(const token of input.value.match(/<[^>]*>|[^<]+|</g)||[]){
        const m=/^<(\/?)([a-z0-9]+)\b/i.exec(token);
        if(!m){
          stack.at(-1).append(token.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&amp;','&'));
          continue;
        }
        const tag=m[2].toLowerCase();
        if(!allowed.has(tag)){skipped++;continue;}
        if(m[1]){
          if(stack.length>1 && stack.at(-1).localName===tag)stack.pop();
        }else if(stack.length<48){
          const el=element(tag);stack.at(-1).append(el);
          if(!['br','hr'].includes(tag))stack.push(el);
        }
      }
      ctx.setNotice('Preview ignores attributes and unsupported tags. Skipped '+skipped+' tags.');
    }
    input.oninput=render;
    root.append(element('p','Safe preview · formatting and tables only'),preview,button('Copy source',()=>ctx.copyResult(input)));
    render();
  });

  register('svg-editor',(root,ctx)=>{
    const input=field(root,'SVG source · basic shapes and paths',{rows:7,maxLength:30000,spellcheck:false,
      value:'<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="#2456da"/></svg>'},'textarea');
    const size=field(root,'Longest side (px)',{type:'number',min:16,max:2048,value:600});
    const format=choice(root,'Download format',['PNG','JPEG','SVG']);
    const img=element('img');img.alt='SVG preview';
    const tags=new Set(['svg','rect','circle','ellipse','path','line','polygon','polyline','g']);
    const attrs=new Set('viewBox x y width height cx cy r rx ry x1 x2 y1 y2 d points stroke-width opacity transform'.split(' '));
    let url,blob;
    const save=button('Download',()=>{
      if(format.value==='SVG')return download(blob,'drawing.svg');
      const canvas=element('canvas'),type='image/'+format.value.toLowerCase();
      canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
      const p=canvas.getContext('2d');
      if(format.value==='JPEG'){p.fillStyle='white';p.fillRect(0,0,canvas.width,canvas.height);}
      p.drawImage(img,0,0);canvas.toBlob(b=>download(b,'drawing.'+type.slice(6)),type);
    },true);
    function reset(){
      if(url)URL.revokeObjectURL(url);
      url=blob=null;img.hidden=save.disabled=true;
    }
    function render(){
      reset();
      try{
        check(size.validity.valid && size.value,'Choose a size of 16–2048.');
        check(!/<!|<\?|\&/i.test(input.value),'Remove XML declarations, entities and comments.');
        const doc=new DOMParser().parseFromString(input.value,'application/xml');
        check(doc.documentElement.localName==='svg','Use a valid SVG root.');
        function clean(node,d=0){
          check(d<32 && tags.has(node.tagName),'Only groups, paths and basic shapes are supported.');
          const out=document.createElementNS('http://www.w3.org/2000/svg',node.tagName);
          for(const {name,value} of node.attributes){
            if(attrs.has(name) && /^[a-zA-Z0-9.,()\s+%-]+$/.test(value))out.setAttribute(name,value);
            if(['fill','stroke'].includes(name) && /^(#[0-9a-f]{3,8}|[a-z]+)$/i.test(value))out.setAttribute(name,value);
          }
          for(const child of node.children)out.append(clean(child,d+1));
          return out;
        }
        const svg=clean(doc.documentElement);
        if(!svg.hasAttribute('viewBox'))svg.setAttribute('viewBox','0 0 '+(svg.getAttribute('width')||100)+' '+(svg.getAttribute('height')||100));
        const box=svg.getAttribute('viewBox').trim().split(/[\s,]+/).map(Number);
        const [,,w,h]=box;
        check(box.length===4 && box.every(Number.isFinite) && w>0 && h>0,'Use a numeric viewBox with positive dimensions.');
        svg.setAttribute('width',Math.max(1,Math.round(w/Math.max(w,h)*size.value)));
        svg.setAttribute('height',Math.max(1,Math.round(h/Math.max(w,h)*size.value)));
        blob=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'});
        url=URL.createObjectURL(blob);
        img.src=url;
        ctx.setNotice('Preview keeps only supported shapes, transforms and solid colors.');
      }catch(e){ctx.setNotice(e.message);}
    }
    img.onload=()=>{if(url && img.src===url)img.hidden=save.disabled=false;};
    img.onerror=()=>{if(url)ctx.setNotice('Check the SVG markup.');};
    input.oninput=size.oninput=reset;
    root.append(button('Preview',render,true),img,save);
    render();return reset;
  });
})();
