const test = require('node:test');
const assert = require('node:assert/strict');
const { drag, preset, rotate } = require('./core.js');

const photo = { W:4032, H:3024, w:4032, h:3024, x:0, y:0, ratio:'', turns:0 };

test('centered square stays pixel exact without percent rounding', () => {
  const square = preset(photo, '1:1');
  assert.deepEqual(square, {...photo, x:504, w:3024, ratio:'1:1'});
  assert.equal(drag(square,'',-1000,20).x,0);
  assert.equal(drag(square,'',1000,20).x,1008);
  assert.equal(preset({...photo,W:1,H:1},'16:9'),null);
});

test('a quarter turn rotates an offset crop and its aspect lock', () => {
  const s = drag(preset(photo,'16:9'),'nw',160,90);
  const r = rotate(s,1);
  assert.equal(r.x,s.H-s.h-s.y);
  assert.equal(r.y,s.x);
  assert.equal(r.ratio,'9:16');
  assert.deepEqual(rotate(r,-1),s);
  assert.deepEqual(rotate(rotate(rotate(r,1),1),1),s);
});

test('all eight handles preserve integer bounds and the selected ratio', () => {
  for(const ratio of ['','1:1','4:3','3:4','16:9','9:16']){
    for(const edge of ['n','s','e','w','se','sw','ne','nw']){
      for(const dx of [-6000,-23.2,0,30.7,5000]){
        for(const dy of [-5000,-100,10,6000]){
          const {x,y,w,h,W,H}=drag(preset(photo,ratio),edge,dx,dy);
          assert.ok([x,y,w,h].every(Number.isInteger));
          assert.ok(w>0 && h>0 && x>=0 && y>=0 && x+w<=W && y+h<=H);
          const [a,b]=ratio.split(':').map(Number);
          if(ratio)assert.equal(w*b,h*a);
        }
      }
    }
  }
});

test('a free corner keeps its opposite corner pinned', () => {
  const r=drag(photo,'nw',107,93);
  assert.deepEqual(r,{...photo,x:107,y:93,w:3925,h:2931});
  assert.deepEqual(drag(r,'se',-300,-100),{...r,w:3625,h:2831});
});
