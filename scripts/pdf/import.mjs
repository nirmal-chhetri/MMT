import { unzipSync, strFromU8 } from 'fflate';
import { richText, mailText } from './plain.mjs';
import { check } from './common.mjs';

function unescape(s) {
  const codes={amp:'&',quot:'"',apos:"'",gt:'>',lt:'<',nbsp:' '};
  return s.replace(/&(amp|quot|apos|gt|lt|nbsp|#\d{1,7}|#x[\da-f]{1,6});/gi,(_,key)=>{
    if(key.startsWith('#')){
      const n=key[1]==='x'?parseInt(key.slice(2),16):Number(key.slice(1));
      return n>0 && n<=0x10ffff?String.fromCodePoint(n):'';
    }
    return codes[key.toLowerCase()]||'';
  });
}

// Extract only the requested text nodes. No external relationships or active markup.
function text(s){
  return unescape(s.replace(/<(script|style|head)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'')
    .replace(/<(?:(?:w|a|text):)?(?:br|tab|line-break)\b[^>]*>/gi,'\n')
    .replace(/<\/(?:[\w-]+:)?(?:p|h[1-6]?|li|tr|table-row|div|section)>/gi,'\n')
    .replace(/<\/(?:[\w-]+:)?(?:td|table-cell)>/gi,'  ')
    .replace(/<[^>]*>/g,'').replace(/\n\s*\n/g,'\n').trim());
}

function spreadsheet(entries,keys){
  const xml=strFromU8(entries['xl/sharedStrings.xml']||new Uint8Array());
  const shared=Array.from(xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g),m=>text(m[1]));
  const rows=[];
  let size=0;
  for(const key of keys)for(const row of strFromU8(entries[key]).matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)){
    const values=[];
    for(const cell of row[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)){
      const v=cell[2].match(/<v>([^<]*)<\/v>/)?.[1];
      const value=/\bt="s"/.test(cell[1])?shared[+v]||'':v??text(cell[2]);
      size+=value.length+2;
      check(size<100000,'Use a smaller spreadsheet.');
      values.push(value);
    }
    rows.push(values.join('  '));
  }
  return rows.join('\n');
}

export async function extractSource(file,id){
  const office=id==='office';
  const bytes=new Uint8Array(await file.arrayBuffer());
  let output='';
  if(id==='from-eml' || id==='from-rtf'){
    check(bytes.length<=4000000,'Use up to 4 MB for email or rich text.');
    output=id==='from-eml'?mailText(bytes,text):richText(bytes);
  }else if(!office && !/\.epub$/i.test(file.name)){
    check(bytes.length<=500000,'Use up to 500 KB of markup.');
    const source=strFromU8(bytes);
    output=/\.md$/i.test(file.name)?source.replace(/^#{1,6}\s+/gm,'').replace(/\*\*|__/g,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1'):text(source);
  }else{
    let limit=8000000,count=0;
    const entries=unzipSync(bytes,{filter:f=>{
      check(++count<=3000,'Too many archive entries.');
      const include=office?/^(word\/document|ppt\/slides\/slide\d+|xl\/worksheets\/sheet\d+|xl\/sharedStrings|content)\.xml$/.test(f.name):/\.x?html?$/i.test(f.name);
      if(include)check((limit-=f.originalSize)>=0,'Use a smaller document.');
      return include;
    }});
    const keys=Object.keys(entries).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
    const sheets=keys.filter(k=>k.startsWith('xl/worksheets/'));
    output=sheets.length?spreadsheet(entries,sheets):keys.map(k=>text(strFromU8(entries[k]))).join('\n\n');
  }
  output=output.replace(/[\x00-\x08\x0b-\x1f]/g,' ').trim();
  check(output.length>0 && output.length<=100000,'Choose a supported file with 1–100,000 readable characters.');
  return output;
}
