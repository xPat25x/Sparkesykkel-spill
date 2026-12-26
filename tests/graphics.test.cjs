const {test}=require('node:test');
const assert=require('node:assert/strict');
const Clock=require('../loop.js');
const Graphics=require('../graphics.js');
test('Auto adjusts detail without ever changing target cadence; no up/down oscillation within a run',()=>{
 const g=new Graphics('auto');assert.equal(g.detail,'light');
 for(let i=0;i<479;i++)g.observe(16.7,4);
 assert.equal(g.detail,'light');g.observe(16.7,4);assert.equal(g.detail,'balanced');
 for(let i=0;i<6;i++)g.observe(33,18);assert.equal(g.detail,'light');
 for(let i=0;i<2000;i++)g.observe(16.7,4);
 assert.equal(g.detail,'light');assert.equal(g.interval,1000/60);
});
test('Stable 60 Hz presentation ceiling at 30, 60, 120 and 144 Hz, regardless of quality',()=>{
 for(const mode of ['auto','light','high'])for(const hz of [30,60,120,144]){
  let ticks=0,draws=0;
  const c=new Clock(()=>{ticks++}); const g=new Graphics(mode);
  for(let n=0;n<=hz*10;n++){const t=n*1000/hz;c.advance(t);if(g.shouldRender(t)){draws++;g.observe(n%30===0?33:16.7,n%30===0?18:4)}}
  assert.equal(ticks,600);
  assert.ok(Math.abs(draws-(Math.min(hz,60)*10+1))<=1,mode+' '+hz+' '+draws);
 }
});
test('Every available low-rate frame draws; recovery never stays locked to 30 FPS',()=>{
 const g=new Graphics('auto');
 for(let n=0;n<31;n++){assert.equal(g.shouldRender(n*1000/30),true);g.observe(33,18)}
 let draws=0;for(let n=1;n<=60;n++){if(g.shouldRender(1000+n*1000/60))draws++;g.observe(16.7,4)}
 assert.equal(draws,60);
});
test('Mode override and reset preserve lightweight startup',()=>{
 const g=new Graphics('high');assert.equal(g.shadow,1);for(let i=0;i<10;i++)g.observe(80,50);assert.equal(g.detail,'high');
 g.setMode('light');assert.equal(g.particleStride,3);assert.equal(g.shadow,0);
 g.setMode('invalid');assert.equal(g.mode,'auto');assert.equal(g.detail,'light');assert.equal(g.lastRender,null);
});
test('At most one render per callback even with six simulation catch-up ticks',()=>{
 let ticks=0,draws=0;const c=new Clock(()=>{ticks++});const g=new Graphics();
 for(const t of [0,100,200]){const steps=c.advance(t);if(steps&&g.shouldRender(t))draws++;}
 assert.equal(ticks,12);assert.equal(draws,2);
});
test('Interpolated constant-speed motion is proportional to elapsed time despite irregular refresh',()=>{
 let position=0,previous=0;const c=new Clock(()=>{previous=position;position+=6});
 let rendered=[];
 for(const t of [0,8,17,28,41,50,67,83,97,110,130,159,178,201]){
  c.advance(t);
  if(position>0)rendered.push({t,x:Clock.lerp(previous,position,c.alpha)});
 }
 for(let i=1;i<rendered.length;i++){
   const a=rendered[i-1],b=rendered[i];
   assert.ok(Math.abs((b.x-a.x)-(b.t-a.t)*6/(1000/60))<1e-6);
 }
});
test('Powerups approach their previous target monotonically and ease back without jumps',()=>{
 for(const [base,target] of [[6.5,6.5*1.8],[1,1/1.35]]){
  let v=base;const first=Clock.ease(v,target);
  assert.ok(Math.abs(first-base)<Math.abs(target-base)*.2);
  for(let i=0;i<70;i++){const next=Clock.ease(v,target);assert.ok(Math.abs(next-target)<=Math.abs(v-target));v=next}
  assert.ok(Math.abs(v-target)<.004);
  for(let i=0;i<100;i++)v=Clock.ease(v,base);
  assert.equal(v,base);
 }
});
