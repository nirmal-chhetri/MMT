(() => {
  const accept='.png,.jpeg,.jpg,.webp,.bmp,.gif,.heic,.heif';
  const limit=12*1024**2;
  async function dimensions(file) {
    const b=new Uint8Array(await file.slice(0,262144).arrayBuffer());
    const v=new DataView(b.buffer),sig=(offset,n=4)=>String.fromCharCode(...b.subarray(offset,offset+n));
    if(b.length<26)return null;
    if(sig(0)==='GIF8')return {width:v.getUint16(6,true),height:v.getUint16(8,true)};
    if(sig(0,2)==='BM' && v.getUint32(14,true)>=40)return {width:v.getInt32(18,true),height:Math.abs(v.getInt32(22,true))};
    if(sig(4)==='ftyp' && /^(heic|heix|mif1|hevc|msf1)$/.test(sig(8))){
      let size;
      for(let i=8;i+16<=b.length;i++){
        if(b[i]!==105 || sig(i)!=='ispe' || v.getUint32(i-4)!==20)continue;
        const width=v.getUint32(i+8),height=v.getUint32(i+12);
        if(!size || width*height>size.width*size.height)size={width,height};
      }
      return size;
    }
    const type=v.getUint16(0)===0xffd8?'jpeg':v.getUint32(0)===0x89504e47?'png':
      sig(0)==='RIFF' && sig(8)==='WEBP'?'webp':'';
    return parseImageDimensions('image/'+type,b);
  }
  // Bound each RGBA readback to 8 MiB, even for a full 16 MP export.
  function readStrips(g,visit){
    const {width,height}=g.canvas;
    const rows=Math.max(1,Math.floor(2097152/width));
    for(let y=0;y<height;y+=rows){
      visit(g.getImageData(0,y,width,Math.min(rows,height-y)),y);
    }
  }
  function bmp(canvas){
    const w=canvas.width,h=canvas.height,row=(w*3+3)&~3;
    const data=new Uint8Array(54+row*h),header=new DataView(data.buffer);
    data.set([66,77]);
    for(const [k,v] of [[2,data.length],[10,54],[14,40],[18,w],[22,h],[34,row*h]])header.setUint32(k,v,true);
    header.setUint16(26,1,true);header.setUint16(28,24,true);
    readStrips(canvas.getContext('2d'),({data:pixels,height},start)=>{
      for(let y=0;y<height;y++)for(let x=0;x<w;x++){
        const pos=54+(h-start-y-1)*row+x*3,i=(y*w+x)*4;
        data[pos]=pixels[i+2];data[pos+1]=pixels[i+1];data[pos+2]=pixels[i];
      }
    });
    return new Blob([data],{type:'image/bmp'});
  }
  (window.MMT ??= {}).pictureIO={accept,limit,dimensions,readStrips,bmp};
})();
