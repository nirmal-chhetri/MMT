(() => {
  const {register,element,choice,field,button,download,requireValue:check}=window.MMT.utilities;
  register('chart-maker',(root,ctx)=>{
    const type=choice(root,'Chart type',['Bar','Line','Pie','XY scatter','Table']);
    const title=field(root,'Title',{maxLength:80,value:'Monthly totals'});
    const input=field(root,'Label or x, value or y · one pair per line',{rows:5,maxLength:8000,value:'Jan, 45\nFeb, 64\nMar, 27\nApr, 76'},'textarea');
    const canvas=element('canvas','','large');
    const save=button('Download PNG',()=>canvas.toBlob(blob=>download(blob,'chart.png')),true);
    canvas.setAttribute('role','img');
    function draw(){
      save.disabled=canvas.hidden=true;
      const kind=type.value, xy=kind==='XY scatter';
      try{
        const data=input.value.trim().split(/\r?\n/).map((s,i)=>{
          const [x,y,...extra]=s.split(/[,\t]/).map(v=>v.trim());
          check(!extra.length && x && y && Number.isFinite(+y) && (!xy || Number.isFinite(+x)), 'Check row '+(i+1)+(xy?'. Scatter plots require numeric x and y values.':'. Use a label, comma and value.'));
          return {x,y:+y};
        });
        check(data.length<= (kind==='Pie'?12:50),'Use up to 12 slices or 50 rows.');
        const total=data.reduce((n,p)=>n+p.y,0);
        check(Number.isFinite(total) && data.every(p=>Math.abs(p.y)<1e100 && (!xy || Math.abs(+p.x)<1e100)),'Use smaller numbers.');
        canvas.width=1200;canvas.height=kind==='Table'?140+data.length*54:760;
        canvas.setAttribute('aria-label',kind+' chart. '+title.value);
        const c=canvas.getContext('2d');
        c.fillStyle='white';c.fillRect(0,0,1200,canvas.height);
        function text(v,x,y,max=1000,size=24){
          c.fillStyle='#182645';c.font='500 '+size+'px system-ui';c.fillText(String(v),x,y,max);
        }
        text(title.value,55,65,1090,38);
        if(kind==='Table'){
          data.forEach(({x,y},i)=>{
            c.fillStyle=i%2?'#fff':'#f0f4ff';c.fillRect(50,100+54*i,1100,54);
            text(x,70,135+54*i,700);text(y,820,135+54*i,300);
          });
        } else if(kind==='Pie'){
          check(total>0 && data.every(p=>p.y>=0),'Pie charts need nonnegative values with a positive total.');
          let start=-Math.PI/2;
          data.forEach(({x,y},i)=>{
            const end=start+2*Math.PI*y/total;
            c.beginPath();c.moveTo(370,410);c.arc(370,410,290,start,end);c.closePath();
            c.fillStyle='hsl('+(220+137*i)+' 66% 49%)';c.fill();c.fillRect(730,110+i*49,24,24);
            text(x+' · '+(100*y/total).toFixed(1)+'%',770,132+i*49,395);
            start=end;
          });
        } else {
          const n=data.length, low=Math.min(0,...data.map(p=>p.y)), high=Math.max(0,...data.map(p=>p.y));
          const range=high-low||1, y=v=>655-520*(v-low)/range;
          const lo=xy?Math.min(...data.map(p=>+p.x)):0,hi=xy?Math.max(...data.map(p=>+p.x)):0;
          const x=(p,i)=>xy?165+940*(hi===lo?.5:(p.x-lo)/(hi-lo)):140+(i+.5)*990/n;
          for(let j=0;j<=5;j++){
            const v=low+range*j/5;
            c.fillStyle='#dae0ea';c.fillRect(135,y(v),1000,2);text(+v.toPrecision(5),16,y(v)+9,110);
          }
          c.fillStyle='#7b8ba6';c.fillRect(135,y(0),1000,2);
          if(kind==='Line'){
            c.beginPath();data.forEach((p,i)=>c.lineTo(x(p,i),y(p.y)));
            c.lineWidth=5;c.strokeStyle='#2557db';c.stroke();
          }
          data.forEach((p,i)=>{
            c.fillStyle='#2557db';
            if(kind==='Bar')c.fillRect(x(p,i)-310/n,y(0),620/n,y(p.y)-y(0));
            else {c.beginPath();c.arc(x(p,i),y(p.y),8,0,Math.PI*2);c.fill();}
            if(!xy && i%Math.ceil(n/10)===0){c.textAlign='center';text(p.x,x(p,i),698,Math.min(210,960*Math.ceil(n/10)/n));c.textAlign='start';}
          });
          if(xy) {text(lo,143,698,350);text(hi,1010,698,150);}
        }
        save.disabled=canvas.hidden=false;ctx.setNotice('');
      }catch(error){ctx.setNotice(error.message);}
    }
    for(const el of [title,input,type])el.oninput=draw;
    root.append(canvas,save);draw();
  });
})();
