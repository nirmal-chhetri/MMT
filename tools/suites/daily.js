(() => {
  const maxBytes=100000;
  const project=(id,items)=>JSON.stringify({version:1,id,items});
  // Reserve enough room to uncheck every item ("false" is longer than "true").
  const fits=(id,items)=>items.length<=500 && new Blob([project(id,items.map(i=>({...i,done:false})))]).size<=maxBytes;
  function readList(id,text){
    const data=JSON.parse(text);
    const valid=(s,n)=>typeof s==='string' && s.length<=n && !/[\r\n]/.test(s);
    if(data?.version!==1 || data.id!==id || !Array.isArray(data.items) || data.items.length>500) throw Error();
    const items=data.items.map(({name,qty,done})=>{
      if(!valid(name,240) || !name.trim() || !valid(qty,id==='task-list'?0:40) || typeof done!=='boolean') throw Error();
      return {name,qty,done};
    });
    if(!fits(id,items)) throw Error();
    return items;
  }
  if(typeof module==='object'){module.exports={readList,project,fits};return;}

  const {register,element,field,button,download,choice,integer,duration}=window.MMT.utilities;
  register('task-list grocery-list',(root,ctx)=>{
    const id=ctx.id,shopping=id==='grocery-list',deleted=[];
    let items=[],editing=null,draft,request=0;
    const fields=element('div','','fields');
    const input=field(fields,shopping?'Item':'Task',{maxLength:240});
    const qty=shopping && field(fields,'Quantity',{maxLength:40,placeholder:'2 kg'});
    const list=element('div'),actions=element('div','','panel-actions');
    const label=i=>i.name+(i.qty?' · '+i.qty:'');
    const save=button('Download .txt',()=>{
      const text=items.map(i=>(i.done?'[x] ':'[ ] ')+label(i)).join('\n');
      download(new Blob([text],{type:'text/plain'}),'list.txt');
    });
    const store=button('Save project',()=>download(new Blob([project(id,items)],{type:'application/json'}),id+'.json'));
    const add=button('Add',submit,true),cancel=button('Cancel',finish);
    const undo=button('Undo deletion',()=>{
      const {item,index}=deleted.at(-1);
      if(!fits(id,[...items,item])) return tooLarge();
      deleted.pop();
      items.splice(index,0,item);
      list.insertBefore(row(item),list.children[index]||null);
      count();
      if(undo.disabled) input.focus();
    });
    const file=element('input');
    file.type='file';file.accept='.json,application/json';file.hidden=true;
    const open=button('Open project',()=>file.click());
    file.onchange=async()=>{
      const selected=file.files[0],ticket=++request;
      file.value='';
      if(!selected) return;
      if(selected.size>maxBytes) return tooLarge();
      const stale=()=>ctx.signal.aborted || ticket!==request;
      try{
        const text=await selected.text();
        if(stale() || editing) return;
        const next=readList(id,text);
        if((items.length || deleted.length || input.value || qty.value) && !confirm('Replace this list, draft and undo history with the saved project?')) return;
        items=next;deleted.length=0;
        list.replaceChildren(...items.map(row));
        finish();
      }catch{
        if(!stale()) ctx.setNotice('Choose a valid '+(shopping?'grocery':'task')+' list project (.json). Your list is unchanged.');
      }
    };
    function count(){
      add.textContent=editing?'Save changes':'Add';
      list.inert=open.disabled=!!editing;
      cancel.hidden=!editing;
      save.disabled=store.disabled=!!editing || !items.length;
      undo.disabled=!!editing || !deleted.length;
      ctx.setNotice(items.filter(i=>i.done).length+' of '+items.length+' complete');
    }
    function finish(){
      input.value=draft?.name||'';
      if(qty)qty.value=draft?.qty||'';
      draft=editing=null;
      input.focus();count();
    }
    function row(item){
      const tile=element('div','','tile'),wrap=element('label','','check-row');
      const tick=element('input');tick.type='checkbox';tick.checked=item.done;
      tick.onchange=()=>{item.done=tick.checked;count();};
      wrap.append(tick,element('span',label(item)));
      const edit=button('Edit',()=>{
        draft={name:input.value,qty:qty.value};
        editing=item;input.value=item.name;
        if(qty)qty.value=item.qty;
        count();input.focus();input.select();
      });
      const remove=button('Remove',()=>{
        const index=items.indexOf(item);
        deleted.push({item,index});
        if(deleted.length>20)deleted.shift();
        items.splice(index,1);tile.remove();count();undo.focus();
      });
      for(const b of [edit,remove]) b.setAttribute('aria-label',b.textContent+' '+label(item));
      tile.append(wrap,edit,remove);
      return tile;
    }
    function tooLarge(){ctx.setNotice('Keep the list to 500 items and the project to 100,000 bytes.');}
    function submit(){
      const item={name:input.value.trim(),qty:qty?qty.value.trim():'',done:editing?.done||false};
      if(!item.name) return ctx.setNotice(shopping?'Enter an item.':'Enter a task.');
      const index=editing?items.indexOf(editing):items.length,next=items.slice();
      next[index]=item;
      if(!fits(id,next)) return tooLarge();
      items=next;
      if(editing)list.children[index].replaceWith(row(item));
      else list.append(row(item));
      finish();
    }
    fields.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Enter')submit();
      if(e.key==='Escape' && editing)finish();
    };
    actions.append(add,cancel,undo,store,open,save);
    root.append(fields,actions,file,element('p','Save a JSON project to reopen this list later. Unsaved items and undo history clear when you leave.'),list);
    count();
  });

  register('click-counter scoreboard',(root,ctx)=>{
    const game=ctx.id==='scoreboard',areas=element('div','','fields'),scores=[];
    let elapsed=0,started=0,timer;
    const display=element('div','','answer');
    const tick=()=>{display.textContent=duration(elapsed+(timer?Date.now()-started:0));};
    const pause=()=>{
      if(timer) elapsed+=Date.now()-started;
      clearInterval(timer);timer=null;toggle.textContent='Start clock';tick();
    };
    const toggle=button('Start clock',()=>{
      if(timer) return pause();
      toggle.textContent='Pause clock';started=Date.now();timer=setInterval(tick,200);
    });
    if(game) root.append(display,toggle);
    tick();
    for(const name of game?['Home','Away']:['Count']){
      const box=element('div'),out=element('output','0');
      if(game) field(box,name,{value:name,maxLength:48});
      const actions=element('div','','panel-actions');
      for(const n of [1,-1]){
        const b=button(n===1?'+1':'−1',()=>{out.value=String(Math.max(0,+out.value+n));},n===1);
        b.setAttribute('aria-label',name+(n>0?' plus one':' minus one'));
        actions.append(b);
      }
      out.className='total-score';box.append(out,actions);areas.append(box);scores.push(out);
    }
    root.append(areas,button('Reset',()=>{pause();elapsed=0;tick();scores.forEach(s=>s.value='0');}));
    return ()=>clearInterval(timer);
  });

  register('click-speed',(root,ctx)=>{
    const seconds=choice(root,'Round length (seconds)',[5,10,15,30]);
    const out=element('output','0');
    let start=0,n=0,timer;
    const tap=button('Tap to start',()=>{
      if(!n){
        start=performance.now();seconds.disabled=true;tap.textContent='Keep tapping';
        timer=setTimeout(finish,+seconds.value*1000);
      }
      if(performance.now()-start>=+seconds.value*1000) return finish();
      out.value=++n;
    },true);
    function finish(){
      clearTimeout(timer);tap.disabled=true;
      out.value=(n/+seconds.value).toFixed(2)+' clicks/s';ctx.setNotice(n+' clicks');
    }
    root.append(out,tap,button('New round',()=>{
      clearTimeout(timer);out.value=n=0;tap.disabled=seconds.disabled=false;tap.textContent='Tap to start';ctx.setNotice('');
    }));
    return ()=>clearTimeout(timer);
  });

  register('baby-names',(root,ctx)=>{
    const names=['Aarav Amir Arjun Benjamin Bodhi Caleb David Dev Elias Ethan Felix Hari Isaac Jay Kabir Leo Liam Luca Mateo Noah Omar Ravi Sam Theo Umar Vihaan Yusuf Zayn',
      'Aisha Amara Anika Bella Cara Diya Ella Fatima Grace Hana Iris Jasmine Kavya Lily Maya Mia Nora Olivia Priya Riya Sara Sophia Tara Uma Vera Willow Yara Zara'];
    const group=choice(root,'Name list',['All','Boys','Girls']);
    const prefix=field(root,'Starts with (optional)',{maxLength:12});
    const list=element('p'),out=element('output');
    function update(){
      const options=(group.selectedIndex?names[group.selectedIndex-1]:names.join(' ')).split(' ').filter(s=>s.toLowerCase().startsWith(prefix.value.trim().toLowerCase()));
      list.textContent=options.sort().join(' · ');
      out.value=options.length?options[integer(0,options.length-1)]:'No matches';
    }
    prefix.oninput=group.onchange=update;
    root.append(out,button('Choose a name',update,true),list);update();
  });
})();
