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
const page=fs.readFileSync(path.join(__dirname,'../site/index.html'),'utf8');
for(const [,name] of page.matchAll(/<script src="([\w-]+\.js)"><\/script>/g)){
 if(name==='net.js')continue;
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

 [a,b]=match(FISH,CLAUDE);a.power=100;requestSpecial(a);assert.ok(!a.pending);
 a.hp=90;startSpecial(a);
 assert.equal(a.hp,130);assert.equal(a.armor,48);assert.ok(!a.cast&&!a.action&&a.specialSpent);
 b.guard=true;b.guardTime=.4;strike(a,b,'kick',1);assert.equal(a.bowls,3);
 b.guard=false;strike(a,b,'hook',1);strike(a,b,'kick',1);assert.equal(a.hp,150);
 for(const move of ['kick','air']){
  for(let i=0;i<120;i++)duoStep();
  strike(a,b,move,1);
 }
 assert.equal(a.hp,190);assert.equal(a.feast,0);assert.equal(a.bowls,0);
 [a,b]=match(FISH,0);a.hp=183;startSpecial(a);assert.equal(a.hp,200);
 strike(b,a,'punch',-1);assert.ok(a.hp<200&&!a.stun);
 for(let i=0;i<960;i++)duoStep();
 assert.equal(a.bowls,0);

 [a,b]=match(CLAUDE,0);run(120);assert.equal(a.power,0);
 strike(a,b,'punch',1);assert.equal(a.power,0);
 strike(a,b,'kick',1);assert.equal(a.power,40);
 strike(a,b,'punch',1);assert.equal(a.power,50);
 a.guard=true;a.guardTime=.02;strike(b,a,'kick',-1);assert.equal(a.power,80);
 b.guard=true;b.guardTime=.4;b.guardHP=10;strike(a,b,'kick',1);assert.equal(a.power,100);
 [a,b]=match(CLAUDE,0);a.power=100;startSpecial(a);run(30);
 assert.ok(!b.ban&&!a.cast&&!a.power);
 [a,b]=match(CLAUDE,CLAUDE);b.x=a.x+300;
 for(const p of players){p.power=100;startSpecial(p)}
 run(30);assert.ok(players.every(p=>p.cast&&p.ban===240));
 run(REVIEW.cut);assert.ok(players.every(p=>!p.cast&&p.ban===240));
 run(240);assert.ok(players.every(p=>!p.ban&&p.reviewLock===240));
 run(240);assert.ok(players.every(p=>!p.reviewLock&&!p.specialSpent));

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
   const casting=b.cast>0||b.action==='wave'||b.feast>0;
   update(step);
   if(!casting&&(b.cast>0||b.action==='wave'||b.feast>0))casts++;
  }
  assert.ok(casts>=2,roster[role].name);
 }
 setup(true);assert.ok(!training);
 [a,b]=match();run(60);assert.ok(a.power<100&&clock<60);
 a.power=100;startSpecial(a);assert.ok(a.specialSpent&&a.power===0);
 console.log('Combat, guard, training, special moves and normal match checks passed.');
}
vm.runInContext('('+checks.toString()+')()',context);
