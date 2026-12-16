'use strict';
// Run directly with Node. Exercise the browser game logic without rendering or audio.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const noop=()=>{};
const element={style:{},classList:{toggle:noop},getContext:()=>({}),append:noop,
 querySelector:()=>element,querySelectorAll:()=>[],addEventListener:noop,blur:noop};
const document={...element,createElement:()=>({...element}),getElementById:()=>element,
 fonts:{load:()=>new Promise(()=>{})}};
const context=vm.createContext({assert:require('node:assert/strict'),console,document,
 window:{addEventListener:noop},Image:class{decode(){}}});
for(const name of ['opponent.js','practice.js','game.js']){
 const src=fs.readFileSync(path.join(__dirname,'../site',name),'utf8');
 vm.runInContext(src,context,{filename:name});
}
function checks(){
 let seed=125;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function match(a=0,b=2,train=false){
  training=bot=train;picks=[a,b];setup();phase='play';return players;
 }
 function run(frames){for(let i=0;i<frames;i++)update(step)}
 // Input tests use the same 120 Hz steps, hit stop and buffer as keyboard play.
 function closeMatch(side=0,distance=184){
  const ps=match();ps[0].x=600;ps[1].x=600+distance;
  return [ps[side],ps[1-side]];
 }
 function press(p,key){pressKey(keys[p.i][key]);run(1)}
 function until(ok,label,limit=90){
  for(let i=0;i<limit&&!ok();i++)run(1);
  assert.ok(ok(),label);
 }
 for(const side of [0,1]){
  {
   const [p,o]=closeMatch(side);
   for(const k of [4,4,5])pressKey(keys[side][k]);
   until(()=>p.combo===3,'batched inputs');assert.equal(MAX_HP-o.hp,28);
  }
  for(const [sequence,damage] of [['J',7],['K',13],['JJ',17],['JK',19],['JJJ',26],['JJK',28]]){
   const [p,o]=closeMatch(side);
   for(let i=0;i<sequence.length;i++){
    press(p,sequence[i]==='J'?4:5);
    until(()=>p.combo===i+1,sequence+' hit '+(i+1));
   }
   assert.equal(MAX_HP-o.hp,damage);assert.equal(p.comboDamage,damage);
   if(sequence==='JJK'){
    assert.ok(o.launched);press(p,2);until(()=>p.y>0,'jump cancel');
    press(p,5);until(()=>p.combo===4,'air pursuit');
    assert.equal(p.comboDamage,40);assert.ok(o.protect>0);
    strike(p,o,'air',p.face);assert.equal(p.comboDamage,40);
   }
  }
  const [p,o]=closeMatch(side);
  press(p,4);held.add(keys[o.i][3]);until(()=>o.block>0,'perfect guard');
  assert.equal(o.hp,MAX_HP);assert.equal(o.guardHP,100);assert.equal(freeze,.08);
  press(o,4);until(()=>p.hp<MAX_HP,'guard counter');
  assert.equal(MAX_HP-p.hp,12);assert.equal(o.route,'counter');
 }
 {
  const [p,o]=closeMatch();held.add(keys[1][3]);run(16);
  press(p,4);until(()=>p.hit,'blocked jab');press(p,4);run(24);
  assert.equal(o.guardHP,88);assert.equal(p.combo,0);assert.equal(p.route,'J');
  press(o,4);until(()=>p.hp<MAX_HP,'regular block counter');
  assert.equal(MAX_HP-p.hp,12);
 }
 {
  const [p,o]=closeMatch();strike(p,o,'punch',1);
  assert.equal(freeze,.045);assert.equal(shake,3);
  const snap=netSnap();fx=[];netApply(snap,step);netApply(snap,step);
  assert.equal(fx.filter(e=>e.type==='damage').length,1);
  assert.equal(p.comboDamage,7);assert.equal(o.guardHP,100);
 }
 {
  const [p,o]=closeMatch();
  for(let i=0;i<4;i++)strike(p,o,'kick',1);
  assert.equal(p.normalDamage,49);assert.ok(o.protect>0);
  strike(p,o,'punch',1);assert.equal(MAX_HP-o.hp,49);
  strike(p,o,'ram',1);assert.equal(MAX_HP-o.hp,127);
 }


 // Damage sources that bypass strike() must respect both shields and bear form.
 let [a,b]=match(8,1);
 b.bear=100;b.hp=3;a.drainT=1;statusStep(a);assert.equal(b.hp,1);
 b.pin=2;pinStep(b,.2);assert.equal(b.hp,1);
 strike(a,b,'punch',1);assert.equal(b.hp,1);
 b.bear=0;b.shield=5;pinStep(b,.2);assert.equal(b.shield,3);assert.equal(b.hp,1);
 b.shield=0;pinStep(b,.2);assert.equal(b.hp,0);

 // A single contact in either corner has one impact, even if the owner keeps walking.
 for(const d of [1,-1]){
  [a,b]=match(5,0);
  a.dome=100;b.x=d>0?W-116:116;a.x=b.x-d*151;
  collision();assert.equal(b.x,d>0?W-116:116);assert.equal((b.x-a.x)*d,DOME.radius);
  assert.ok(a.domeTouch);const count=fx.length;
  a.x+=d*4;collision();assert.equal(fx.length,count);
  a.x-=d*10;collision();assert.ok(!a.domeTouch);
 }
 [a,b]=match();b.x=a.x+185;
 for(const p of players){p.action='punch';p.age=.1;p.combo=3;p.link=.6}
 collision();
 for(const p of players){assert.equal(p.hp,MAX_HP-7);assert.equal(p.combo,0);assert.equal(p.link,0)}
 [a,b]=match(8,2);b.x=a.x+151;
 strike(b,a,'punch',-1);barsStep(a,step);
 assert.equal(b.combo+a.combo,0);
 const labels=[],drawText=text,drawRect=rect,drawCut=cut;
 text=s=>labels.push(s);rect=cut=()=>{};
 b.freeze=3;yaruStatus(b);b.freeze=0;b.slow=4.25;yaruStatus(b);
 assert.ok(labels.includes('3.0 秒')&&labels.includes('4.3 秒'));
 text=drawText;rect=drawRect;cut=drawCut;

 [a,b]=match();b.guard=true;b.guardTime=.02;
 strike(a,b,'kick',1);assert.equal(b.guardHP,100);assert.equal(b.hp,MAX_HP);
 b.guardTime=1;b.block=0;strike(a,b,'kick',1);
 assert.equal(b.guardHP,75);assert.equal(b.hp,MAX_HP-2);
 for(let i=0;i<180;i++)guardStep(b,step);
 assert.equal(b.guardHP,75);
 for(let i=0;i<120;i++)guardStep(b,step);
 assert.ok(Math.abs(b.guardHP-97)<.2);
 [a,b]=match();b.guard=true;b.guardTime=1;
 for(let i=0;i<4;i++)strike(a,b,'kick',1);
 assert.equal(b.guardHP,0);assert.equal(b.broken,.65);assert.ok(!b.guard);
 b.power=100;requestSpecial(b);assert.ok(!b.pending);
 held.add('ArrowDown');
 for(let i=0;i<77;i++)advance(b,a,step);
 assert.ok(!b.guard&&b.broken>0);
 advance(b,a,step);assert.ok(b.guard);assert.equal(b.guardHP,100);

 [a,b]=match(0,2,true);run(240);
 assert.equal(clock,60);assert.equal(a.power,100);assert.equal(b.x,1040);
 b.hp=2;strike(a,b,'kick',1);assert.equal(b.hp,1);assert.equal(stats.last,13);
 run(220);assert.equal(b.hp,MAX_HP);
 practice.mode='guard';run(30);assert.ok(b.guard);
 strike(a,b,'punch',1);assert.equal(stats.last,0);
 recordKey('KeyJ');assert.equal(stats.keys[0],'J');
 resetPosition();assert.equal(stats.keys.length,0);assert.equal(stats.max,13);
 assert.ok(players.every(p=>p.guardHP===100&&!p.stun&&!p.broken));
 practice.mode='recover';[a,b]=match(0,2,true);
 run(60);assert.ok(!b.guard);strike(a,b,'punch',1);run(60);assert.ok(b.guard);
 for(const mode of ['attack','repeat','cpu']){
  practice.mode=mode;practice.level=2;practice.heal=false;
  [a,b]=match(0,2,true);run(540);assert.ok(a.hp<MAX_HP,mode);
 }
 practice.mode='repeat';practice.move='special';
 for(let role=0;role<roster.length;role++){
  [a,b]=match(0,role,true);
  let casts=0;
  for(let i=0;i<3000&&casts<2;i++){
   const casting=b.cast>0||b.action==='wave';
   update(step);
   if(!casting&&(b.cast>0||b.action==='wave'))casts++;
  }
  assert.ok(casts>=2,roster[role].name);
 }
 setup(true);assert.ok(!training);
 [a,b]=match();run(60);assert.ok(a.power<100&&clock<60);
 a.power=100;startSpecial(a);assert.ok(a.specialSpent&&a.power===0);
 console.log('Combat, guard, training, special moves and normal match checks passed.');
}
vm.runInContext('('+checks.toString()+')()',context);
