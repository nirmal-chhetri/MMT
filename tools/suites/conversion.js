(() => {
  const { calculator, num, requireValue:check } = typeof module === 'object' ? require('../utilities.js') : window.MMT.utilities;
  const show = values => Object.entries(values).map(([k,v])=>num(v)+' '+k).join('\n');
  const positive = (...a) => check(a.every(v=>v>0),'Use values greater than zero.');
  const energy = {J:1,kJ:1000,Wh:3600,kWh:36e5,'BTU (IT)':1055.05585262,cal:4.184,kcal:4184,
    eV:1.602176634e-19,keV:1.602176634e-16,MeV:1.602176634e-13,GeV:1.602176634e-10};
  const quantities = {
    Energy:energy,
    Power:{W:1,mW:.001,kW:1000,MW:1e6,GW:1e9,'hp (mechanical)':745.69987158227,'BTU/h':1055.05585262/3600,'refrigeration tons':1055.05585262/0.3},
    Current:{A:1,mA:.001,'µA':1e-6,kA:1000},
    Voltage:{V:1,'µV':1e-6,mV:.001,kV:1000,MV:1e6,GV:1e9},
    Charge:{C:1,pC:1e-12,nC:1e-9,'µC':1e-6,mC:.001,Ah:3600,mAh:3.6,'elementary charges':1.602176634e-19},
    Frequency:{Hz:1,kHz:1000,MHz:1e6,GHz:1e9,THz:1e12,'rad/s':1/(2*Math.PI)}
  };
  const metric = Object.fromEntries(Object.entries(quantities).map(([key,units])=>[key,
    [{Value:1,From:Object.keys(units)},(v,unit)=>show(Object.fromEntries(Object.entries(units).map(([k,f])=>[k,v*units[unit]/f])))]]));
  const circuit = {Supply:['DC','Single-phase AC','Three-phase AC (line voltage)'],'Power factor for AC':1};
  function electric(v,a,supply,pf) {
    if (supply==='DC') pf=1;
    positive(v,a,pf);check(pf<=1,'Power factor must not exceed 1.');
    const va=v*a*(supply.startsWith('Three')?Math.sqrt(3):1);
    return show({V:v,A:a,VA:va,kVA:va/1000,W:va*pf,kW:va*pf/1000});
  }
  function divisor(n,u,s,p) {
    return n*(u.startsWith('k')?1000:1)/((s.startsWith('Three')?Math.sqrt(3):1)*(u.endsWith('W')&&s!=='DC'?p:1));
  }
  const power = {Power:1000,Unit:['W','kW','VA','kVA']};
  function light(value,unit,efficacy,area,angle) {
    positive(value,efficacy,area,angle);
    check(angle<=360,'Beam angle must be at most 360 degrees.');
    const solid=4*Math.PI*Math.sin(angle*Math.PI/720)**2;
    const lm=value*({lm:1,lx:area,cd:solid,mcd:solid/1000,W:efficacy,fc:area/.3048**2})[unit];
    return show({lm,lx:lm/area,fc:lm/area*.3048**2,cd:lm/solid,mcd:1000*lm/solid,W:lm/efficacy});
  }
  function roman(n) {
    let result='';
    for(const [k,r] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]){
      while(n>=k){n-=k;result+=r;}
    }
    return result;
  }
  function fraction(a,b){
    check(Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&b>0,'Use integers with a positive denominator.');
    let u=Math.abs(a),v=b;
    while(v) [u,v]=[v,u%v];
    return a/u+'/'+b/u+' = '+num(a/b)+' = '+num(100*a/b)+'%';
  }
  function mixed(n,scale,unit,part){
    check(n>=0 && n<1e12,'Choose a nonnegative measurement below one trillion.');
    const rounded=Math.round(n*1e6)/1e6;
    return Math.floor(rounded/scale)+' '+unit+' '+num(+(rounded%scale).toFixed(6))+' '+part;
  }
  const operations={
    'metric-converter':metric,
    'energy-time':{
      'Power to energy':[{'Watts':1000,Hours:1},(w,h)=>{positive(h);return show({J:w*h*3600,kJ:w*h*3.6,Wh:w*h,kWh:w*h/1000});}],
      'Energy to power':[{Energy:1,Unit:['kWh','Wh','J','kJ'],Hours:1},(v,u,h)=>{positive(h);return show({W:v*energy[u]/3600/h,kW:v*energy[u]/36e5/h});}],
      'Battery capacity':[{Value:5000,Unit:['mAh','Ah','Wh'],Volts:3.7},(v,u,volts)=>{
        positive(volts);const ah=v*(u==='mAh'?.001:u==='Wh'?1/volts:1);
        return show({Ah:ah,mAh:ah*1000,Wh:ah*volts});
      }]
    },
    'electric-potential':{
      'Energy from voltage':[{Volts:12,Charge:1,Unit:['C','elementary charges']},(v,q,u)=>{
        const j=v*q*(u==='C'?1:energy.eV);return show({J:j,eV:j/energy.eV});
      }],
      'Voltage from energy':[{Energy:1,Unit:['J','eV'],'Charge (C)':1},(n,u,q)=>show({V:n*energy[u]/q})]
    },
    'electrical-converter':{
      'Voltage and current':[{Volts:230,Amps:5,...circuit},electric],
      'Find current':[{...power,Volts:230,...circuit},(n,u,v,s,p)=>electric(v,divisor(n,u,s,p)/v,s,p)],
      'Find voltage':[{...power,Amps:5,...circuit},(n,u,a,s,p)=>electric(divisor(n,u,s,p)/a,a,s,p)],
      'Real and apparent power':[{...power,'Power factor':.9},(n,u,p)=>{
        positive(n,p);check(p<=1,'Power factor must not exceed 1.');const va=divisor(n,u,'AC',p);return show({VA:va,kVA:va/1000,W:va*p,kW:va*p/1000});
      }]
    },
    'lighting-converter':{
      'Uniform beam':[{Value:800,Unit:['lm','lx','cd','mcd','W','fc'],'Efficacy (lm/W)':100,'Illuminated area (m²)':2,'Full beam angle (degrees)':60},light],
      'Point source at normal incidence':[{Value:100,Unit:['cd','lx'],'Distance (m)':2},(v,u,d)=>{
        positive(d); const cd=v*(u==='cd'?1:d*d);return show({cd,lx:cd/d/d});
      }]
    },
    'ppm-converter':{ Concentration:[{Value:1,Unit:['ppm','ppb','ppt','%','decimal','mg/L'],'Density (kg/L)':1},(n,u,d)=>{
      positive(d);check(n>=0,'Use a nonnegative concentration.');
      const ppm=n*({ppm:1,ppb:.001,ppt:1e-6,'%':10000,decimal:1e6,'mg/L':1/d})[u];
      return show({decimal:ppm/1e6,'%':ppm/10000,ppm,ppb:ppm*1000,ppt:ppm*1e6,'mg/L':ppm*d});
    }]},
    'mixed-units':{
      'Length to feet and inches':[{Length:180,Unit:['cm','m','mm','in','ft','yd','mi']},(v,u)=>mixed(v*({cm:1/2.54,m:100/2.54,mm:1/25.4,in:1,ft:12,yd:36,mi:63360})[u],12,'ft','in')],
      'Feet and inches to length':[{Feet:5,Inches:10},(f,i)=>{const n=f*12+i;return show({mm:n*25.4,cm:n*2.54,m:n*.0254,in:n,ft:n/12,yd:n/36,mi:n/63360});}],
      'Kilograms to pounds and ounces':[{Kilograms:65},kg=>mixed(kg/.028349523125,16,'lb','oz')],
      'Pounds and ounces to kilograms':[{Pounds:100,Ounces:8},(lb,oz)=>show({kg:(lb*16+oz)*.028349523125})]
    },
    'fraction-percent':{
      'Fraction to percent':[{Numerator:3,Denominator:4},fraction],
      'Decimal or percent to fraction':[{Value:75,Unit:['%','decimal']},(v,u)=>{
        const n=v/(u==='%'?100:1), rounded=Math.round(n*1e10);
        check(Math.abs(n-rounded/1e10)<1e-12,'Use up to ten decimal places.');
        return fraction(rounded,1e10);
      }]
    },
    'roman-date':{ Date:[{Year:2026,Month:12,Day:25,Order:['Day Month Year','Month Day Year','Year Month Day']},(y,m,d,order)=>{
      const date=new Date(0);date.setUTCFullYear(y,m-1,d);
      check(y>0&&y<=3999&&date.getUTCFullYear()===y&&date.getUTCMonth()===m-1&&date.getUTCDate()===d,'Enter a valid date in years 1–3999.');
      return order.split(' ').map(k=>roman(({Day:d,Month:m,Year:y})[k])).join(' · ');
    }]}
  };
  calculator(Object.keys(operations).join(' '),operations);
  if(typeof module==='object') module.exports=operations;
})();
