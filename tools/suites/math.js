(() => {
  const { calculator, num, requireValue:check } = typeof module === 'object' ? require('../utilities.js') : window.MMT.utilities;
  function sequence(s) {
    const list = s.trim().split(/[\s,;]+/).map(Number);
    check(list.length <= 512 && list.every(Number.isFinite), 'Use up to 512 numbers separated by spaces or commas.');
    return list;
  }
  const pct = (...args) => check(args.every(x => x>=0 && x<=100),'Percentages must be between 0 and 100.');
  const grades = {'A':4,'A-':3.7,'B+':3.3,'B':3,'B-':2.7,'C+':2.3,'C':2,'C-':1.7,'D+':1.3,'D':1,'D-':.7,'F':0};
  function matrix(s) {
    const rows = s.split('\n').map(sequence);
    check(rows.length<=20 && rows[0].length<=20 && rows.every(r=>r.length===rows[0].length),'Use rectangular matrices up to 20 × 20.');
    return rows;
  }
  const ops = {
    'final-grade':{ Score:[{'Current grade (%)':85,'Target (%)':90,'Final weight (%)':40}, (a,b,w)=>{
      pct(a,b,w);check(w>0,'Enter a positive weight.');
      const target = (b*100-a*(100-w))/w;
      return target<=0?'Already secured at 0% on the final':num(target)+'%'+(target>100?' · exceeds 100%':'');
    }]},
    'test-score':{ Score:[{Total:40,Count:35,Input:['Correct','Incorrect']},(total,c,mode)=>{
      check(total>0 && c>=0 && c<=total,'Use a positive total and a count within the total.');
      const v=100*(mode==='Correct'?c:total-c)/total;
      return num(v)+'% · '+(v>=90?'A':v>=80?'B':v>=70?'C':v>=60?'D':'F')+' (90/80/70/60 scale)';
    }]},
    'letter-gpa':{
      'Letter to GPA':[{Grade:Object.keys(grades)},s=>num(grades[s])+' / 4'],
      'GPA to nearest letter':[{GPA:3.3},v=>{
        check(v>=0 && v<=4,'Enter a GPA from 0 to 4.');
        return Object.keys(grades).sort((a,b)=>Math.abs(grades[a]-v)-Math.abs(grades[b]-v))[0];
      }],
      'Weighted GPA':[{'Letter and credits, one per line':'A 3\nB+ 4'},s=>{
        let sum=0,total=0;
        for (const row of s.toUpperCase().split('\n')) {
          const [g,c,...extra]=row.trim().split(/\s+/);
          check(Object.hasOwn(grades,g) && +c>0 && !extra.length,'Use a grade and credits on each line, such as B+ 3.');
          sum+=grades[g]*c;total+=+c;
        }
        return num(sum/total)+' / 4';
      }]
    },
    'percent-error':{ Error:[{Measured:98,Accepted:100},(a,b)=>{
      check(b!==0,'The accepted value must be nonzero.');
      return num(100*Math.abs((a-b)/b))+'% error\nAbsolute error  '+num(Math.abs(a-b));
    }]},
    'linear-equation':{ Solve:[{a:3,b:1,c:1,d:9},(a,b,c,d)=>a===c?(b===d?'All real numbers':'No solution'):'x = '+num((d-b)/(a-c))]},
    'growth-decay':{ Amount:[{Initial:100,'Rate per period (%)':-5,Periods:10},(a,b,n)=>{
      check(b>=-100 && n>=0,'Use a rate of at least −100% and nonnegative time.');
      return num(a*(1+b/100)**n);
    }]},
    convolution:{ Signal:[{'Input signal':'1, 2, 3','Kernel':'1, 1'},(s,t)=>{
      const a=sequence(s),b=sequence(t),out=Array(a.length+b.length-1).fill(0);
      a.forEach((x,i)=>b.forEach((y,j)=>{out[i+j]+=x*y;}));
      return out.map(num).join(', ');
    }]},
    'fourier-transform':{ Spectrum:[{Direction:['Forward','Inverse'],'Real samples':'1 0 -1 0','Imaginary samples (or 0)':'0'},(direction,r,s)=>{
      const a=sequence(r),b=s==='0'?a.map(()=>0):sequence(s),n=a.length;
      check(n===b.length,'Use equal sample counts.');
      const inverse=direction==='Inverse', scale=inverse?1/n:1;
      const fmt=x=>num(+x.toFixed(10));
      return 'Bin, real, imaginary, magnitude\n'+a.map((_,k)=>{
        let re=0,im=0;
        for(let j=0;j<n;j++){
          const theta=(inverse?2:-2)*Math.PI*k*j/n,c=Math.cos(theta),d=Math.sin(theta);
          re+=a[j]*c-b[j]*d;im+=a[j]*d+b[j]*c;
        }
        return [k,fmt(re*scale),fmt(im*scale),fmt(Math.hypot(re,im)*scale)].join(', ');
      }).join('\n');
    }]},
    'matrix-math':{ Arithmetic:[{Operation:['Multiply','Add','Subtract','Transpose A'],A:'1 2\n3 4',B:'1 0\n0 1'},(op,s,t)=>{
      const a=matrix(s),b=matrix(t);
      let out;
      if(op==='Transpose A') out=a[0].map((_,j)=>a.map(row=>row[j]));
      else if(op==='Multiply'){
        check(a[0].length===b.length,'Columns of A must equal rows of B.');
        out=a.map(row=>b[0].map((_,k)=>row.reduce((sum,v,j)=>sum+v*b[j][k],0)));
      } else {
        check(a.length===b.length && a[0].length===b[0].length,'Use equal dimensions.');
        out=a.map((row,i)=>row.map((v,j)=>v+(op==='Add'?1:-1)*b[i][j]));
      }
      return out.map(row=>row.map(num).join('  ')).join('\n');
    }]},
    'hex-math':{ Calculate:[{A:'FF',Operation:['+','-','×','÷'],B:'10'},(a,op,b)=>{
      function hex(v){ check(/^(0x)?[0-9a-f]{1,256}$/i.test(v),'Use up to 256 hexadecimal digits.');return BigInt('0x'+v.replace(/^0x/i,'')); }
      const x=hex(a),y=hex(b),fmt=z=>z.toString(16).toUpperCase();
      check(op!=='÷'||y!==0n,'Cannot divide by zero.');
      return op==='÷'?fmt(x/y)+' remainder '+fmt(x%y):fmt(op==='+'?x+y:op==='-'?x-y:x*y);
    }]},
    'electricity-bill':{ Cost:[{'Power (W)':100,'Hours per day':6,'Price per kWh':.15},(p,h,r)=>{
      check(p>=0 && h>=0 && h<=24 && r>=0,'Check positive values and 0–24 hours.');
      return [1,30,365].map(days=>days+' d · '+num(p*h*days/1000)+' kWh · cost '+num(p*h*r*days/1000)).join('\n');
    }]}
  };
  calculator(Object.keys(ops).join(' '),ops,{
    'final-grade':'Required score = (100 × target − current × (100 − weight)) ÷ weight.',
    'test-score':'Score = 100 × correct ÷ total. Subtract incorrect answers from total to get correct.',
    'Letter to GPA':'Look up grade points on the 4.0 scale, from A = 4 to F = 0.',
    'GPA to nearest letter':'Choose the letter with the smallest absolute difference in grade points.',
    'Weighted GPA':'Sum of (grade points × credits) ÷ total credits.',
    'percent-error':'100 × |measured − accepted| ÷ |accepted|.',
    'linear-equation':'ax + b = cx + d, so x = (d − b) ÷ (a − c) when a ≠ c.',
    'growth-decay':'Initial × (1 + rate ÷ 100)^periods.',
    convolution:'Output at n = sum of signal[k] × kernel[n − k] over overlapping samples.',
    'fourier-transform':'Bin k = Σ x[j] × exp(−2πijk/N). The inverse reverses the sign and divides by N.',
    'matrix-math':'Multiply rows by columns and sum products. Add or subtract matching entries. Transpose swaps rows and columns.',
    'hex-math':'Apply the selected operation in base 16. Division returns an integer quotient and remainder.',
    'electricity-bill':'Energy = watts × hours per day × days ÷ 1000. Cost = energy × price per kWh.'
  });
  if (typeof module === 'object') module.exports=ops;
})();
