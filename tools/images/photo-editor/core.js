(() => {
  // Coordinates are whole pixels in the rotated image. Never round-trip via CSS.
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,Math.round(v)));
  const pair=ratio=>ratio.split(':').map(Number);
  function preset(s,ratio){
    if(!ratio)return {...s,ratio};
    const [a,b]=pair(ratio), k=Math.floor(Math.min(s.W/a,s.H/b));
    if(!k)return null;
    const w=a*k,h=b*k;
    return {...s,ratio,w,h,x:Math.floor((s.W-w)/2),y:Math.floor((s.H-h)/2)};
  }
  function rotate(s,dir){
    const {x,y,w,h,W,H}=s;
    return {...s,W:H,H:W,w:h,h:w,x:dir>0?H-y-h:y,y:dir>0?x:W-x-w,
      turns:(s.turns+dir+4)%4,ratio:s.ratio.split(':').reverse().join(':')};
  }
  function drag(s,edge,dx,dy){
    const {x,y,w,h,W,H}=s;
    if(!edge)return {...s,x:clamp(x+dx,0,W-w),y:clamp(y+dy,0,H-h)};
    const left=edge.includes('w'),top=edge.includes('n');
    const ax=left?-1:+edge.includes('e'),ay=top?-1:+edge.includes('s');
    const maxW=left?x+w:W-x,maxH=top?y+h:H-y;
    let width=clamp(w+ax*dx,1,maxW),height=clamp(h+ay*dy,1,maxH);
    if(s.ratio){
      const [a,b]=pair(s.ratio);
      // Project corner motion onto the aspect line. An edge drives one axis.
      const step=(a*ax*dx+b*ay*dy)/((a*ax)**2+(b*ay)**2);
      const k=clamp(w/a+step,1,Math.floor(Math.min(maxW/a,maxH/b)));
      width=k*a;height=k*b;
    }
    return {...s,x:left?x+w-width:x,y:top?y+h-height:y,w:width,h:height};
  }
  const api={preset,rotate,drag};
  if(typeof module==='object')module.exports=api;
  else ((window.MMT??={}).cores??={})['photo-editor']=api;
})();
