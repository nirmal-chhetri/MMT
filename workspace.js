const richTextLimit=16000,enc=new TextEncoder();
function ui(){const m=window.MMT?.ui;return{ws:document.querySelector('#workspace'),nt:document.querySelector('#notice'),field:m.field,fillOptions:m.fillOptions,copyResult:m.copyResult,showValues:m.showValues};}
function highlightJson(area){
const m=area.previousElementSibling,t=area.value;m.replaceChildren();
m.hidden=!t||t.length>richTextLimit||t.split('\n',401).length>400;if(m.hidden)return;
const re=/"(?:[^"\\]|\\.)*"|\b(?:true|false|null)\b/g,f=document.createDocumentFragment();
for(const ln of t.split('\n')){
const r=document.createElement('span');let off=0;
for(const x of ln.matchAll(re)){const s=document.createElement('span');s.textContent=x[0];const end=x.index+x[0].length;s.className=!x[0].startsWith('"')?'literal':/^\s*:/.test(ln.slice(end))?'key':'value';r.append(ln.slice(off,x.index),s);off=end;}
r.append(ln.slice(off)||(ln?'':'\u200b'));f.append(r);
}
m.append(f);m.scrollTop=area.scrollTop;
}
function setupText(id,calculator=false){
const{ws,nt,field,fillOptions,copyResult,showValues}=ui(),cfg=window.MMT?.cores?.[id]?.panelConfig;
if(!cfg)throw new Error('Tool configuration unavailable.');
const ac=new AbortController(),on=(el,ev,fn)=>el.addEventListener(ev,fn,{signal:ac.signal}),maxB=cfg.maxInputBytes||400000;
const maxC=cfg.maxInputChars||(cfg.limitText?.includes('100,000 characters')?100000:0);
const defLim=cfg.limitText||(maxC?'Up to '+maxC.toLocaleString()+' characters':'Up to '+maxB.toLocaleString()+' bytes');
const inp=field('input'),out=field('result'),cp=field('copy'),clr=field('clear'),smp=field('sample'),md=field('mode'),st=ws.querySelector('.readings'),fmt=field('format-json'),min=field('minify-json'),lim=field('limit'),cnt=field('lines'),sz=field('size'),val=field('valid');
const isStats=!!(cfg.isStats||id==='words'),isJson=id==='json',modes=Array.isArray(cfg.modes)&&cfg.modes.length?cfg.modes:null;
st.hidden=!isStats;field('result-area').hidden=isStats;field('mode-label').hidden=!modes;
if(cfg.placeholder)inp.placeholder=cfg.placeholder;
if(modes)fillOptions(md,modes);
if(cfg.modeLabel)field('mode-label').firstElementChild.textContent=cfg.modeLabel;
if(cfg.code||isJson)ws.classList.add('code');
const history=calculator?window.MMT.history(ws):null;
const bSz=t=>enc.encode(t).length.toLocaleString()+' bytes';
if(isJson){
fmt.parentElement.hidden=false;field('mode-label').firstElementChild.textContent='Indent';fillOptions(md,['2 spaces','4 spaces']);
const tog=e=>{const c=e.currentTarget===min;min.setAttribute('aria-pressed',c);fmt.setAttribute('aria-pressed',!c);field('mode-label').hidden=c;upd();};
on(fmt,'click',tog);on(min,'click',tog);for(const a of[inp,out])on(a,'scroll',()=>{a.previousElementSibling.scrollTop=a.scrollTop;});
}else fmt.parentElement.hidden=true;
function upd(){
const t=inp.value;clr.hidden=!t;smp.hidden=!!t;nt.textContent=out.value=sz.textContent=cnt.textContent=val.textContent='';cp.disabled=true;lim.textContent=defLim;history?.update(false);
const tooC=maxC>0&&(t.length>maxC*2||(t.length>maxC&&Array.from(t).length>maxC));
inp.classList.toggle('large',t.length>richTextLimit);
if(isJson){highlightJson(inp);highlightJson(out);}
if(enc.encode(t).length>maxB){st.replaceChildren();nt.textContent='Shorten the input to '+maxB.toLocaleString()+' bytes or fewer.';return;}
if(tooC){st.replaceChildren();nt.textContent='Shorten the input to '+maxC.toLocaleString()+' characters or fewer.';return;}
if(isStats){try{showValues(cfg.run(t));}catch(e){st.replaceChildren();nt.textContent=e.message;}return;}
if(!t)return;
try{
const act=isJson?(field('mode-label').hidden?'Minify':'Indent with '+md.value):(modes?md.value:undefined);
out.value=cfg.run(t,act);out.classList.toggle('large',out.value.length>richTextLimit);
if(isJson){val.textContent='✓  Valid JSON';lim.textContent=bSz(t);highlightJson(out);}
const n=out.value.split('\n').length;cnt.textContent=n.toLocaleString()+(n===1?' line':' lines');sz.textContent=bSz(out.value);cp.disabled=!out.value;
history?.update(!cp.disabled);
}catch(e){nt.textContent=e.message;}
}
on(inp,'beforeinput',e=>{const i=e.data??e.dataTransfer?.getData('text/plain');if(i&&inp.value.length+i.length>richTextLimit)inp.classList.add('large');});
on(inp,'input',upd);on(md,'change',upd);on(clr,'click',()=>{inp.value='';history?.clear();upd();inp.focus();});
on(smp,'click',()=>{try{inp.value=modes&&md.value==='Decode'&&modes.includes('Encode')?cfg.run(cfg.sample,'Encode'):modes&&md.value==='JSON to CSV'&&modes.includes('CSV to JSON')?cfg.run(cfg.sample,'CSV to JSON'):(cfg.sample||'');}catch{inp.value=cfg.sample||'';}upd();inp.focus();});
on(cp,'click',()=>copyResult(out));upd();
return()=>{ac.abort();ws.classList.remove('code');};
}
function setupNumbers(id){
const{ws,nt,field,fillOptions,showValues}=ui(),core=window.MMT?.cores?.[id]||{},cfg=core.panelConfig||{},kind=cfg.kind||id,conv=kind==='units',disc=kind==='discount';
const uMap=cfg.units||core.units||(typeof units!=='undefined'?units:{}),runFn=cfg.run||(conv?(core.convertUnit||(typeof convertUnit=='function'?convertUnit:null)):disc?(core.calculateDiscount||(typeof calculateDiscount=='function'?calculateDiscount:null)):(core.calculatePercent||((a,b)=>a/100*b)));
const ac=new AbortController(),on=(el,ev,fn)=>el.addEventListener(ev,fn,{signal:ac.signal}),maxB=cfg.maxInputBytes||1024;
const qty=field('quantity'),from=field('from'),to=field('to'),aEl=field('first'),bEl=field('second');
const history=window.MMT.history(ws);
field('units').hidden=!conv;field('quantity-label').hidden=!conv;field('second-field').hidden=conv;
if(conv)fillOptions(qty,Object.keys(uMap));
const setU=()=>{const c=Object.keys(uMap[qty.value]||{});fillOptions(from,c);fillOptions(to,c);if(c.length>1)to.selectedIndex=1;};
if(conv){setU();aEl.value=cfg.defaultFirst??'1';field('first-label').textContent=cfg.firstLabel||'Value';}
else{field('first-label').textContent=cfg.firstLabel||(disc?'Original price':'Percentage (%)');field('second-label').textContent=cfg.secondLabel||(disc?'Discount (%)':'Of this number');aEl.value=cfg.defaultFirst??(disc?'100':'15');bEl.value=cfg.defaultSecond??(disc?'20':'200');}
function upd(){
nt.textContent='';showValues({});history.update(false);
if(enc.encode(aEl.value).length>maxB||(!conv&&enc.encode(bEl.value).length>maxB)){nt.textContent='Shorten the input to '+maxB.toLocaleString()+' bytes or fewer.';return;}
if(!aEl.value||(!conv&&!bEl.value)){nt.textContent='Enter a number in each field.';return;}
const a=aEl.valueAsNumber,b=bEl.valueAsNumber;
try{
if(disc){const p=runFn(a,b);showValues({'Final price':p['Final price'].toFixed(2),'You save':p['You save'].toFixed(2)},true);
history.update(true,'Savings = '+a+' × '+b+' ÷ 100, rounded to cents. Final price = '+a+' − '+p['You save'].toFixed(2));return;}
const r=conv?runFn(a,qty.value,from.value,to.value):runFn(a,b);if(!Number.isFinite(r))throw new Error('Try a smaller number.');
showValues({[conv?to.value:'Result']:Number(r.toPrecision(12))},true);
if(conv)history.conversion(a,uMap[qty.value],from.value,to.value);
else history.update(true,a+' × '+b+' ÷ 100');
}catch(e){nt.textContent=e.message;}
}
on(qty,'change',()=>{setU();upd();});for(const e of[from,to])on(e,'change',upd);for(const e of[aEl,bEl])on(e,'input',upd);
on(field('swap'),'click',()=>{[from.value,to.value]=[to.value,from.value];upd();});upd();return()=>ac.abort();
}
function setupColor(id='color'){
const{nt,field,showValues}=ui(),core=window.MMT?.cores?.[id]||{},cfg=core.panelConfig||{},runFn=cfg.run||core.convertColor||(typeof convertColor=='function'?convertColor:null),ac=new AbortController(),maxB=cfg.maxInputBytes||1024,pk=field('picker'),hx=field('hex');
if(cfg.sample)hx.value=pk.value=cfg.sample;if(cfg.placeholder)hx.placeholder=cfg.placeholder;
function upd(){
if(enc.encode(hx.value).length>maxB){showValues({});nt.textContent='Shorten the input to '+maxB.toLocaleString()+' bytes or fewer.';return;}
try{const v=runFn(hx.value);nt.textContent='';pk.value=v.HEX;showValues(v,true);}catch(e){showValues({});nt.textContent=e.message;}
}
hx.addEventListener('input',upd,{signal:ac.signal});pk.addEventListener('input',()=>{hx.value=pk.value;upd();},{signal:ac.signal});upd();return()=>ac.abort();
}
const toolPanels={color:{template:'color',setup:setupColor},compress:{template:'image',setup:id=>setupImage(id)},resize:{template:'image',setup:id=>setupImage(id)},units:{template:'numbers',setup:setupNumbers},discount:{template:'numbers',setup:setupNumbers},percent:{template:'numbers',setup:setupNumbers}};
for(const id of['words','json','case','lines','base64','url'])toolPanels[id]={template:'text',setup:setupText};
window.MMT=window.MMT||{};window.MMT.workspace={setupText,setupNumbers,setupColor};
