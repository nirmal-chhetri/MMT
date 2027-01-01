(() => {
  const {register,element,button,field,choice,download,requireValue:check}=
    typeof module==='object'?require('../utilities.js'):window.MMT.utilities;
  const encoder=new TextEncoder(),decoder=new TextDecoder();
  const table=Uint32Array.from({length:256},(_,i)=>{
    for(let k=0;k<8;k++)i=(i&1)?0xedb88320^(i>>>1):i>>>1;
    return i>>>0;
  });
  function crc(bytes){
    let sum=-1;
    for(const b of bytes)sum=table[(sum^b)&255]^(sum>>>8);
    return (sum^-1)>>>0;
  }
  async function streamBytes(blob,transform,max){
    const reader=blob.stream().pipeThrough(transform).getReader();
    const parts=[];let size=0;
    try{
      while(true){
        const {value,done}=await reader.read();if(done)break;
        size+=value.byteLength;
        check(size<=max,'Expanded file exceeds the size limit.');
        parts.push(value);
      }
    }finally{await reader.cancel();}
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  }
  function block(size){
    const bytes=new Uint8Array(size),view=new DataView(bytes.buffer);
    return {bytes,short:(k,v)=>view.setUint16(k,v,true),long:(k,v)=>view.setUint32(k,v,true)};
  }
  function safe(name){
    const plain=name.split(/[\\/]/).pop().replace(/[^\p{L}\p{M}\p{N} ._-]/gu,'_').trim();
    check(plain && !/^\.+$/.test(plain) && plain.length<=250,'Invalid filename.');
    return plain;
  }
  async function zip(files){
    const entries=[],index=[],seen=new Set();
    let offset=0,dir=0;
    for(const f of files){
      const name=safe(f.name);
      check(!seen.has(name),'Choose files with unique names.');seen.add(name);
      const path=encoder.encode(name),data=new Uint8Array(await f.arrayBuffer());
      const packed=await streamBytes(f,new CompressionStream('deflate-raw'),30*1024**2);
      const hash=crc(data);
      const local=block(30),central=block(46);
      local.long(0,0x04034b50);central.long(0,0x02014b50);central.short(4,20);
      local.short(4,20);local.short(6,2048);local.short(8,8);local.short(12,33);
      local.long(14,hash);local.long(18,packed.length);local.long(22,data.length);local.short(26,path.length);
      central.bytes.set(local.bytes.subarray(4),6);
      central.long(42,offset);
      entries.push(local.bytes,path,packed);index.push(central.bytes,path);
      offset+=30+path.length+packed.length;dir+=46+path.length;
    }
    const end=block(22);
    end.long(0,0x06054b50);end.short(8,files.length);end.short(10,files.length);end.long(12,dir);end.long(16,offset);
    return new Blob([...entries,...index,end.bytes],{type:'application/zip'});
  }
  function unzip(data){
    const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
    const short=k=>view.getUint16(k,true),long=k=>view.getUint32(k,true);
    let pos=data.length-22;
    const entries=[];
    while(pos>=0 && pos>=data.length-65557 && long(pos)!==0x06054b50)pos--;
    check(pos>=0 && long(pos)===0x06054b50 && short(pos+10)<=500,'Use a standard ZIP with up to 500 entries.');
    let p=long(pos+16);
    for(let i=0;i<short(pos+10);i++){
      check(p+46<=data.length && long(p)===0x02014b50 && !(short(p+8)&1),'Invalid or encrypted ZIP entry.');
      const method=short(p+10),hash=long(p+16),packed=long(p+20),size=long(p+24),header=long(p+42);
      const nameLen=short(p+28),extraLen=short(p+30),commentLen=short(p+32);
      check(p+46+nameLen+extraLen+commentLen<=data.length,'Truncated ZIP directory.');
      const name=decoder.decode(data.slice(p+46,p+46+nameLen));
      p+=46+nameLen+extraLen+commentLen;
      if(name.endsWith('/'))continue;
      check(header+30<=data.length && long(header)===0x04034b50 && (method===0 || method===8) && size<=50*1024**2,'Unsupported ZIP method or file above 50 MiB.');
      const start=header+30+short(header+26)+short(header+28);
      check(start<=data.length && start+packed<=data.length,'Truncated ZIP entry.');
      entries.push({name:safe(name),size,read:async()=>{
        const slice=data.subarray(start,start+packed);
        const bytes=method===0?slice:await streamBytes(new Blob([slice]),new DecompressionStream('deflate-raw'),size);
        check(size===bytes.length && crc(bytes)===hash,'ZIP integrity check failed.');
        return new Blob([bytes]);
      }});
    }
    return entries;
  }
  function tar(data){
    const entries=[];
    const string=(p,n)=>decoder.decode(data.subarray(p,p+n)).split('\0')[0];
    for(let p=0;p+512<=data.length && data[p];){
      const name=string(p,100),size=parseInt(string(p+124,12),8),type=data[p+156];
      check(size>=0 && p+512+size<=data.length && entries.length<500,'Invalid or oversized TAR.');
      const contents=data.subarray(p+512,p+512+size);
      if(type===0 || type===48)entries.push({name:safe(name),size,read:()=>new Blob([contents])});
      p+=512+512*Math.ceil(size/512);
    }
    return entries;
  }
  register('archive',(root,ctx)=>{
    const mode=choice(root,'Operation',['Create ZIP','Extract archive']);
    const files=field(root,'Files · 25 MiB total',{type:'file',multiple:true});
    const list=element('div');
    let rev=0;
    function reset(){
      rev++;list.replaceChildren();ctx.setNotice('');
    }
    mode.onchange=()=>{reset();files.value='';files.multiple=!mode.selectedIndex;};
    files.onchange=reset;
    const run=button('Process files',async()=>{
      reset();const token=rev;
      run.disabled=true;
      try{
        const input=[...files.files];
        check(input.length && input.length<=100 && input.reduce((n,f)=>n+f.size,0)<=25*1024**2,'Choose 1–100 files totaling up to 25 MiB.');
        let entries;
        if(!mode.selectedIndex){
          const blob=await zip(input);entries=[{name:'archive.zip',size:blob.size,read:()=>blob}];
        }else{
          const f=input[0],gzip=/\.(tgz|gz)$/i.test(f.name);
          const bytes=gzip?await streamBytes(f,new DecompressionStream('gzip'),50*1024**2):new Uint8Array(await f.arrayBuffer());
          if(/\.(tar|tar\.gz|tgz)$/i.test(f.name))entries=tar(bytes);
          else if(gzip)entries=[{name:safe(f.name.slice(0,-3)),size:bytes.length,read:()=>new Blob([bytes])}];
          else entries=unzip(bytes);
        }
        if(rev!==token || ctx.signal.aborted)return;
        check(entries.length,'No regular files found.');
        for(const item of entries){
          const save=button('Save '+item.name+' · '+item.size+' bytes',async()=>{
            save.disabled=true;
            try{
              const data=await item.read();
              if(rev===token && !ctx.signal.aborted)download(data,item.name);
            }catch(e){ctx.setNotice(e.message);}
            finally{save.disabled=false;}
          });
          list.append(element('div','','tile'));
          list.lastChild.append(save);
        }
      }catch(e){if(token===rev && !ctx.signal.aborted)ctx.setNotice(e.message);}
      finally{run.disabled=false;}
    },true);
    root.append(run,list,element('p','Standard unencrypted archives only. Save individual files without folder paths. Open only files you trust.'));
  });
  if(typeof module==='object')module.exports={zip,unzip,tar};
})();
