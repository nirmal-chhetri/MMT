const test = require('node:test');
const assert = require('node:assert/strict');
const { compile } = require('../tools/suites/expressions.js');
const math = require('../tools/suites/math.js');
const convert = require('../tools/suites/conversion.js');
const { zip, unzip } = require('../tools/suites/archive.js');
const { convertUnit } = require('../tools/converters/units/core.js');

test('scientific parser handles precedence, variables and degree mode without evaluating source', () => {
  assert.equal(compile('-2^2+3*x')(2),2);
  assert.equal(compile('2^3^2')(0),512);
  assert.equal(compile('sin(90)',true)(0),1);
  assert.ok(Number.isNaN(compile('tan(90)',true)(0)));
  assert.equal(compile('log(100)+sqrt(16)')(0),6);
  for (const s of ['Math.sqrt(2)','this','1 2','constructor()','1+',')','sin(4','x'.repeat(160)]) assert.throws(()=>compile(s));
});

test('each calculation has a working preset', () => {
  for (const [key,ops] of Object.entries({...math,...convert})) for(const [name,[spec,fn]] of Object.entries(ops)) {
    const args=Object.values(spec).map(v=>Array.isArray(v)?v[0]:v);
    assert.doesNotMatch(fn(...args), /NaN|Infinity|undefined|^$/,key+'/'+name);
  }
});

test('scores, matrices and signals have known results',()=>{
  assert.equal(math['final-grade'].Score[1](85,90,40),'97.5%');
  assert.throws(()=>math['final-grade'].Score[1](80,90,0));
  assert.equal(math['matrix-math'].Arithmetic[1]('Multiply','1 2\n3 4','5\n6'),'17\n39');
  assert.throws(()=>math['matrix-math'].Arithmetic[1]('Add','1 2','3'));
  assert.equal(math.convolution.Signal[1]('1 2 3','2 3'),'2, 7, 12, 9');
  assert.match(math['fourier-transform'].Spectrum[1]('Forward','1 0 -1 0','0'),/1, 2, 0, 2/);
});

test('measurement, lighting, electrical and numeric edge cases',()=>{
  assert.equal(convertUnit(1,'Length','Meters','Millimeters'),1000);
  assert.ok(Math.abs(convertUnit(491.67,'Temperature','Rankine','Celsius'))<1e-10);
  assert.throws(()=>convertUnit(-1,'Temperature','Rankine','Kelvin'));
  const power=convert['electrical-converter'];
  assert.match(power['Find current'][1](2300,'W',230,'Single-phase AC',.5),/20 A/);
  assert.match(power['Voltage and current'][1](230,10,'DC',.1),/2300 W/);
  assert.match(convert['lighting-converter']['Uniform beam'][1](800,'lm',100,2,60),/400 lx/);
  assert.match(convert['ppm-converter'].Concentration[1](1,'%',1),/10000 ppm/);
  assert.equal(convert['fraction-percent']['Decimal or percent to fraction'][1](75,'%'),'3/4 = 0.75 = 75%');
  assert.throws(()=>convert['roman-date'].Date[1](2025,2,29,'Year Month Day'));
});

test('ZIP round-trip checks CRC, Unicode filenames, duplicate names and truncated data', async()=>{
  const f=new File(['Hello world'],'नोट.txt');
  const data=new Uint8Array(await (await zip([f])).arrayBuffer());
  const [entry]=unzip(data);
  assert.equal(entry.name,f.name);
  assert.equal(await (await entry.read()).text(),'Hello world');
  await assert.rejects(zip([f,f]));
  assert.throws(()=>unzip(data.slice(0,12)));
  const badCd=data.slice();
  new DataView(badCd.buffer).setUint32(badCd.length-6,badCd.length+100,true);
  assert.throws(()=>unzip(badCd),e=>!(e instanceof RangeError)&&/Invalid|Truncated|Unsupported/.test(e.message));
  const cdPos=new DataView(data.buffer).getUint32(data.length-6,true);
  const badLocal=data.slice();
  new DataView(badLocal.buffer).setUint32(cdPos+42,badLocal.length+100,true);
  assert.throws(()=>unzip(badLocal),e=>!(e instanceof RangeError)&&/Invalid|Truncated|Unsupported/.test(e.message));
  data[30+new TextEncoder().encode(f.name).length+1]^=1;
  await assert.rejects(entry.read());
});
