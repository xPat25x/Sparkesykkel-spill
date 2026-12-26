const {test}=require('node:test');
const assert=require('node:assert/strict');
const Clock=require('../loop.js');
const Graphics=require('../graphics.js');
test('Automatic graphics warms from light and upgrades only after sustained fast frames',()=>{
 const g=new Graphics('auto');assert.equal(g.detail,'light');
 for(let i=0;i<179;i++)g.observe(16.7,4);
 assert.equal(g.detail,'light');g.observe(16.7,4);assert.equal(g.detail,'balanced');
 for(let i=0;i<4;i++)g.observe(33,18);assert.equal(g.detail,'light');
});
test('Heavy load caps presentation frequency without affecting fixed-step time',()=>{
 const g=new Graphics('auto');for(let i=0;i<9;i++)g.observe(40,18);assert.equal(g.interval,1000/30);
 let ticks=0,draws=0;const c=new Clock(()=>ticks++);
 for(let n=0;n<=60;n++){let t=n*1000/60;let count=c.advance(t);if(count&&g.shouldRender(t))draws++;}
 assert.equal(ticks,60);assert.ok(draws>=29&&draws<=31);
});
test('Mode override, preference validation and reset preserve lightweight startup',()=>{
 const g=new Graphics('high');assert.equal(g.shadow,1);for(let i=0;i<10;i++)g.observe(80,50);assert.equal(g.detail,'high');
 g.setMode('light');assert.equal(g.particleStride,3);assert.equal(g.shadow,0);
 g.setMode('invalid');assert.equal(g.mode,'auto');assert.equal(g.detail,'light');
});
test('Scheduler cannot draw more than once during six simulation catch-up ticks',()=>{
 let ticks=0,draws=0;const c=new Clock(()=>{ticks++});const g=new Graphics();
 for(const timestamp of [0,100,200]){const steps=c.advance(timestamp);if(steps&&g.shouldRender(timestamp))draws++;}
 assert.equal(ticks,12);assert.equal(draws,2);
});
