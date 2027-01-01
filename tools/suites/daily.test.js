const test = require('node:test');
const assert = require('node:assert/strict');
const {project, readList, fits} = require('./daily.js');

const grocery = 'grocery-list', task = 'task-list';
const entry = {name:'<b>Sample</b> · 1', qty:'2 kg', done:true};
test('list projects preserve literal names, order, quantities and checks', () => {
  const items = [entry, {...entry, qty:'3', done:false}];
  assert.deepEqual(readList(grocery,project(grocery,items)), items);
  assert.deepEqual(readList(task,project(task,[])), []);
  assert.throws(() => readList(task,project(grocery,items)));
  assert.throws(() => readList(task,project(task,items)));
});

test('list projects reject corrupt files and invalid fields', () => {
  for (const text of ['{','null','{}',JSON.stringify({id:grocery,version:2,items:[]})])
    assert.throws(() => readList(grocery,text));
  for (const bad of [{name:' '},{name:'a\nb'},{name:'a'.repeat(241)},{qty:3},{qty:'a'.repeat(41)},{done:1}])
    assert.throws(() => readList(grocery,project(grocery,[{...entry,...bad}])));
});

test('list size accounts for UTF-8 bytes, unchecked rows and entry count', () => {
  assert.ok(fits(grocery,Array(500).fill(entry)));
  assert.throws(() => readList(grocery,project(grocery,Array(501).fill(entry))));
  const large = Array(150).fill({...entry,name:'一'.repeat(240)});
  assert.ok(project(grocery,large).length<100000);
  assert.throws(() => readList(grocery,project(grocery,large)));
  const nearLimit = Array.from({length:500},()=>({...entry,name:''}));
  const room = 100000 - new Blob([project(grocery,nearLimit)]).size;
  nearLimit.forEach((i,n) => i.name = 'x'.repeat(Math.floor(room/500)+(n<room%500)));
  assert.equal(new Blob([project(grocery,nearLimit)]).size,100000);
  assert.equal(fits(grocery,nearLimit),false);
});
