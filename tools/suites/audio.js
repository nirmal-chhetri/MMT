(() => {
  const { register, button, choice, field, element } = window.MMT.utilities;
  register('virtual-piano virtual-guitar tone-generator noise-generator',(root,ctx)=>{
    let audio,output;
    const gain=field(root,'Volume (%)',{type:'range',min:0,max:30,value:5});
    const actions=element('div','','panel-actions');
    const stop=()=>{audio?.close();audio=output=null;};
    function init(){
      if(!audio){
        audio=new AudioContext();
        output=audio.createGain();
        output.gain.value=gain.value/100;
        output.connect(audio.destination);
      }
      audio.resume().catch(()=>ctx.setNotice('Allow audio playback in your browser.'));
    }
    gain.oninput=()=>output?.gain.setTargetAtTime(gain.value/100,audio.currentTime,.03);
    function note(n,delay=0){
      init();
      const osc=audio.createOscillator(),volume=audio.createGain(),t=audio.currentTime+delay;
      osc.frequency.value=440*2**((n-69)/12);osc.type='triangle';
      volume.gain.setValueAtTime(0,t);volume.gain.linearRampToValueAtTime(.6,t+.01);
      volume.gain.exponentialRampToValueAtTime(.0001,t+1.7);
      osc.connect(volume).connect(output);osc.start(t);osc.stop(t+1.8);
    }
    if(ctx.id==='virtual-guitar'){
      const chords={Open:[40,45,50,55,59,64],C:[48,52,55,60,64],G:[43,47,50,55,59,67],D:[50,57,62,66],Em:[40,47,52,55,59,64],Am:[45,52,57,60,64]};
      const chord=choice(root,'Chord',Object.keys(chords));
      actions.append(button('Strum',()=>chords[chord.value].forEach((n,i)=>note(n,i*.06)),true));
      [40,45,50,55,59,64].forEach((n,i)=>actions.append(button(['E2','A2','D3','G3','B3','E4'][i],()=>note(n))));
    }else if(ctx.id==='virtual-piano'){
      for(let i=0;i<24;i++){
        const name=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][i%12]+(4+Math.floor(i/12));
        actions.append(button(name,()=>note(60+i),name.includes('♯')));
      }
    }else {
      const tone=ctx.id==='tone-generator';
      const mode=choice(root,tone?'Waveform':'Noise',tone?['sine','square','triangle','sawtooth']:['White','Pink','Brown']);
      const freq=tone && field(root,'Frequency (Hz)',{type:'number',min:20,max:16000,value:440,step:'any'});
      function play(){
        stop();
        if(tone && (!freq.value || !freq.validity.valid))return ctx.setNotice('Choose 20–16,000 Hz.');
        init();ctx.setNotice('');
        if(tone){
          const osc=audio.createOscillator();
          osc.type=mode.value;osc.frequency.value=+freq.value;
          osc.connect(output);osc.start();
        }else{
          const buffer=audio.createBuffer(1,Math.round(audio.sampleRate*6),audio.sampleRate);
          const data=buffer.getChannelData(0);
          let brown=0,a=0,b=0,c=0;
          for(let i=0;i<data.length;i++){
            const n=Math.random()*2-1;
            brown=.993*brown+.06*n;
            a=.99765*a+n*.099046;b=.963*b+n*.2965164;c=.57*c+n*1.0526913;
            data[i]=mode.selectedIndex===0?n:mode.selectedIndex===1?(a+b+c+n*.1848)*.14:brown;
          }
          const source=audio.createBufferSource();
          source.buffer=buffer;source.loop=true;source.connect(output);source.start();
        }
      }
      mode.onchange=()=>{if(audio)play();};
      if(tone)freq.oninput=()=>{if(audio)play();};
      actions.append(button('Play',play,true));
    }
    actions.append(button('Stop',stop));
    root.append(actions,element('p','Start quietly. Stop playback before raising your device volume.'));
    return stop;
  });
})();
