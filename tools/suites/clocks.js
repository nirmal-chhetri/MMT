(() => {
  const { register, field, element, button, choice } = window.MMT.utilities;
  const date = d => d.toLocaleDateString(undefined,{dateStyle:'full'});
  register('world-clock',(root,ctx) => {
    const zones = Intl.supportedValuesOf?.('timeZone') || ['Asia/Kathmandu','Asia/Kolkata','America/New_York','Europe/London','Asia/Tokyo','Australia/Sydney'];
    const zone = choice(root,'Time zone',['Local','UTC',...zones]);
    const mode = choice(root,'Display',['24 hours','12 hours','Analog']);
    const digital = element('div','','answer'), analog = element('canvas');
    digital.setAttribute('role','timer');
    analog.width=analog.height=360;
    const list = element('div','','answer');
    const other = ['UTC','Asia/Kathmandu','Asia/Kolkata','Europe/London','America/New_York','Asia/Tokyo'].map(timeZone=>
      [timeZone,new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone})]);
    function update() {
      const now = new Date(), timeZone = zone.selectedIndex ? zone.value : undefined;
      const format = new Intl.DateTimeFormat('en-GB',{timeZone,dateStyle:'full',timeStyle:'medium',hour12:mode.selectedIndex===1});
      digital.textContent = format.format(now);
      list.textContent = other.map(([tz,fmt])=>fmt.format(now)+'   '+tz.replaceAll('_',' ')).join('\n');
      analog.hidden = mode.value !== 'Analog';
      if (analog.hidden) return;
      const [h,m,s] = now.toLocaleTimeString('en-GB',{timeZone,hourCycle:'h23'}).split(':').map(Number);
      const c = analog.getContext('2d');
      c.setTransform(1,0,0,1,180,180);
      c.clearRect(-180,-180,360,360);
      c.fillStyle='#eef3ff';c.beginPath();c.arc(0,0,175,0,Math.PI*2);c.fill();
      c.fillStyle='#162344';c.font='18px system-ui';c.textAlign='center';
      for(let i=1;i<=12;i++) c.fillText(i,150*Math.sin(i*Math.PI/6),6-150*Math.cos(i*Math.PI/6));
      for(const [fraction,radius,width,color] of [[(h+m/60)/12,84,8,'#152347'],[(m+s/60)/60,125,5,'#2456da'],[s/60,135,2,'#cc2929']]){
        c.beginPath();c.moveTo(0,0);c.lineTo(radius*Math.sin(fraction*2*Math.PI),-radius*Math.cos(fraction*2*Math.PI));
        c.lineWidth=width;c.strokeStyle=color;c.stroke();
      }
    }
    zone.onchange=mode.onchange=update;
    root.append(digital,analog,list);
    update();
    const timer=setInterval(update,1000);
    return ()=>clearInterval(timer);
  });

  register('calendar',(root,ctx)=>{
    const today = new Date();
    const year=field(root,'Year',{type:'number',min:100,max:9999,value:today.getFullYear()});
    const months=Array.from({length:12},(_,i)=>new Date(2020,i,1).toLocaleString(undefined,{month:'long'}));
    const month=choice(root,'Month',[...months,'Full year']);
    month.selectedIndex=today.getMonth();
    const grid=element('div');
    const day=(Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())-Date.UTC(today.getFullYear(),0,0))/86400000;
    root.append(element('p',date(today)+' · Day '+day+' of the year'),grid);
    function update(){
      grid.replaceChildren();
      const y=year.valueAsNumber;
      if(!year.value || !year.validity.valid) return ctx.setNotice('Choose a year between 100 and 9999.');
      ctx.setNotice('');
      months.forEach((name,m)=>{
        if(month.selectedIndex!==12 && month.selectedIndex!==m) return;
        const table=element('table');
        table.append(element('caption',name+' '+y));
        const head=element('tr');
        for(const s of ['Mo','Tu','We','Th','Fr','Sa','Su']) head.append(element('th',s));
        table.append(head);
        const first=(new Date(y,m,1).getDay()+6)%7, last=new Date(y,m+1,0).getDate();
        for(let d=1-first;d<=last;d+=7){
          const tr=element('tr');
          for(let n=d;n<d+7;n++) {
            const active=y===today.getFullYear() && m===today.getMonth() && n===today.getDate();
            const cell=element('td',n<1 || n>last?'':n,active?'today':'');
            if(active) cell.setAttribute('aria-current','date');
            tr.append(cell);
          }
          table.append(tr);
        }
        grid.append(table);
      });
    }
    year.oninput=month.onchange=update;update();
  });

  register('alarm-clock',(root,ctx)=>{
    const input=field(root,'Local time',{type:'time',required:true});
    let timer, audio;
    const actions=element('div','','panel-actions');
    function stop(){
      clearInterval(timer);
      timer=null;
      audio?.close();audio=null;
      input.disabled=start.disabled=false;
      stopBtn.disabled=true;
      ctx.setNotice('');
    }
    function ping(){
      if(!audio) return;
      const tone=audio.createOscillator(),gain=audio.createGain();
      gain.gain.value=.1;tone.frequency.value=880;
      tone.connect(gain).connect(audio.destination);
      tone.start();tone.stop(audio.currentTime+.45);
    }
    const start=button('Set alarm',()=>{
      if(!input.validity.valid) return ctx.setNotice('Choose an alarm time.');
      const [h,m]=input.value.split(':').map(Number);
      const target=new Date();
      target.setHours(h,m,0,0);
      if(target<=Date.now())target.setDate(target.getDate()+1);
      try { audio=new AudioContext(); audio.resume().catch(()=>{}); } catch {}
      start.disabled=input.disabled=true;stopBtn.disabled=false;
      ctx.setNotice('Alarm set for '+target.toLocaleString());
      timer=setInterval(()=>{
        if(Date.now()<target) return;
        clearInterval(timer);ping();
        let remaining=9;
        timer=setInterval(()=>{if(!remaining--) clearInterval(timer); else ping();},1000);
        ctx.setNotice('Alarm · '+input.value+' · Select Stop to dismiss.');
      },500);
    },true);
    const stopBtn=button('Stop',stop);
    stopBtn.disabled=true;
    actions.append(start,stopBtn);
    root.append(actions,element('p','Keep this tab awake and your audio enabled. Background tabs or sleep can delay the alarm.'));
    return stop;
  });
})();
