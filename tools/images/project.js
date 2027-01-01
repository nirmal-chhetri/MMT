// A bounded JSON header followed by the original bytes, without base64 expansion.
window.MMT.photoProject=({root,side,ctx,load,read})=>{
  function action(parent,text,run){
    const b=document.createElement('button');
    b.className='link';
    b.textContent=text;
    b.onclick=run;
    parent.append(b);
  }
  const input=document.createElement('input');
  input.type='file';
  input.accept='.mmtphoto';
  action(root,'Open photo project',()=>input.click());
  action(side,'Save photo project',()=>{
    const {state,format,file,valid}=read();
    if(!valid)return ctx.setNotice('Wait for a valid preview before saving your project.');
    const header=JSON.stringify({version:1,state,format,type:file.type})+'\n';
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([header,file]));
    a.download='photo.mmtphoto';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
  const note=document.createElement('small');
  note.textContent='Projects include the original photo, its metadata and your edits.';
  side.append(note);
  input.onchange=async()=>{
    const file=input.files[0],before=read()?.revision;
    input.value='';
    if(!file)return;
    try{
      const bytes=new Uint8Array(await file.slice(0,1024).arrayBuffer());
      const end=bytes.indexOf(10);
      if(end<1||file.size<=end+1||file.size-end-1>MMT.pictureIO.limit)throw Error();
      const p=JSON.parse(new TextDecoder().decode(bytes.subarray(0,end)));
      const {W,H,x,y,w,h,turns,light,contrast,effect,ratio}=p.state;
      if(p.version!==1||typeof p.type!=='string'||!['PNG','JPEG','WebP','BMP'].includes(p.format)||
        ![W,H,x,y,w,h,turns,light,contrast,effect].every(Number.isInteger)||
        Math.min(x,y,turns,light,contrast,effect)<0||turns>3||effect>4||
        Math.max(light,contrast)>200||w<1||h<1||x+w>W||y+h>H||
        !['','1:1','4:3','3:4','16:9','9:16'].includes(ratio))throw Error();
      if(ratio){
        const [a,b]=ratio.split(':');
        if(w*b!==h*a)throw Error();
      }
      if(!ctx.signal.aborted&&before===read()?.revision)
        await load(file.slice(end+1,file.size,p.type),p);
    }catch{if(!ctx.signal.aborted)ctx.setNotice('Choose a valid .mmtphoto project.')}
  };
};
