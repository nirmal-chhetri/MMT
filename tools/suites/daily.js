(() => {
  const {register,element,field,button,download,choice,integer,duration}=window.MMT.utilities;
  register('task-list grocery-list',(root,ctx)=>{
    const shopping=ctx.id==='grocery-list';
    const fields=element('div','','fields');
    const input=field(fields,shopping?'Item':'Task',{maxLength:240});
    const qty=shopping && field(fields,'Quantity',{maxLength:40,placeholder:'2 kg'});
    const list=element('div'),actions=element('div','','panel-actions');
    const save=button('Download .txt',()=>{
      const text=[...list.children].map(row=>(row.querySelector('input').checked?'[x] ':'[ ] ')+row.querySelector('span').textContent).join('\n');
      download(new Blob([text],{type:'text/plain'}),'list.txt');
    });
    function count(){
      const total=list.children.length;
      save.disabled=!total;
      ctx.setNotice(list.querySelectorAll(':checked').length+' of '+total+' complete');
    }
    function add(){
      if(!input.value.trim() || list.children.length>=500) return ctx.setNotice('Enter an item. The limit is 500 entries.');
      const row=element('div','','tile'),label=element('label','','check-row');
      const tick=element('input');tick.type='checkbox';tick.onchange=count;
      const text=input.value.trim()+(qty && qty.value.trim()?' · '+qty.value.trim():'');
      label.append(tick,element('span',text));
      const remove=button('Remove',()=>{row.remove();count();});
      remove.setAttribute('aria-label','Remove '+text);
      row.append(label,remove);list.append(row);
      input.value='';if(qty)qty.value='';input.focus();count();
    }
    fields.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)add();};
    actions.append(button('Add',add,true),save);
    root.append(fields,actions,list,element('p','Download the list before leaving. Items stay in memory only.'));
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
