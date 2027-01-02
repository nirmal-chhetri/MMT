const W=window,D=document,R=D.documentElement,$=s=>D.querySelector(s),mk=t=>D.createElement(t),on=(e,v,f)=>e?.addEventListener(v,f),pr=(e,v)=>e?.setAttribute('aria-pressed',v);
const B=R.dataset.base||'.',F=location.protocol==='file:',M=(R.dataset.mode||'spa')==='mpa'&&!F,PT=R.dataset.tool||'',PC=R.dataset.category||'';
const RC=W.MMT_CATALOG||{categories:[],icons:[],tuples:[]},CT=RC.categories||[],IC=RC.icons||[],AM=W.MMT_TOOL_ASSETS||{};
const PS=[...(RC.shards||[])],LS=new Set([0]),CAT=[],TM=new Map(),SC=new Map();
// directory:start
function addT(t,cs=CT,ic=IC){
if(!t||TM.has(t[0]))return null;
const c=cs[t[2]]||'',o={id:t[0],name:t[1],category:c,icon:ic[t[3]]||'code',description:t[4]||'',tags:t[5]||'',rank:CAT.length+1,keywords:(t[0]+' '+t[1]+' '+c+' '+(t[4]||'')+' '+(t[5]||'')).toLowerCase()};
CAT.push(o);TM.set(o.id,o);return o;
}
for(const t of(RC.tuples||[]))addT(t);
const TOT=Math.max(RC.totalTools||0,CAT.length);
// directory:end
const Q=$('#query'),FL=$('#filters'),GR=$('#groups'),DR=$('#directory'),ED=$('#editor'),PN=$('#pin'),EM=$('.empty'),RS=$('#reset'),TH=$('#theme'),EX=$('#explore'),FV=$('#favorites'),DL=$('dialog'),WS=$('#workspace'),NT=$('#notice'),MT=$('#matches'),LM=$('#load-more');
let AT=null,CL=null,DQ='',OF=false,NV=0,LC=null,SR=null,SQ=null,SB=null,CTOT=0;
const pf=k=>{try{return localStorage.getItem('mmt.'+k);}catch{return null;}};
const sp=(k,v)=>{try{localStorage.setItem('mmt.'+k,v);}catch{}};
const VID=/^[a-z0-9-]{2,48}$/,SV=new Set((pf('favorites')||'').split(',').map(s=>s.trim()).filter(i=>VID.test(i)));
const field=i=>WS?WS.querySelector('#'+i):null,fillOptions=(s,a)=>s?.replaceChildren(...a.map(v=>new Option(v,v)));
async function copyResult(e){
const v=e.value??e.textContent;
try{await navigator.clipboard.writeText(v);if(e.isConnected&&(e.value??e.textContent)===v&&NT)NT.textContent='Copied to clipboard.';}
catch{if(!e.isConnected||(e.value??e.textContent)!==v)return;if(e.select)e.select();else W.getSelection().selectAllChildren(e);if(NT)NT.textContent='Result selected. Use your device’s Copy command.';}
}
function showValues(vs,cp=false){
const r=WS?.querySelector('.readings');if(!r)return;r.replaceChildren();
for(const[k,v]of Object.entries(vs)){
const g=mk('div'),t=mk('dt'),d=mk('dd');t.textContent=k;d.textContent=v;g.append(t,d);
if(cp){const b=mk('button');b.className='link';b.textContent='Copy';b.setAttribute('aria-label','Copy '+k);b.onclick=()=>copyResult(d);t.append(b);}
r.append(g);
}
}
function addIcons(e){for(const n of e.querySelectorAll('[data-icon]'))n.replaceWith(icon(n.dataset.icon));}
const MM=W.MMT=W.MMT||{};MM.ui={fillOptions,field,copyResult,showValues,icon,addIcons};
const rel=p=>B+'/'+p.replace(/^\.\//,''),href=i=>M?B+'/tools/'+i+'/':'#/'+i,slug=n=>n.toLowerCase().split(/\W+/)[0];
function favBtn(b,t){
if(!b||!t)return;b.setAttribute('aria-label','Favorite '+t.name);pr(b,SV.has(t.id));
b.onclick=()=>{
SV.has(t.id)?SV.delete(t.id):SV.add(t.id);
sp('favorites',[...SV].join(','));const v=SV.has(t.id);pr(b,v);pr(t.row?.querySelector('.save'),v);
if(OF&&!AT){filt();(GR?.querySelector('article:not([hidden]) .save')||RS)?.focus();}
};
}
const mq=(i,ts)=>ts.every(t=>i.keywords.includes(t));
// directory:start
function saveBtn(t){
const b=mk('button');b.className='save icon-button';b.append(icon('star'));favBtn(b,t);return b;
}
function card(t){
const r=mk('article'),a=mk('a'),s=mk('span'),g=mk('strong'),d=mk('span');
a.className='open-tool';a.href=href(t.id);g.textContent=t.name;d.className='description';d.textContent=t.description;
s.append(g,d);a.append(icon(t.icon),s);
r.append(a,saveBtn(t));t.row=r;return r;
}
function addCards(list){
if(!GR||!list.length)return;
const sm=new Map([...GR.children].map(s=>[s.querySelector('h2')?.textContent.trim(),s]));
for(const t of list){
if((PC&&t.category!==PC)||t.row)continue;
let s=sm.get(t.category);
if(!s){s=mk('section');const h=mk('h2');if(M&&!PC){const a=mk('a');a.href=B+'/categories/'+slug(t.category)+'/';a.textContent=t.category;h.append(a);}else h.textContent=t.category;s.append(h);GR.append(s);sm.set(t.category,s);}
s.append(card(t));
}
}
const catN=()=>CAT.filter(t=>t.category===PC&&t.row).length;
function syncMore(){
if(!LM)return;
const got=PC?catN():CAT.length,rem=Math.max(0,(PC?CTOT:TOT)-got);
LM.hidden=!PS.length||(!!PC&&!rem);
if(!LM.hidden){LM.disabled=!!SB;LM.textContent=SB?'Loading…':(rem?'Load more tools ('+rem+' remaining)':'Load more tools');}
}
function ingest(sh){
const k=sh?.shardId??sh?.tier;if(!sh||LS.has(k))return[];
LS.add(k);if(sh.assets)Object.assign(AM,sh.assets);
const cs=sh.categories||CT,ic=sh.icons||IC,ad=[];
for(const t of(sh.tuples||[])){const o=addT(t,cs,ic);if(o)ad.push(o);}
addCards(ad);if(GR)filt();syncMore();return ad;
}
W.MMT_ON_SHARD=ingest;
function nextShard(){
if(!PS.length)return Promise.resolve();
if(SB)return SB;
const r=PS.shift();
SB=loadJs(rel(r)).then(()=>{for(const sh of Object.values(W.MMT_SHARDS||{}))ingest(sh);}).catch(e=>{PS.unshift(r);throw e;}).finally(()=>{SB=null;syncMore();});
syncMore();return SB;
}
async function pdfShards(){
for(const p of RC.pdfShards||[]){await loadJs(rel(p));const i=PS.indexOf(p);if(i>=0)PS.splice(i,1);}
syncMore();
}
async function ensure(id){if(id.startsWith('pdf-'))await pdfShards();while(!TM.has(id)&&PS.length)await nextShard();return TM.get(id)||null;}
function buildDir(){
if(!GR)return;
if(FL){fillOptions(FL,['All categories',...CT]);if(PC&&CT.includes(PC))FL.value=PC;}
const ex=[...GR.querySelectorAll('article')],te=$('.total');
CTOT=PC?Math.max(RC.categoryTotals?.[PC]||0,Number(te?.textContent)||0,ex.length,CAT.filter(t=>t.category===PC).length):TOT;
if(te)te.textContent=CTOT;
if(ex.length){
for(const a of ex){
const m=/\/tools\/([a-z0-9-]+)\/?$/.exec(a.querySelector('.open-tool')?.getAttribute('href')||'');
if(!m)continue;
let t=TM.get(m[1]);
if(!t)t=addT([m[1],a.querySelector('strong')?.textContent||m[1],0,0,a.querySelector('.description')?.textContent,RC.tags?.[m[1]]],[PC||a.closest('section')?.querySelector('h2')?.textContent.trim()],['code']);
t.row=a;const b=a.querySelector('.save');if(b)favBtn(b,t);else a.append(saveBtn(t));
}
syncMore();return;
}
for(const n of(PC?[PC]:CT))addCards(CAT.filter(t=>t.category===n));
syncMore();
}
function filt(){
if(!GR)return;const q=Q?Q.value.toLowerCase().trim():'',ts=q?q.split(/\s+/):[];let c=0;
for(const t of CAT){
if(!t.row)continue;
const ok=(!OF||SV.has(t.id))&&(!FL||!FL.selectedIndex||FL.value===t.category)&&(!ts.length||mq(t,ts));
t.row.hidden=!ok;if(ok)c++;
}
for(const s of GR.children)s.hidden=!s.querySelector('article:not([hidden])');
if($('#category-name')&&FL)$('#category-name').textContent=FL.value;
if(FL)FL.parentElement.classList.toggle('selected',FL.selectedIndex>0);
if($('#feedback'))$('#feedback').textContent=c+(c===1?' tool':' tools');
if(EM){
EM.hidden=c>0;
if(!c){const ns=OF&&!SV.size;EM.querySelector('h2').textContent=ns?'No favorites yet':'No matching tools';EM.querySelector('p').textContent=ns?'Select the star on any tool to keep it here.':'Try another name or clear the category and search.';if(RS)RS.textContent=ns?'Explore tools':'Clear filters';}
}
}
function showCol(f){OF=f;pr(EX,!f);pr(FV,f);if(FL){if(PC&&CT.includes(PC))FL.value=PC;else FL.selectedIndex=0;}if(Q)Q.value='';srch();}
function showList(v){if(!GR)return;GR.classList.toggle('list',v);pr($('#grid'),!v);pr($('#list'),v);}
// directory:end
function setDark(v){R.classList.toggle('dark',v);pr(TH,v);TH?.replaceChildren(icon(v?'sun':'moon'));}
function parseIdx(){
const x=W.MMT_SEARCH_INDEX;if(!x?.tuples?.length)return null;
const o=[],sn=new Set();
for(const p of[x,...Object.values(W.MMT_SEARCH_PARTS||{})]){
if(!p?.tuples?.length)continue;
const cs=p.categories||CT,ic=p.icons||IC;
for(const t of p.tuples){if(!t||sn.has(t[0]))continue;sn.add(t[0]);const c=cs[t[2]]||'',g=t[4]||'';o.push({id:t[0],name:t[1],category:c,icon:ic[t[3]]||'code',tags:g,rank:t[5]||1,keywords:(t[0]+' '+t[1]+' '+c+' '+g).toLowerCase()});}
}
return(SR=o);
}
function loadJs(src){
if(SC.has(src))return SC.get(src);
const p=new Promise((r,j)=>{const s=mk('script');s.src=src;s.onload=r;s.onerror=()=>{SC.delete(src);j(new Error('Could not load '+src));};D.head.append(s);});
SC.set(src,p);return p;
}
const loadIdx=()=>SR?Promise.resolve(SR):SQ||(SQ=(W.MMT_SEARCH_INDEX?Promise.resolve():loadJs(B+'/shards/search-index.js')).then(()=>{const n=W.MMT_SEARCH_INDEX?.next;return n?.length?Promise.all(n.map(p=>loadJs(rel(p)))):0;}).then(parseIdx).catch(()=>(SQ=null)));
const primeIdx=()=>loadIdx().then(idx=>{if(idx&&Q?.value.trim())srch();});
function score(e,q,ts){
const nl=e.name.toLowerCase(),cl=e.category.toLowerCase(),tl=e.tags.toLowerCase();
let s=100/Math.log2((e.rank||1)+1);
if(e.id===q||nl===q)s+=1000;else if(e.id.startsWith(q)||nl.startsWith(q))s+=400;
const w=new Set((nl+' '+tl).split(/[^a-z0-9-]+/).filter(Boolean));
// Prefer "to" over a partial match in "photos".
if(ts.length>1&&ts.every(t=>w.has(t)||cl===t))s+=120;
if(ts.some(t=>w.has(t)))s+=150;if(ts.some(t=>tl.includes(t)||cl.includes(t)))s+=40;
return s;
}
// directory:start
const dropCss=()=>{for(const e of D.querySelectorAll('link[data-mmt-tool-css]'))e.remove();};
async function loadAssets(id,sig){
const a=AM[id];if(!a)return null;
const[cd,tp,flags='',wr=null]=a,dir=B+'/tools/'+cd+'/'+id,[fl,suite]=flags.split(':');
const has=c=>fl.includes(c),pdf=cd==='pdf'&&B+'/pdf/'+(has('o')?'order':has('v')?'preview':'panel');
if(pdf||/[su]/.test(fl)){const l=mk('link');l.rel='stylesheet';l.href=(pdf||(has('u')?B+'/tools/utilities':dir+'/panel'))+'.css';l.dataset.mmtToolCss=id;D.head.append(l);}
const d=[];
if(has('u')&&!MM.utilities)d.push(loadJs(B+'/tools/utilities.js'));
if(pdf)d.push(loadJs(B+'/pdf/engine.js'),has('x')||loadJs(pdf+'.js'));
const pic=suite==='pictures'||id==='photo-editor';
if(has('i')||id==='photo-editor'){
const l=mk('link');l.rel='stylesheet';l.href=B+'/tools/images/workflow.css';l.dataset.mmtToolCss=id;D.head.append(l);
d.push(loadJs(B+'/tools/images/workflow.js'));
}
if(id==='photo-editor')d.push(loadJs(B+'/tools/images/project.js'));
if(cd==='calculators'||id==='units')d.push(loadJs(B+'/tools/suites/history.js'));
if((has('i')||pic)&&!W.parseImageDimensions)await loadJs(B+'/tools/image-size.js');
if(pic&&!MM.pictureIO)d.push(loadJs(B+'/tools/picture-io.js'));
if(has('i')&&!MM.imageLib)d.push(loadJs(B+'/images.js'));
if(id==='wifi-qr'&&!MM.cores?.['qr-code'])d.push(loadJs(B+'/tools/data/qr-code/core.js'));
if(id==='svg-to-png'&&!MM.cores?.['svg-sanitize'])d.push(loadJs(B+'/tools/images/svg-sanitize/core.js'));
if(has('c')&&!MM.cores?.[id])d.push(loadJs(dir+'/core.js'));
if(has('w')&&!MM.workspace)d.push(loadJs(B+'/workspace.js'));
await Promise.all(d);if(sig.aborted)return null;
if(suite)await loadJs(B+'/tools/suites/'+suite+'.js');
if(has('p')&&!MM.panels?.[id])await loadJs(dir+'/panel.js');
return sig.aborted?null:{template:tp,workerRel:wr};
}
// directory:end
function recents(){
try{return JSON.parse(sessionStorage.getItem('mmt.recent')||'[]').filter(r=>Array.isArray(r)&&typeof r[0]==='string'&&VID.test(r[0])&&typeof r[1]==='string').slice(0,6)}catch{return []}
}
function mount(t,tp,wr){
if(!WS)return;
const pc=new AbortController();WS.replaceChildren();
const tpl=tp&&tp!=='custom'&&$('#'+tp+'-panel');
if(tpl){WS.className=tp+'-workspace';WS.append(tpl.content.cloneNode(true));addIcons(WS);}
else WS.className='custom-workspace';
const ctx={id:t.id,core:MM.cores?.[t.id]||null,noticeEl:NT,setNotice:m=>{if(NT)NT.textContent=m||'';},signal:pc.signal,isFileMode:F,workerPath:wr?rel(wr):null,field,fillOptions,copyResult,showValues,icon,addIcons};
let fn=null;
if(MM.panels?.[t.id]?.mount)fn=MM.panels[t.id].mount(WS,ctx);
else if(tp==='image'&&typeof setupImage==='function')fn=setupImage(t.id);
else if(tp==='text'&&typeof setupText==='function')fn=setupText(t.id,t.category==='Calculators');
else if(tp==='numbers'&&typeof setupNumbers==='function')fn=setupNumbers(t.id);
else if(tp==='color'&&typeof setupColor==='function')fn=setupColor(t.id);
else if(typeof toolPanels!=='undefined'&&toolPanels[t.id])fn=toolPanels[t.id].setup(t.id);
try{sessionStorage.setItem('mmt.recent',JSON.stringify([[t.id,t.name],...recents().filter(r=>r[0]!==t.id)].slice(0,6)))}catch{}
const keypad=f=>{if(f.type==='number'&&!f.inputMode)f.inputMode=f.min!==''&&+f.min>=0&&Number.isInteger(+(f.step||1))?'numeric':'decimal'};
WS.querySelectorAll('input').forEach(keypad);
WS.addEventListener('focus',e=>keypad(e.target),{capture:true,signal:pc.signal});
CL=()=>{pc.abort();try{if(typeof fn==='function')fn();}finally{if(!M)dropCss();}};
}
function focusT(h){if(!WS)return;const f=WS.querySelector('#input, #first, #hex, input:not([type="hidden"]), textarea');(matchMedia('(pointer: fine)').matches&&f?f:h)?.focus({preventScroll:true});}
// directory:start
async function nav(){
const m=/^#\/([a-z0-9-]{2,48})$/.exec(location.hash),pv=AT;
let t=m?TM.get(m[1]):null;
if(t&&pv===t)return;
const tk=++NV;LC?.abort();LC=new AbortController();const sg=LC.signal;
CL?.();CL=null;dropCss();WS?.replaceChildren();if(NT)NT.textContent='';
if(m&&!t&&PS.length){try{t=await ensure(m[1]);}catch{t=null;}if(tk!==NV||sg.aborted)return;}
AT=t;D.body.classList.toggle('editing',Boolean(t));
if(DR)DR.hidden=Boolean(t);if(ED)ED.hidden=!t;if(Q)Q.value=t?'':DQ;srch();
if(!t){D.title=PC?PC+' Tools · MMT':'MMT · All tools';if(pv?.row)(pv.row.hidden?Q:pv.row.querySelector('a'))?.focus();return;}
D.title=t.name+' · MMT';if($('#back'))$('#back').href=M?B+'/':'#/';
const h=$('#tool-title');if(h)h.textContent=t.name;if($('#group-name'))$('#group-name').textContent=t.category;favBtn(PN,t);
try{
const ld=await loadAssets(t.id,sg);if(tk!==NV||sg.aborted){dropCss();return;}
const a=AM[t.id],tp=ld?.template||a?.[1]||(typeof toolPanels!=='undefined'&&toolPanels[t.id]?.template)||'text';
mount(t,tp,ld?.workerRel??a?.[3]??null);W.scrollTo(0,0);focusT(h);
}catch(e){if(tk===NV&&!sg.aborted&&NT)NT.textContent=e.message||'Could not open this tool.';}
}
// directory:end
function srch(){
if(!Q)return;if($('#reset-query'))$('#reset-query').hidden=!Q.value;if($('kbd'))$('kbd').hidden=Boolean(Q.value);
Q.placeholder=OF&&!AT?'Search favorites…':'Search tools…';if(MT)MT.hidden=true;
if(!AT){DQ=Q.value;filt();}
const raw=Q.value.trim();if(!MT||!raw)return;
if(!AT&&!PC&&!SR&&PS.length&&!SQ){primeIdx();return;}
const q=raw.toLowerCase(),ts=q.split(/\s+/),src=SR||CAT;
const list=src.filter(i=>mq(i,ts)&&(AT||PC||((!OF||SV.has(i.id))&&(!FL?.selectedIndex||FL.value===i.category)))).sort((a,b)=>score(b,q,ts)-score(a,q,ts)||(a.rank||1)-(b.rank||1));
if(!AT&&MM.results)return MM.results(list);
if(!AT&&!PC&&!list.length)return;
MT.replaceChildren();
for(const i of list.slice(0,20)){const a=mk('a');a.href=href(i.id);a.append(icon(i.icon),i.name);a.onclick=()=>{if(!M)clrQ();};MT.append(a);}
if(!MT.childElementCount)MT.textContent='No matching tools';MT.hidden=false;
}
function clrQ(){if(!Q)return;Q.value='';srch();Q.focus();}
addIcons(D);
on($('.skip'),'click',e=>{e.preventDefault();$('#main')?.focus();});
if(Q){Q.oninput=srch;Q.onfocus=()=>{primeIdx();srch();};on(Q.closest('.search'),'focusout',e=>{if((AT||!MM.results)&&!e.currentTarget.contains(e.relatedTarget)&&MT)MT.hidden=true;});}
if($('kbd')&&/Mac|iPad|iPhone/.test(navigator.platform))$('kbd').textContent='⌘ K';
on($('#reset-query'),'click',clrQ);
on(D,'keydown',e=>{
if(DL?.open||e.altKey||e.isComposing)return;
if(e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey)&&Q?.offsetWidth){e.preventDefault();primeIdx();Q.select();return;}
if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&Q?.offsetWidth){const g=e.target;if(!g||(!g.isContentEditable&&!/^(INPUT|TEXTAREA|SELECT)$/.test(g.tagName))){e.preventDefault();primeIdx();Q.select();return;}}
if(e.key==='Escape'&&MT&&!MT.hidden){clrQ();return;}
if(MT&&!MT.hidden&&(e.key==='ArrowDown'||e.key==='ArrowUp')){
const l=[...MT.querySelectorAll('a')];
if(l.length){
if(e.target===Q&&e.key==='ArrowDown'){e.preventDefault();l[0].focus();return;}
const i=l.indexOf(e.target);
if(i!==-1){e.preventDefault();if(e.key==='ArrowDown')l[(i+1)%l.length].focus();else if(i===0)Q?.focus();else l[i-1].focus();return;}
}
}
if(e.target!==Q||!Q?.value.trim())return;
const f=(!MT?.hidden&&MT?.querySelector('a'))||GR?.querySelector('article:not([hidden]) a');
if(e.key==='Enter')f?.click();
if(e.key==='ArrowDown'&&f){e.preventDefault();f.focus();}
});
on($('#close'),'click',()=>DL?.close());on($('#privacy'),'click',()=>DL?.showModal());
on(DL,'click',e=>{if(e.target===DL&&e.detail>0){const r=DL.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)DL.close();}});
on(TH,'click',()=>{const v=!R.classList.contains('dark');setDark(v);sp('theme',v?'dark':'light');});
setDark(pf('theme')==='dark');
// directory:start
for(const i of['grid','list'])on(D.getElementById(i),'click',()=>{showList(i==='list');sp('layout',i);});
showList(pf('layout')==='list');
on(LM,'click',async()=>{try{const b=PC?catN():0;while(PS.length){await nextShard();if(!PC||catN()>b)break;}}catch{if(NT)NT.textContent='Could not load more tools.';}});
// directory:end
if(PT){
const t=TM.get(PT)||{id:PT,name:$('#tool-title')?.textContent||PT,category:$('#group-name')?.textContent||''};
const a=AM[PT],tp=a?.[1]||R.dataset.template||(typeof toolPanels!=='undefined'&&toolPanels[PT]?.template)||'text';
AT=t;favBtn(PN,t);mount(t,tp,a?.[3]||R.dataset.worker||null);focusT($('#tool-title'));
// directory:start
}else{
buildDir();
if(FL)FL.onchange=()=>{if(M){location.href=FL.selectedIndex===0?B+'/':B+'/categories/'+slug(FL.value)+'/';return;}filt();};
on(EX,'click',()=>showCol(false));on(FV,'click',()=>showCol(true));
on(RS,'click',()=>{showCol(OF&&SV.size>0&&Boolean(Q?.value.trim()));Q?.focus();});
if(M)filt();else{on(W,'hashchange',nav);nav();}
// directory:end
}
