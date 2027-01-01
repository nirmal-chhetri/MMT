import dimensions from '../../tools/image-size.js';
import { check } from './common.mjs';

const maxPixels = 16777216;
async function decode(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const header=String.fromCharCode(...bytes.subarray(0,12));
  const type = header.startsWith('\xff\xd8\xff') ? 'image/jpeg' :
    header.startsWith('\x89PNG\r\n\x1a\n') ? 'image/png' :
    header.startsWith('RIFF') && header.slice(8)==='WEBP' ? 'image/webp' : null;
  const size = dimensions(type,bytes);
  check(size?.width && size.height,'Choose a JPEG, PNG or WebP photo.');
  check(size.width*size.height<=maxPixels && Math.max(size.width,size.height)<=16384,
    'Use a photo up to 16 megapixels and 16,384 pixels per side.');
  try {
    return await createImageBitmap(file.slice(0,file.size,type));
  } catch { throw Error('Unable to read the photo. Try a different JPEG, PNG or WebP.'); }
}

function canvas(w,h) {
  return new OffscreenCanvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
}

// Map the unit square back to the four source corners in clockwise order.
// Inverse sampling covers every destination pixel even on an oblique scan.
function rectify(source, points, turn, limit) {
  const sw=source.width, sh=source.height;
  check(points.length===4 && points.every(([x,y],i)=>{
    const [u,v]=points[(i+1)%4], [a,b]=points[(i+2)%4];
    return x>=0 && x<=1 && y>=0 && y<=1 && (u-x)*(b-y)-(v-y)*(a-x)>.0004;
  }),'Keep the four corners apart and in clockwise order.');
  const [a,b,c,d]=points.map((_,i)=>{
    const [x,y]=points[(i+4-turn)%4];
    return [x*sw,y*sh];
  });
  const length=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  const width=Math.max(length(a,b),length(d,c)), height=Math.max(length(a,d),length(b,c));
  const scale=Math.min(1,limit/Math.max(width,height),Math.sqrt(maxPixels/(width*height)));
  const out=canvas(width*scale,height*scale);
  const ctx=out.getContext('2d',{willReadFrequently:true});
  const input=source.getContext('2d').getImageData(0,0,sw,sh).data;
  source.width=1;
  // Reuse a strip instead of allocating a second full-size output bitmap.
  const pixels=ctx.createImageData(out.width,Math.min(128,out.height));
  const dx=b[0]-c[0], dy=b[1]-c[1], ex=d[0]-c[0], ey=d[1]-c[1];
  const rx=a[0]-b[0]+c[0]-d[0], ry=a[1]-b[1]+c[1]-d[1];
  const det=dx*ey-ex*dy;
  const g=(rx*ey-ex*ry)/det, h=(dx*ry-rx*dy)/det;
  const ax=b[0]*(1+g)-a[0], ay=b[1]*(1+g)-a[1];
  const bx=d[0]*(1+h)-a[0], by=d[1]*(1+h)-a[1];
  let pos=0;
  for (let row=0;row<out.height;row++) {
    const v=(row+.5)/out.height;
    for (let col=0;col<out.width;col++) {
      const u=(col+.5)/out.width;
      const z=1+g*u+h*v;
      const x=Math.max(0,Math.min(sw-1,(ax*u+bx*v+a[0])/z-.5));
      const y=Math.max(0,Math.min(sh-1,(ay*u+by*v+a[1])/z-.5));
      const ix=Math.floor(x), iy=Math.floor(y), fx=x-ix, fy=y-iy;
      const tl=(iy*sw+ix)*4, tr=tl+(ix<sw-1?4:0);
      const step=iy<sh-1?sw*4:0;
      for (let k=0;k<3;k++) {
        const top=input[tl+k]*(1-fx)+input[tr+k]*fx;
        const bottom=input[tl+step+k]*(1-fx)+input[tr+step+k]*fx;
        pixels.data[pos++]=top*(1-fy)+bottom*fy;
      }
      pixels.data[pos++]=255;
    }
    if (pos===pixels.data.length || row===out.height-1) {
      const rows=pos/(out.width*4);
      ctx.putImageData(pixels,0,row+1-rows,0,0,out.width,rows);
      pos=0;
    }
  }
  return out;
}

export async function scanPhoto(file,o,id) {
  const photo=await decode(file);
  const scale=id==='scan'?1:Math.min(1,1500/Math.max(photo.width,photo.height));
  const source=canvas(photo.width*scale,photo.height*scale);
  try {
    const ctx=source.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='white';
    ctx.fillRect(0,0,source.width,source.height);
    ctx.drawImage(photo,0,0,source.width,source.height);
  } finally { photo.close(); }
  const full=id==='scan-source' || (!o.turn && o.points.every(([x,y],i)=>
    x===(i===1 || i===2 ? 1:0) && y===(i>1 ? 1:0)));
  const output=full?source:rectify(source,o.points,o.turn,id==='scan'?16384:1400);
  try {
    const blob=await output.convertToBlob({type:'image/jpeg',quality:.94});
    check(blob.type==='image/jpeg','JPEG export unavailable.');
    return {blob,width:output.width,height:output.height};
  } finally { output.width=1; }
}
