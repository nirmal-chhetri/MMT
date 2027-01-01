import { OPS } from 'pdfjs-dist/build/pdf.mjs';
import { archive, check, tracked } from './common.mjs';

export async function embedded(doc,indices){
  const zip=archive();
  let count=0;
  for await(const n of tracked(indices)){
    const page=await doc.getPage(n+1);
    const {fnArray,argsArray}=await page.getOperatorList();
    for(let i=0;i<fnArray.length;i++){
      const op=fnArray[i];
      if(op!==OPS.paintImageXObject && op!==OPS.paintInlineImageXObject)continue;
      const ref=argsArray[i][0];
      const img=typeof ref==='string'?await new Promise(resolve=>
        (ref.startsWith('g_')?page.commonObjs:page.objs).get(ref,resolve)):ref;
      if(!img)continue;
      const {width:w,height:h,bitmap,data}=img;
      check(w*h<=12000000 && Math.max(w,h)<=8192 && count<250,'Use fewer or smaller images.');
      const canvas=new OffscreenCanvas(w,h),c=canvas.getContext('2d',{willReadFrequently:true});
      if(bitmap)c.drawImage(bitmap,0,0);
      else if(data && (data.length===3*w*h || data.length===4*w*h)){
        const pixels=c.createImageData(w,h);
        if(data.length===4*w*h)pixels.data.set(data);
        else for(let k=0,j=0;k<data.length;k+=3,j+=4){
          pixels.data[j]=data[k];pixels.data[j+1]=data[k+1];pixels.data[j+2]=data[k+2];pixels.data[j+3]=255;
        }
        c.putImageData(pixels,0,0);
      }else continue;
      zip.add('page-'+(n+1)+'-image-'+(++count)+'.png',new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer()));
      canvas.width=1;
    }
    page.cleanup();
  }
  check(count,'No supported embedded RGB images were found.');
  return zip.finish('embedded-images');
}

export async function exportBitmap(canvas,format){
  const w=canvas.width,h=canvas.height;
  if(format==='SVG'){
    const bytes=new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer());
    check(bytes.length<16000000,'Lower the resolution.');
    let s='';
    for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><image width="100%" height="100%" href="data:image/png;base64,'+btoa(s)+'"/></svg>'],{type:'image/svg+xml'});
  }
  // Baseline little-endian TIFF with one uncompressed RGB strip.
  const offset=140,bytes=new Uint8Array(offset+w*h*3),view=new DataView(bytes.buffer);
  bytes.set([73,73,42,0,8,0,0,0,10,0]);
  const tags=[[256,4,w],[257,4,h],[258,3,134,3],[259,3,1],[262,3,2],[273,4,offset],[277,3,3],[278,4,h],[279,4,w*h*3],[284,3,1]];
  tags.forEach(([id,type,value,count=1],i)=>{
    const pos=10+12*i;
    view.setUint16(pos,id,true);view.setUint16(pos+2,type,true);
    view.setUint32(pos+4,count,true);view.setUint32(pos+8,value,true);
  });
  bytes.set([8,0,8,0,8,0],134);
  const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
  for(let i=0,j=offset;i<pixels.length;i+=4){
    bytes[j++]=pixels[i];bytes[j++]=pixels[i+1];bytes[j++]=pixels[i+2];
  }
  return new Blob([bytes],{type:'image/tiff'});
}
