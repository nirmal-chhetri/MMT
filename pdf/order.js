(() => {
  'use strict';
  const mmt = window.MMT ||= {};
  mmt.panels ||= {};

  function add(parent, tag, text = '', cls = '') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    parent.append(el);
    return el;
  }
  const group = (parent, cls) => add(parent, 'div', '', cls);
  function button(parent, text, action, label) {
    const el = add(parent, 'button', text);
    if (label) el.setAttribute('aria-label', label);
    el.onclick = action;
    return el;
  }
  function input(parent, label, props) {
    const el = Object.assign(add(parent, 'input'), props);
    el.setAttribute('aria-label', label);
    return el;
  }

  mmt.mountOrder = (root,ctx,contact) => {
    const limit=contact?36:250;
    const tool = group(root,'pdf-tool pdf-live order');
    const drop = add(tool,'label','','drop');
    drop.append(ctx.icon('image'));
    const title = add(drop,'strong','Choose a PDF or drop it here');
    add(drop,'small','Up to 25 MiB · 250 pages · Stays on this device');
    const picker = input(drop,'Choose PDF',{type:'file',accept:'.pdf',disabled:true});
    const panel = group(tool,'order-panel');
    const bar = group(panel,'order-bar');
    const count = add(bar,'strong');
    const history = mmt.pdfHistory(tool,bar,button,
      ()=>({items,options:sheet?.options()}),saved=>{
        items = saved.items;
        sheet?.restore(saved.options);
        refresh();
      });
    button(bar,'Reset',()=>commit(original()));
    const help=add(panel,'small','Drag pages or use the arrows to move them. Swipe the button rows to scroll. Numbers show the original pages.');
    const skip = button(bar,'Skip to page sequence',()=>seq.focus());
    skip.className='skip';
    const grid = group(panel,'order-grid');
    grid.setAttribute('role','group');
    grid.setAttribute('aria-label','Page thumbnails');
    const label = add(panel,'label','Page sequence');
    const seq = input(label,'Page sequence',{name:'pages',maxLength:1500});
    add(label,'small','Repeat a number to duplicate a page. Try 3,1,3,2 or 3–1.');
    const actions = group(tool,'pdf-actions');
    const clear = button(actions,'Clear',reset);
    clear.className = 'link';
    function build() {
      send(contact?'contact':'organize',{
        pages:items.map(p=>p.n).join(','),turns:items.map(p=>p.turn),...sheet?.options()
      });
    }
    const save = button(actions,contact?'Make contact sheet':'Save PDF',build);
    save.className = 'primary';
    const stop = button(actions,'Cancel',()=>{
      canceled = stop.hidden = true;
      status.textContent = 'Canceling…';
      worker.postMessage({id:'cancel'});
    });
    stop.hidden=true;
    const status = add(tool,'p','','pdf-status');
    status.setAttribute('role','status');
    const output = group(tool,'pdf-output');
    const sheet=contact?.({panel,bar,grid,help,label,save,build,discard,add,group,button,record:history.record});
    let worker,file,result,timer,drag,frame,busy,canceled,total,items,urls;
    const original = ()=>Array.from({length:Math.min(limit,total)},(_,i)=>({n:i+1,turn:0}));
    function discard() {
      if (result) URL.revokeObjectURL(result);
      result = null;
      output.replaceChildren();
      status.textContent = '';
    }
    function reset() {
      cancel();
      sheet?.reset();
      discard();
      for (const url of urls||[]) if (url) URL.revokeObjectURL(url);
      urls = [];
      items = [];
      history.reset();
      grid.replaceChildren();
      picker.value = seq.value = '';
      file = null;
      title.textContent = 'Choose a PDF or drop it here';
      tool.classList.remove('has-file');
      panel.hidden = actions.hidden = true;
    }
    function commit(next,focus,typing=false) {
      items = next;
      history.record(typing?seq:null);
      refresh(typing);
      if (focus!=null) {
        const card = grid.children[Math.min(focus,items.length-1)];
        card.querySelector('button:enabled').focus({preventScroll:true});
        card.scrollIntoView({block:'nearest'});
      }
    }
    function move(i,j) {
      if (i===j) return;
      const next = items.slice();
      next.splice(j,0,...next.splice(i,1));
      commit(next,j);
    }
    function refresh(typing=false) {
      cancel();
      discard();
      seq.setCustomValidity('');
      if (!typing) seq.value = items.map(p=>p.n).join(',');
      count.textContent = items.length+(items.length===1?' page':' pages');
      grid.replaceChildren();
      grid.inert = false;
      save.disabled = !!busy;
      items.forEach(({n,turn},i)=>{
        const card = group(grid,'order-card');
        const sheet = group(card,'order-sheet');
        const img = add(sheet,'img');
        img.alt = 'Original page '+n;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.draggable = false;
        if (urls[n-1]) img.src = urls[n-1];
        img.style.transform = 'rotate('+turn+'deg)';
        add(sheet,'span',String(n));
        sheet.onpointerdown = e=>startDrag(e,i,card);
        const row = group(card,'order-row');
        const action = (text,name,fn)=>{
          const el = button(row,text,fn,name+' at position '+(i+1));
          el.title = name;
          return el;
        };
        action('‹','Move earlier',()=>move(i,i-1)).disabled = i===0;
        action('›','Move later',()=>move(i,i+1)).disabled = i===items.length-1;
        action('↻','Rotate clockwise',()=>{
          const next = items.slice();
          next[i] = {n,turn:(turn+90)%360};
          commit(next);
          grid.children[i].querySelectorAll('button')[2].focus();
        });
        action('×','Delete',()=>commit(items.filter((_,j)=>j!==i),i)).disabled = items.length===1;
      });
      requestMissing();
    }
    // Contact sheets start with at most 36 thumbnails. Only render later
    // pages if they appear in the current selection, including after undo.
    function requestMissing() {
      if (!sheet || busy || !seq.validity.valid) return;
      const pages=[...new Set(items.map(p=>p.n).filter(n=>!urls[n-1]))];
      if (pages.length) send('thumbnails',{pages:pages.join(',')});
    }
    seq.oninput = ()=>{
      discard();
      const next = [];
      const pool = items.slice();
      for (const part of seq.value.split(',')) {
        const m = /^\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*$/.exec(part);
        const a = +m?.[1], b = +(m?.[2]||a);
        if (!a || !b || Math.max(a,b)>total || next.length+Math.abs(a-b)>=limit) {
          status.textContent = 'Use pages 1–'+total+' and up to '+limit+' output pages.';
          seq.setCustomValidity(status.textContent);
          grid.inert = save.disabled = true;
          return;
        }
        for (let n=a;;n+=a<b?1:-1) {
          const i = pool.findIndex(p=>p.n===n);
          next.push(i<0?{n,turn:0}:pool.splice(i,1)[0]);
          if (n===b) break;
        }
      }
      commit(next,null,true);
    };
    function cancel() {
      if (!drag) return;
      cancelAnimationFrame(frame);
      drag.card.classList.remove('moving');
      drag.card.style.transform = '';
      grid.children[drag.j]?.classList.remove('target');
      drag = null;
    }
    function track() {
      const {card,x,y,dx,dy} = drag;
      const bounds = grid.getBoundingClientRect();
      if (y<bounds.top+32) grid.scrollTop -= 9;
      if (y>bounds.bottom-32) grid.scrollTop += 9;
      card.style.transform = '';
      const b = card.getBoundingClientRect();
      card.style.transform = 'translate('+(x-b.left-dx)+'px,'+(y-b.top-dy)+'px)';
      const hit = document.elementFromPoint(x,y)?.closest('.order-card');
      if (hit || (x>=b.left && x<=b.right && y>=b.top && y<=b.bottom)) {
        grid.children[drag.j].classList.remove('target');
        drag.j = hit ? Array.from(grid.children).indexOf(hit) : drag.i;
        if (drag.i!==drag.j) grid.children[drag.j].classList.add('target');
      }
      frame = requestAnimationFrame(track);
    }
    function startDrag(e,i,card) {
      if (!e.isPrimary || e.button || drag) return;
      const b = card.getBoundingClientRect();
      const x=e.clientX,y=e.clientY;
      drag = {i,j:i,card,x,y,dx:x-b.left,dy:y-b.top};
      grid.setPointerCapture(e.pointerId);
      card.classList.add('moving');
      track();
    }
    grid.onpointermove = e=>{
      if (drag && e.isPrimary) { drag.x=e.clientX; drag.y=e.clientY; }
    };
    grid.onpointerup = e=>{
      if (!drag || !e.isPrimary) return;
      const bounds = grid.getBoundingClientRect();
      if (e.clientX<bounds.left || e.clientX>bounds.right || e.clientY<bounds.top || e.clientY>bounds.bottom) {
        cancel();
        return;
      }
      cancelAnimationFrame(frame);
      grid.onpointermove(e);
      track();
      const {i,j} = drag;
      cancel();
      move(i,j);
    };
    grid.onlostpointercapture = grid.onpointercancel = cancel;
    const escape = e=>{ if (e.key==='Escape') cancel(); };
    document.addEventListener('keydown',escape);
    function send(id,options) {
      discard();
      busy = id;
      stop.hidden = canceled = false;
      panel.inert = !(id==='thumbnails' && options.pages);
      picker.disabled = save.disabled = true;
      status.textContent = 'Processing on this device…';
      worker.postMessage({id,files:[file],options,track:true});
      timer = setTimeout(()=>fail('Time limit reached. Try a smaller PDF.'),60000);
    }
    function fail(message) {
      clearTimeout(timer);
      busy = null;
      stop.hidden = true;
      worker?.terminate();
      reset();
      picker.disabled = true;
      status.textContent = message;
      retry.hidden = false;
    }
    function receive({data}) {
      if (data.ready) {
        clearTimeout(timer);
        if (data.canvas===false) {
          worker.terminate();
          status.textContent=mmt.canvasNotice;
          return;
        }
        picker.disabled = false;
        status.textContent = 'Ready offline';
        return;
      }
      if (data.progress) {
        if (!canceled && seq.validity.valid) mmt.pdfProgress(status,data);
        return;
      }
      if (data.count) {
        total = data.count;
        sheet?.start(total);
        items = original();
        history.reset();
        panel.hidden = false;
        refresh();
        return;
      }
      if (data.thumb) {
        const url=URL.createObjectURL(data.thumb);
        urls[data.index]=url;
        if (sheet) {
          items.forEach(({n},i)=>{
            if (n===data.index+1) grid.children[i].querySelector('img').src=url;
          });
        } else grid.children[data.index].querySelector('img').src=url;
        return;
      }
      clearTimeout(timer);
      const initial = busy==='thumbnails' && panel.inert;
      stop.hidden = true;
      busy = null;
      panel.inert = picker.disabled = false;
      save.disabled = !seq.validity.valid;
      status.textContent = seq.validationMessage;
      if (canceled) {
        sheet?.edit();
        if (initial) reset();
        status.textContent='Canceled.';
      } else if (data.error) {
        sheet?.edit();
        if (panel.hidden || !items.every(p=>urls[p.n-1])) reset();
        status.textContent = data.error;
      } else if (data.complete) {
        requestMissing();
      } else if (data.blob) {
        result = URL.createObjectURL(data.blob);
        sheet?.show(result,data);
        const link = add(output,'a',contact?'Download contact sheet':'Download organized PDF','primary');
        link.href = result;
        link.download = data.name;
        status.textContent = 'Ready · '+Math.ceil(data.blob.size/1024)+' KiB';
      }
    }
    async function start() {
      retry.hidden = true;
      try {
        worker = await mmt.startPdfWorker('render',ctx);
        if (!worker) return;
        timer = setTimeout(()=>fail('Unable to start the PDF worker.'),20000);
        worker.onmessage = receive;
        worker.onerror = ()=>fail('Unable to process this PDF.');
      } catch { fail('Unable to start the PDF worker.'); }
    }
    const retry = button(tool,'Restart',start);
    function choose(f) {
      if (!f || picker.disabled) return;
      reset();
      file = f;
      title.textContent = 'Replace PDF';
      tool.classList.add('has-file');
      actions.hidden = false;
      send('thumbnails',{limit});
    }
    picker.onchange = ()=>choose(picker.files[0]);
    drop.ondragover = e=>e.preventDefault();
    drop.ondrop = e=>{ e.preventDefault(); choose(e.dataTransfer.files[0]); };
    clear.onclick = ()=>{
      if (busy) { fail('Canceled.'); retry.focus(); }
      else { reset(); picker.focus(); }
    };
    reset();
    start();
    return ()=>{clearTimeout(timer); worker?.terminate(); reset(); document.removeEventListener('keydown',escape);};
  };
})();
