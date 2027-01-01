import { PDFDocument, degrees } from 'pdf-lib';
import { check, result, tracked } from './common.mjs';

export function paper(o, landscape = o.orientation === 'Landscape') {
  const size = { A4: [595.28, 841.89], Letter: [612, 792], Legal: [612, 1008], A5: [419.53, 595.28] }[o.paper];
  return landscape ? size.reverse() : size;
}

// Keep the source as PDF content. Rotate around the crop box's center so
// quarter turns fit the same way as pages with swapped physical dimensions.
function placement(sheet, page, cx, cy, w, h) {
  const { x, y, width, height } = page.getCropBox();
  const turn = (page.getRotation().angle%360+360)%360;
  check(turn%90===0 && width>0 && height>0, 'Check the source page size and rotation.');
  const scale = turn%180 ? Math.min(w/height,h/width) : Math.min(w/width,h/height);
  return {
    sheet, page, box:{left:x,bottom:y,right:x+width,top:y+height},
    matrix:[1,0,0,1,-x-width/2,-y-height/2],
    draw:{x:cx,y:cy,xScale:scale,yScale:scale,rotate:degrees(-turn)}
  };
}

// Preview writes just the requested side. Both paths use the same page
// sequence, margins and embedding, including intentional blank slots.
export async function sheets(file, id, o, side) {
  const doc = await PDFDocument.load(await file.arrayBuffer(), {updateMetadata:false});
  const order = doc.getPageIndices();
  check(order.length && order.length<=250, 'Use a PDF with 1–250 pages.');
  const per = id==='resize' ? 1 : id==='booklet' ? 2 : +o.layout;
  const margin = +o.margin;
  check([1,2,4,9].includes(per) && margin>=0 && margin<=36, 'Check the layout and margins.');
  const cols = Math.ceil(Math.sqrt(per)), rows = per/cols;
  const size = paper(o, per===2 || o.orientation==='Landscape');
  const w = size[0]/cols, h = size[1]/rows;
  if (id==='booklet') {
    while (order.length%4) order.push(null);
    const stack = order.splice(0);
    while (stack.length) order.push(stack.pop(), stack.shift(), stack.shift(), stack.pop());
  }
  while (order.length%per) order.push(null);
  const count = order.length/per;
  check(side===undefined || Number.isInteger(side) && side>=1 && side<=count, 'Select an output page.');
  const out = await PDFDocument.create();
  const items = [];
  let slots;
  for await (const n of tracked(side?[side]:count,'sheet')) {
    const sheet = out.addPage(size);
    slots = order.slice((n-1)*per,n*per);
    for (const [pos,i] of slots.entries()) {
      if (i===null || !doc.getPage(i).node.Contents()) continue;
      const cx = (pos%cols+.5)*w;
      const cy = (rows-Math.floor(pos/cols)-.5)*h;
      items.push(placement(sheet,doc.getPage(i),cx,cy,w-2*margin,h-2*margin));
    }
  }
  // One copy pass lets pages share fonts and images in the output.
  const embedded = await out.embedPages(items.map(i=>i.page),items.map(i=>i.box),items.map(i=>i.matrix));
  items.forEach(({sheet,draw},i)=>sheet.drawPage(embedded[i],draw));
  const pdf = result(id+'.pdf',await out.save());
  return side ? {...pdf,count,slots,cols,rows} : pdf;
}
