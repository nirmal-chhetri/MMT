(() => {
  const { register, choice, button, element, field, download, num, requireValue: check } =
    typeof module === 'object' ? require('../utilities.js') : window.MMT.utilities;

  // Recursive descent over a small allowlist. Expressions never run as JavaScript.
  function compile(raw, degrees = false) {
    const tokens = raw.toLowerCase().match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[^\s]/g) || [];
    check(tokens.length > 0 && tokens.length <= 150, 'Enter a formula of up to 150 tokens.');
    const unit = degrees ? Math.PI/180 : 1;
    const fns = {
      sin:x=>Math.sin(x*unit), cos:x=>Math.cos(x*unit), tan:x=>Math.abs(Math.cos(x*unit))<1e-15 ? NaN : Math.tan(x*unit),
      asin:x=>Math.asin(x)/unit, acos:x=>Math.acos(x)/unit, atan:x=>Math.atan(x)/unit,
      abs:Math.abs, ln:Math.log, log:Math.log10, exp:Math.exp, sqrt:Math.sqrt, cbrt:Math.cbrt,
      floor:Math.floor, ceil:Math.ceil, round:Math.round
    };
    const ops = {
      '+':[1,(a,b)=>a+b], '-':[1,(a,b)=>a-b], '*':[2,(a,b)=>a*b],
      '/':[2,(a,b)=>a/b], '%':[2,(a,b)=>a%b], '^':[4,(a,b)=>a**b]
    };
    let i = 0;
    function parse(min = 0) {
      const t = tokens[i++];
      let left;
      if (t === '-' || t === '+') {
        const term = parse(3);
        left = x => t === '-' ? -term(x) : term(x);
      } else if (t === 'x') left = x => x;
      else if (t === 'pi' || t === 'e') left = () => t === 'pi' ? Math.PI : Math.E;
      else if (Number.isFinite(Number(t))) left = () => +t;
      else {
        check(t === '(' || (Object.hasOwn(fns, t) && tokens[i++] === '('), 'Use a number, x, or a supported function with parentheses.');
        const term = parse();
        check(tokens[i++] === ')', 'Close each parenthesis.');
        left = t === '(' ? term : x => fns[t](term(x));
      }
      while (Object.hasOwn(ops,tokens[i]) && ops[tokens[i]][0] >= min) {
        const op = tokens[i++], [priority,fn] = ops[op], a = left;
        const b = parse(priority + (op === '^' ? 0 : 1));
        left = x => fn(a(x),b(x));
      }
      return left;
    }
    const expression = parse();
    check(i === tokens.length, 'Use explicit operators such as 2*x.');
    return expression;
  }

  function plot(canvas, fn, start, end) {
    const w = canvas.width, h = canvas.height;
    const ys = Array.from({length:w+1},(_,i)=>fn(start+(end-start)*i/w));
    const values = ys.filter(Number.isFinite);
    check(values.length, 'No real values in this range.');
    const low = Math.min(...values), high = Math.max(...values);
    const pad = (high-low)*.08 || 1;
    const y = v => h*(high+pad-v)/(high-low+2*pad);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle = '#abb8d4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0,y(0)); ctx.lineTo(w,y(0));
    const zero = -start*w/(end-start);
    ctx.moveTo(zero,0); ctx.lineTo(zero,h); ctx.stroke();
    ctx.strokeStyle = '#2257da';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ys.forEach((v,i) => {
      if (!Number.isFinite(v)) return;
      if (!Number.isFinite(ys[i-1]) || Math.abs(y(v)-y(ys[i-1])) > h/2) ctx.moveTo(i,y(v));
      else ctx.lineTo(i,y(v));
    });
    ctx.stroke();
    ctx.fillStyle = '#172133'; ctx.font = '24px system-ui';
    ctx.fillText('x  ' + num(start) + ' … ' + num(end),20,h-20);
    ctx.fillText('y  ' + num(low) + ' … ' + num(high),20,32);
  }

  register('scientific-calculator formula-calculator graphing-calculator', (root,ctx) => {
    const graph = ctx.id.startsWith('graph'), table = ctx.id.startsWith('formula');
    const expr = field(root, graph ? 'y =' : 'Expression', {maxLength:500, value: graph ? 'sin(x)' : table ? 'x*9/5+32' : 'sqrt(81)+2^3'});
    root.append(element('p','Use + − * / ^ % and parentheses. Functions include sin, cos, tan, asin, acos, atan, log, ln, sqrt, cbrt, exp and abs. Constants are pi and e.'));
    const fields = element('div','','fields');
    const units = choice(fields,'Angles',['Radians','Degrees']);
    const a = field(fields,graph || table ? 'From x' : 'x',{type:'number',step:'any',value:graph?-10:0});
    const b = (graph || table) && field(fields,'To x',{type:'number',step:'any',value:graph?10:100});
    const out = element('pre','','answer'), canvas = element('canvas','','large');
    canvas.width=1100; canvas.height=550;
    out.setAttribute('role','status');
    const actions = element('div','','panel-actions'), history = element('ol');
    const save = button(graph ? 'Download PNG' : table ? 'Download CSV' : 'Copy', () => {
      if (graph) canvas.toBlob(blob=>download(blob,'plot.png'));
      else if (table) download(new Blob([out.textContent],{type:'text/csv'}),'table.csv');
      else ctx.copyResult(out);
    });
    function reset() { out.textContent=''; canvas.hidden=save.disabled=true; ctx.setNotice(''); }
    function calculate() {
      reset();
      try {
        const fn = compile(expr.value.replaceAll('−','-'),units.value === 'Degrees');
        const x = a.valueAsNumber, end = b && b.valueAsNumber;
        check(Number.isFinite(x) && (!b || (end>x && Number.isFinite(end-x))), 'Check the range. The end must exceed the start.');
        if (graph) {
          plot(canvas,fn,x,end);
          canvas.hidden=false;
        } else if (table) out.textContent='x,result\n' + Array.from({length:11},(_,i)=>{
          const v=x+(end-x)*(i/10);
          return num(v)+','+num(fn(v));
        }).join('\n');
        else {
          out.textContent=num(fn(x));
          history.prepend(element('li',expr.value+' = '+out.textContent));
          if (history.children.length>20) history.lastChild.remove();
        }
        save.disabled=false;
      } catch (e) { ctx.setNotice(e.message); }
    }
    actions.append(button(graph?'Plot':'Calculate',calculate,true),save,button('Clear',()=>{
      expr.value=''; reset(); history.replaceChildren(); expr.focus();
    }));
    root.append(fields,actions,canvas,out,history);
    root.oninput=reset;
    expr.onkeydown=e=>{if(e.key==='Enter')calculate();};
    calculate();
    return () => {root.oninput=null;};
  });
  if (typeof module === 'object') module.exports={compile};
})();
