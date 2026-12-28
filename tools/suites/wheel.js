(() => {
  const {register,field,element,choice,button}=window.MMT.utilities;
  function hsv(h,s,v){
    const a=v*s;
    const chan=n=>{
      const k=(n+h/60)%6;
      return Math.round((v-a*Math.max(0,Math.min(k,4-k,1)))*255);
    };
    return [chan(5),chan(3),chan(1)];
  }
  const hex=rgb=>'#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
  register('color-wheel',(root,ctx)=>{
    const mode=choice(root,'Input',['HEX','RGB','HSV','CMYK']);
    const input=field(root,'Color values',{maxLength:70,value:'#2557DB'});
    const hint=element('p');
    const canvas=element('canvas'),out=element('pre','','answer');
    canvas.width=canvas.height=320;
    const p=canvas.getContext('2d'),frame=p.createImageData(320,320);
    function wheel(x,y){
      const r=Math.hypot(x,y);
      if(r>158)return;
      return hsv((Math.atan2(y,x)*180/Math.PI+360)%360,r/158,1);
    }
    for(let y=0;y<320;y++)for(let x=0;x<320;x++){
      const rgb=wheel(x-160,y-160);
      if(rgb)frame.data.set([...rgb,255],4*(x+y*320));
    }
    p.putImageData(frame,0,0);
    const copy=button('Copy colors',()=>ctx.copyResult(out));
    const swatch=field(root,'Selected color',{type:'color'});
    function update(){
      const raw=input.value.trim(),v=raw.split(/[,\s]+/).map(Number);
      const limits=[[],[255,255,255],[360,100,100],[100,100,100,100]][mode.selectedIndex];
      const valid=mode.selectedIndex===0?/^#?[0-9a-f]{6}$/i.test(raw):raw && v.length===limits.length && v.every((n,i)=>n>=0 && n<=limits[i]);
      out.textContent='';copy.disabled=true;swatch.parentElement.hidden=!valid;
      if(!valid)return ctx.setNotice('Check the format and ranges above.');
      let rgb;
      if(!mode.selectedIndex)rgb=raw.match(/[\da-f]{2}/ig).map(x=>parseInt(x,16));
      else if(mode.value==='RGB')rgb=v.map(Math.round);
      else if(mode.value==='HSV')rgb=hsv(v[0],v[1]/100,v[2]/100);
      else rgb=v.slice(0,3).map(n=>Math.round(255*(1-n/100)*(1-v[3]/100)));
      swatch.value=hex(rgb);
      const [r,g,b]=rgb,max=Math.max(...rgb),d=max-Math.min(...rgb);
      const hue=d?((max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4)*60+360)%360:0;
      const cmyk=[...rgb.map(n=>max?1-n/max:0),1-max/255].map(v=>Math.round(v*100)+'%');
      out.textContent=hex(rgb)+'\nRGB  '+rgb.join(', ')+'\nHSV  '+Math.round(hue)+'°, '+Math.round(max?100*d/max:0)+'%, '+Math.round(100*max/255)+'%\nCMYK  '+cmyk.join(', ')+
        '\nComplement  '+hex(hsv(hue+180,max?d/max:0,max/255))+'\nWeb safe  '+hex(rgb.map(v=>Math.round(v/51)*51));
      copy.disabled=false;ctx.setNotice('');
    }
    function change(){
      hint.textContent=['Six hex digits','Red, green, blue · 0–255','Hue (0–360), saturation and value (0–100)','Cyan, magenta, yellow, black · 0–100'][mode.selectedIndex];
      update();
    }
    function pick(v){mode.selectedIndex=0;input.value=v;change();}
    swatch.oninput=()=>pick(swatch.value);
    canvas.onclick=e=>{
      const b=canvas.getBoundingClientRect(),rgb=wheel((e.clientX-b.left)*320/b.width-160,(e.clientY-b.top)*320/b.height-160);
      if(rgb)pick(hex(rgb));
    };
    mode.onchange=()=>{input.value=['#2557DB','37,87,219','224,83,86','83,60,0,14'][mode.selectedIndex];change();};
    input.oninput=update;
    root.append(hint,canvas,out,copy);change();
  });
})();
