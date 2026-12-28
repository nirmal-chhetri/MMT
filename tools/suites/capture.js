(() => {
  const {register,element,button,choice,field,download}=window.MMT.utilities;
  register('voice-recorder mic-test sound-amplifier camera screen-recorder',(root,ctx)=>{
    const screen=ctx.id==='screen-recorder',camera=ctx.id==='camera',video=screen||camera;
    const meter=ctx.id==='mic-test',monitor=ctx.id==='sound-amplifier';
    const record=screen||ctx.id==='voice-recorder';
    const actions=element('div','','panel-actions'), options=element('div','','fields');
    const start=button(screen?'Choose screen':camera?'Start camera':record?'Start recording':'Start microphone',begin,true);
    const stop=button('Stop',end);
    const save=button('Download recording',()=>download(recording,'recording.'+suffix));
    const snapshot=button('Save PNG',()=>{
      if(!preview.videoWidth || !stream) return;
      const c=element('canvas');
      c.width=preview.videoWidth;c.height=preview.videoHeight;
      draw(c);c.toBlob(blob=>{if(!ctx.signal.aborted)download(blob,'capture.png');});
    });
    const preview=element('video'), frame=element('canvas','','large'), readout=element('pre','','answer');
    preview.muted=preview.playsInline=true;preview.hidden=frame.hidden=true;
    frame.setAttribute('aria-label','Capture preview');
    const facing=camera && choice(options,'Camera',['Front','Rear']);
    const view=camera && choice(options,'Mode',['Standard','Mirror','Magnifier']);
    const zoom=camera && field(options,'Magnification',{type:'range',min:1,max:6,step:.25,value:2});
    const gain=monitor && field(options,'Headphone gain',{type:'range',min:0,max:2,step:.01,value:.1});
    const effect=record && !screen && choice(options,'Effect',['Natural','Robot','Telephone','Low pass']);
    let stream, audio, recorder, recording, suffix, raf, timeout, epoch=0;
    actions.append(start,stop);
    if(video) actions.append(snapshot);
    if(record) actions.append(save);
    const advice=monitor?'Use headphones to avoid feedback. Start at low volume.':
      record?'Record only with consent. Stops after 10 minutes or about 60 MB. Save before leaving this page.':
      meter?'dBFS is relative to the microphone’s digital limit. This is not a calibrated sound pressure meter.':
      'Allow access when prompted. Images remain in this tab until you download them.';
    root.append(element('p',advice),options,actions,preview,frame,readout);
    stop.disabled=snapshot.disabled=true;save.hidden=true;
    function draw(canvas) {
      const c=canvas.getContext('2d'), w=canvas.width,h=canvas.height;
      const scale=view.value==='Magnifier'?+zoom.value:1;
      c.save();
      c.translate(w/2,h/2);
      c.scale(view.value==='Mirror'?-scale:scale,scale);
      c.drawImage(preview,-w/2,-h/2,w,h);c.restore();
    }
    function end(){
      ++epoch;
      clearTimeout(timeout);cancelAnimationFrame(raf);
      if(recorder?.state==='recording')recorder.stop();
      stream?.getTracks().forEach(t=>t.stop());stream=null;
      audio?.close();audio=null;
      if(gain)gain.oninput=null;
      preview.srcObject=null;frame.hidden=true;frame.width=1;
      stop.disabled=snapshot.disabled=true;
      start.disabled=!!recorder;
      if(facing)facing.disabled=false;
      if(effect)effect.disabled=false;
      readout.textContent='';
      if(!ctx.signal.aborted)ctx.setNotice('Stopped.');
    }
    function recordStream(source){
      let chunks=[],size=0;
      const r=new MediaRecorder(source);
      r.ondataavailable=e=>{
        if(e.data.size && size+e.data.size<=64*1024*1024){
          chunks.push(e.data);size+=e.data.size;
        }
        if(size>=60*1024*1024 && r.state==='recording')end();
      };
      r.onstop=()=>{
        recorder=null;
        if(ctx.signal.aborted)return;
        if(stream)end();
        start.disabled=false;
        if(!size)return ctx.setNotice('No recording captured. Try a longer recording.');
        recording=new Blob(chunks,{type:r.mimeType});chunks=[];
        suffix=r.mimeType.includes('mp4')?'mp4':r.mimeType.includes('ogg')?'ogg':'webm';
        save.hidden=false;
        ctx.setNotice('Ready to download · '+(size/1048576).toFixed(2)+' MiB');
      };
      r.start(1000);recorder=r;
      timeout=setTimeout(end,600000);
    }
    function analyze(input){
      const analyzer=audio.createAnalyser();analyzer.fftSize=4096;input.connect(analyzer);
      const values=new Float32Array(analyzer.fftSize);
      let last=0;
      function tick(now){
        raf=requestAnimationFrame(tick);
        if(now-last<125)return;
        last=now;analyzer.getFloatTimeDomainData(values);
        const rms=Math.sqrt(values.reduce((s,v)=>s+v*v,0)/values.length);
        let pitch='—';
        if(rms>.005){
          let best=.8,period=0,fall=false;
          for(let k=Math.max(2,Math.floor(audio.sampleRate/1200));k<Math.min(2000,audio.sampleRate/55);k++){
            let sum=0,power=0;
            for(let i=0;i<2048;i+=2){
              sum+=values[i]*values[i+k];power+=values[i]**2+values[i+k]**2;
            }
            const correlation=2*sum/power;
            if(correlation<.5)fall=true;
            if(fall && correlation>best){best=correlation;period=k;}
            else if(period && correlation<best-.02)break;
          }
          if(period){
            const hz=audio.sampleRate/period,n=Math.round(69+12*Math.log2(hz/440));
            pitch=hz.toFixed(1)+' Hz · '+['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][n%12]+(Math.floor(n/12)-1);
          }
        }
        readout.textContent='Level  '+(rms?(20*Math.log10(rms)).toFixed(1):'−∞')+' dBFS\nPitch  '+pitch;
      }
      tick(0);
    }
    async function begin(){
      const job=++epoch;
      save.hidden=true;recording=null;
      start.disabled=true;stop.disabled=false;
      if(facing)facing.disabled=true;
      if(effect)effect.disabled=true;
      ctx.setNotice('Waiting for permission…');
      try{
        const devices=navigator.mediaDevices;
        if(!devices || (screen && !devices.getDisplayMedia))throw Error('unavailable');
        if(!video){audio=new AudioContext();await audio.resume();if(job!==epoch)return;}
        const incoming=await (screen?devices.getDisplayMedia({video:true,audio:false}):
          devices.getUserMedia(video?{video:{facingMode:facing.selectedIndex?'environment':'user',width:{ideal:1280}}}:{audio:true}));
        if(job!==epoch || ctx.signal.aborted){incoming.getTracks().forEach(t=>t.stop());return;}
        stream=incoming;
        for(const track of stream.getTracks())track.onended=()=>{if(job===epoch)end();};
        if(video){
          preview.srcObject=stream;await preview.play();
          if(job!==epoch)return;
          if(preview.videoWidth*preview.videoHeight>16000000)throw Error('size');
          frame.width=Math.min(960,preview.videoWidth);frame.height=Math.round(frame.width*preview.videoHeight/preview.videoWidth);
          frame.hidden=snapshot.disabled=false;
          function paint(){draw(frame);raf=requestAnimationFrame(paint);}
          paint();
          if(screen)recordStream(stream);
        }else{
          const input=audio.createMediaStreamSource(stream);
          if(meter)analyze(input);
          else if(monitor){
            const amplifier=audio.createGain(),limiter=audio.createDynamicsCompressor();
            limiter.threshold.value=-12;
            gain.oninput=()=>amplifier.gain.setTargetAtTime(+gain.value,audio.currentTime,.02);
            amplifier.gain.value=+gain.value;
            input.connect(amplifier).connect(limiter).connect(audio.destination);
          }else{
            const dest=audio.createMediaStreamDestination();
            if(effect.value==='Robot'){
              const mod=audio.createOscillator(),mult=audio.createGain();
              mult.gain.value=0;mod.frequency.value=55;mod.connect(mult.gain);mod.start();
              input.connect(mult).connect(dest);
            }else if(effect.selectedIndex){
              const filter=audio.createBiquadFilter();
              filter.type=effect.selectedIndex===2?'bandpass':'lowpass';filter.frequency.value=950;
              input.connect(filter).connect(dest);
            }else input.connect(dest);
            recordStream(dest.stream);
          }
        }
        ctx.setNotice(record?'Recording · select Stop to finish':'Active · select Stop to disconnect');
      }catch(error){
        if(job!==epoch)return;
        end();
        ctx.setNotice(error.message==='size'?'Choose a smaller source.':'Capture unavailable. Check browser support, device access and permission.');
      }
    }
    addEventListener('pagehide',end,{signal:ctx.signal});
    return ()=>{end();recording=null;};
  });
})();
