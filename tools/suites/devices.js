(() => {
  const {register,element,button,field,choice}=window.MMT.utilities;
  register('screen-info',(root,ctx)=>{
    const out=element('pre','','answer');
    function show(){
      out.textContent='Screen (CSS px)  '+screen.width+' × '+screen.height+'\nWindow  '+innerWidth+' × '+innerHeight+
        '\nDevice pixel ratio  '+devicePixelRatio+'\nEstimated device pixels  '+Math.round(screen.width*devicePixelRatio)+' × '+Math.round(screen.height*devicePixelRatio);
    }
    addEventListener('resize',show,{signal:ctx.signal});
    root.append(out,element('p','Browser zoom or display scaling can change these values.'));show();
  });
  register('flashlight ruler',(root,ctx)=>{
    const ruler=ctx.id==='ruler';
    const board=element('canvas','','large');
    board.setAttribute('aria-label',ruler?'Calibrated ruler':'Screen light');
    const mode=choice(root,ruler?'Unit':'Light',ruler?['cm','mm','inches','CSS pixels']:['White','Warm','Red']);
    const calibration=ruler && field(root,'Pixels per inch · calibrate with a physical ruler',{type:'number',value:96,min:20,max:600,step:'any'});
    function draw(){
      board.width=Math.max(1,Math.round(board.getBoundingClientRect().width));
      board.height=ruler?140:Math.round(innerHeight*.5);
      const c=board.getContext('2d');
      c.fillStyle=ruler?'white':['white','#ffe8bd','#ff2020'][mode.selectedIndex];
      c.fillRect(0,0,board.width,board.height);
      if(!ruler)return;
      if(!calibration.value || !calibration.validity.valid)return ctx.setNotice('Choose a calibration between 20 and 600 pixels per inch.');
      const unit=[calibration.value/2.54,calibration.value/25.4,+calibration.value,1][mode.selectedIndex];
      const step=[.1,1,.125,1][mode.selectedIndex];
      const labelEvery=Math.ceil(32/unit);
      c.fillStyle='#18284d';c.font='13px system-ui';
      for(let i=0;i*step*unit<board.width-20;i++){
        const x=10+i*step*unit;
        const major=Number.isInteger(i*step);
        c.fillRect(x,0,1,major?68:30);
        if(major && i*step%labelEvery===0)c.fillText(i*step,x-3,88);
      }
      c.fillText(mode.value,10,124);
      ctx.setNotice('Align at the zero mark. Recalibrate after zooming.');
    }
    root.append(board);
    if(!ruler){
      root.append(button('Full screen',async()=>{
        try{await board.requestFullscreen();}catch{ctx.setNotice('Full screen unavailable.');}
      },true));
    }else calibration.oninput=draw;
    mode.onchange=draw;
    addEventListener('resize',draw,{signal:ctx.signal});draw();
  });
  register('battery',(root,ctx)=>{
    const out=element('pre','','answer');
    root.append(button('Check battery',async()=>{
      try{
        const b=await navigator.getBattery();
        if(ctx.signal.aborted)return;
        function show(){
          const t=b.charging?b.chargingTime:b.dischargingTime;
          out.textContent=Math.round(100*b.level)+'% · '+(b.charging?'Charging or full':'On battery')+
            (Number.isFinite(t)&&t>0?'\nEstimated time '+Math.round(t/60)+' minutes':'');
        }
        for(const ev of ['levelchange','chargingchange','chargingtimechange','dischargingtimechange'])b.addEventListener(ev,show,{signal:ctx.signal});
        show();
      }catch{ctx.setNotice('Battery information is unavailable in this browser.');}
    },true),out);
  });

  register('compass bubble-level step-counter speedometer',(root,ctx)=>{
    const gps=ctx.id==='speedometer',steps=ctx.id==='step-counter',compass=ctx.id==='compass';
    const length=steps && field(root,'Step length (m)',{type:'number',min:.1,max:3,step:.01,value:.75});
    const kcal=steps && field(root,'Estimated kcal per step',{type:'number',min:0,max:1,step:.01,value:.04});
    const display=element('pre','','answer');
    const start=button('Start',begin,true),stop=button('Stop',end);
    let active;
    function end(){
      active?.abort();active=null;start.disabled=false;stop.disabled=true;
      display.textContent='';ctx.setNotice('');
    }
    function fail(signal,msg){
      if(signal.aborted)return;
      end();ctx.setNotice(msg);
    }
    async function begin(){
      if(steps && [length,kcal].some(i=>!i.value||!i.validity.valid))return ctx.setNotice('Check your step estimates.');
      active=new AbortController();
      const {signal}=active;
      start.disabled=true;stop.disabled=false;
      ctx.setNotice('Waiting for a sensor reading…');
      const unavailable='No compatible sensor reading. Check browser support and permissions.';
      const timer=setTimeout(()=>{if(!display.textContent)fail(signal,unavailable);},20000);
      signal.addEventListener('abort',()=>clearTimeout(timer));
      try{
        if(gps){
          let last=0,previous=0,max=0,meters=0;
          const id=navigator.geolocation.watchPosition(({coords,timestamp})=>{
            if(signal.aborted)return;
            const v=coords.speed;
            if(v===null || v<0 || !Number.isFinite(v)){last=0;ctx.setNotice('Waiting for a valid speed reading.');display.textContent='';return;}
            if(last && timestamp>last && timestamp-last<=10000)meters+=(timestamp-last)*(v+previous)/2000;
            last=timestamp;previous=v;max=Math.max(max,v);
            display.textContent=(v*3.6).toFixed(1)+' km/h · '+(v*2.23694).toFixed(1)+' mph\nMax '+(max*3.6).toFixed(1)+' km/h · '+(meters/1000).toFixed(2)+' km';
            ctx.setNotice('Location active');
          },()=>fail(signal,unavailable),{enableHighAccuracy:true,maximumAge:0,timeout:15000});
          signal.addEventListener('abort',()=>navigator.geolocation.clearWatch(id));
          return;
        }
        const api=steps?window.DeviceMotionEvent:window.DeviceOrientationEvent;
        if(!api || (api.requestPermission && await api.requestPermission()!=='granted'))return fail(signal,unavailable);
        if(signal.aborted)return;
        let count=0,last=0,armed=true;
        function read(e){
          if(steps){
            const a=e.accelerationIncludingGravity;
            if(!a || a.x==null || a.y==null || a.z==null)return;
            const force=Math.hypot(a.x,a.y,a.z);
            if(force<10.5)armed=true;
            if(armed && force>12 && e.timeStamp-last>270){count++;last=e.timeStamp;armed=false;}
            display.textContent=count+' steps · '+(count*length.value).toFixed(1)+' m · '+(count*kcal.value).toFixed(1)+' kcal';
          }else if(compass){
            const h=e.webkitCompassHeading ?? (e.absolute && e.alpha!=null?(360-e.alpha)%360:null);
            if(h===null)return;
            display.textContent=h.toFixed(1)+'° · '+['N','NE','E','SE','S','SW','W','NW'][Math.round(h/45)%8];
          }else{
            if(e.beta==null || e.gamma==null)return;
            display.textContent='Pitch  '+e.beta.toFixed(1)+'°\nRoll  '+e.gamma.toFixed(1)+'°';
          }
          ctx.setNotice('Sensor active');
        }
        addEventListener(steps?'devicemotion':'deviceorientation',read,{signal});
        if(compass)addEventListener('deviceorientationabsolute',read,{signal});
      }catch{fail(signal,unavailable);}
    }
    stop.disabled=true;
    const actions=element('div','','panel-actions');actions.append(start,stop);
    root.append(element('p',gps?'Requires location permission. MMT reads speed and time only. Your browser may use network location services. Estimates exclude gaps over 10 seconds.':
      'Approximate readings only. Keep this tab open. Device and browser support varies.'),actions,display);
    addEventListener('pagehide',end,{signal:ctx.signal});
    return end;
  });
})();
