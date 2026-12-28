(() => {
  const {register,button,field,element,choice}=window.MMT.utilities;
  register('speech-text text-speech',(root,ctx)=>{
    const text=field(root,'Text',{rows:8,maxLength:10000},'textarea');
    const actions=element('div','','panel-actions');
    const copy=button('Copy',()=>ctx.copyResult(text));
    if(ctx.id==='text-speech'){
      const synth=window.speechSynthesis;
      if(!synth) return ctx.setNotice('Speech synthesis is unavailable in this browser.');
      const select=choice(root,'Installed voice',[]);
      let voices=[];
      const speak=button('Read aloud',()=>{
        const voice=voices[select.selectedIndex];
        if(!text.value.trim() || !voice?.localService)return ctx.setNotice('Enter text and select a local voice.');
        synth.cancel();
        const line=new SpeechSynthesisUtterance(text.value);
        line.voice=voice;line.lang=voice.lang;
        synth.speak(line);
      },true);
      function populate(){
        voices=synth.getVoices().filter(v=>v.localService);
        select.replaceChildren(...voices.map(v=>new Option(v.name+' · '+v.lang)));
        speak.disabled=!voices.length;
        ctx.setNotice(voices.length?'':'No local voices available. Online voices are disabled.');
      }
      synth.addEventListener('voiceschanged',populate,{signal:ctx.signal});
      populate();
      actions.append(speak,button('Stop',()=>synth.cancel()),copy);
      root.append(actions);
      return ()=>synth.cancel();
    }
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Recognition || !('processLocally' in Recognition.prototype)){
      root.append(element('p','This browser cannot guarantee offline recognition. No audio has been requested.'));return;
    }
    const lang=choice(root,'Installed language',['en-US','en-GB','en-IN','hi-IN','ne-NP','es-ES','fr-FR','de-DE']);
    const rec=new Recognition();
    rec.processLocally=true;rec.continuous=true;
    const stop=button('Stop',()=>rec.stop());
    const start=button('Dictate',()=>{
      rec.lang=lang.value;
      try {rec.start();start.disabled=true;stop.disabled=false;ctx.setNotice('Listening on this device…');}
      catch {ctx.setNotice('Local recognition could not start.');}
    },true);
    stop.disabled=true;
    rec.onresult=e=>{
      for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal){
        text.value=(text.value+' '+e.results[i][0].transcript).trim().slice(0,10000);
        if(text.value.length>=10000)rec.stop();
      }
    };
    rec.onerror=()=>ctx.setNotice('Check microphone permission and the installed language pack.');
    rec.onend=()=>{start.disabled=false;stop.disabled=true;if(ctx.noticeEl.textContent.startsWith('Listening'))ctx.setNotice('Stopped.');};
    actions.append(start,stop,copy);root.append(actions);
    addEventListener('pagehide',()=>rec.abort(),{signal:ctx.signal});
    return ()=>{rec.onresult=rec.onerror=rec.onend=null;rec.abort();};
  });
})();
