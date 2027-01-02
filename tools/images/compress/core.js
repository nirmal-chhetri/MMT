(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else ((root.MMT = root.MMT || {}).cores = root.MMT.cores || {}).compress = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes=12000000,maxPixels=16000000,maxSide=16384;
  const allowedTypes=['image/jpeg','image/webp','image/png'];

  function validDimensions(w,h){
    return Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=maxSide&&h<=maxSide&&w*h<=maxPixels;
  }

  function fileSize(b){
    if(!Number.isFinite(b)||b<0)throw new Error('File size must be a non-negative number.');
    return b<1000?b+' B':b<1000000?(b/1000).toFixed(1)+' KB':(b/1000000).toFixed(2)+' MB';
  }

  function detectImageType(h){
    if(!(h instanceof Uint8Array)||h.length<12)return null;
    const s=String.fromCharCode(...h.subarray(0,12));
    if(s.startsWith('\x89PNG\r\n\x1a\n'))return 'image/png';
    if(h[0]===255&&h[1]===216&&h[2]===255)return 'image/jpeg';
    return s.startsWith('RIFF')&&s.endsWith('WEBP')?'image/webp':null;
  }

  function validateImageBounds(n,h){
    if(!Number.isFinite(n)||n<=0)throw new Error('Choose a non-empty JPEG, PNG, or WebP image.');
    if(n>maxInputBytes)throw new Error('Choose an image up to 12 MB.');
    const t=detectImageType(h);
    if(!t)throw new Error('Choose a JPEG, PNG, or WebP image.');
    return t;
  }

  async function fitTargetBytes(encode,w,h,target){
    if(!(target>=1000))throw new Error('Target size must be at least 1 KB.');
    if(!validDimensions(w,h))throw new Error('Use whole pixels within image limits.');
    const pack=(blob,quality)=>({blob,width:w,height:h,quality,met:blob.size<=target});
    let best;
    for(let s=0;s<7;s++){
      let lo=.1,hi=.95,b=await encode(w,h,hi);
      if(b.size<=target)return pack(b,hi);
      b=await encode(w,h,lo);best=pack(b,lo);
      if(best.met){
        for(let i=0;i<6;i++){const m=(lo+hi)/2,r=await encode(w,h,m);if(r.size<=target){best=pack(r,m);lo=m}else hi=m}
        return best;
      }
      const nw=Math.max(32,Math.round(w*.82)),nh=Math.max(32,Math.round(h*.82));
      if(nw===w&&nh===h)break;w=nw;h=nh;
    }
    return best;
  }

  const panelConfig={mode:'compress',maxInputBytes,maxPixels,maxSide};
  return {maxInputBytes,maxPixels,maxSide,allowedTypes,validDimensions,fileSize,detectImageType,validateImageBounds,fitTargetBytes,panelConfig};
}));
