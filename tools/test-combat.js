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
const context=vm.createContext({assert:require('node:assert/strict'),console,document,setTimeout:noop,
 window:{addEventListener:noop},Image:class{decode(){}}});
const page=fs.readFileSync(path.join(__dirname,'../site/index.html'),'utf8');
for(const [,name] of page.matchAll(/<script src="([\w-]+\.js)"><\/script>/g)){
 if(name==='net.js')continue;
 const src=fs.readFileSync(path.join(__dirname,'../site',name),'utf8');
 vm.runInContext(src,context,{filename:name});
}
function checks(){
 assert.equal(characterPages.length,roster.length);
 for(const [i,[name,,subtitle,rows]] of characterPages.entries()){
  assert.equal(name,roster[i].name);assert.ok(subtitle.includes(roster[i].skill));
  assert.equal(rows[3][1],expertRules[i]);
 }
 for(const pages of guideSections)for(const [label,title,sub,rows] of pages){
  assert.ok(label&&title&&sub&&rows.length);
  for(const [heading,body] of rows)assert.ok(heading&&body);
 }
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
  press(p,4);run(2);held.add(keys[o.i][3]);until(()=>o.block>0,'perfect guard');
  assert.equal(o.hp,MAX_HP);assert.equal(o.guardHP,100);assert.equal(freeze,.08);
  assert.equal(MAX_HP-p.hp,1); // 完美格挡先反弹 1 点，再防反 12 点
  press(o,4);until(()=>p.hp<MAX_HP-1,'guard counter');
  assert.equal(MAX_HP-p.hp,13);assert.equal(o.route,'counter');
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
 // 合并后的吸血范围、独立音乐和 Claude 训练上限。
 [a,b]=match(8,BAO);a.hp=100;a.drainT=1;statusStep(a);
 assert.equal(a.hp,100);assert.equal(b.hp,MAX_HP);
 [a,b]=match(8,5);a.hp=100;a.drainT=1;statusStep(a);
 assert.equal(a.hp,120);assert.equal(b.hp,MAX_HP-20);
 setup();run(205);assert.equal(netSnap().hb,'harryBgm');assert.equal(bgmId,'zhu');
 setup(true);assert.equal(hbId,null);
 [a,b]=match(CLAUDE,0,true);run(1);assert.equal(a.power,50);assert.equal(b.power,100);
 [a,b]=match(CLAUDE,0);a.guard=true;a.guardTime=.084;
 strike(b,a,'punch',-1);assert.equal(a.power,30);assert.equal(b.hp,199);
 b.guard=true;b.guardTime=.2;b.guardHP=10;strike(a,b,'kick',1);assert.equal(a.power,50);

 // 反伤复用受击路径，不能绕过鹿鸽锁血、三好东保命和豆包护盾。
 for(const role of [1,4,BAO]){
  [a,b]=match(role,0);a.hp=2;
  if(a.lu)beginBear(a);
  if(a.yaru){a.form='dark';a.revive=true}
  if(a.bao)a.shield=8;
  b.guard=true;b.guardTime=.03;strike(a,b,'kick',1);
  assert.equal(a.hp,a.bao?2:1);
  if(a.bao)assert.equal(a.shield,5);
  if(a.yaru)assert.ok(!a.revive);
 }
 // 客机接收出场角色，不能再次用房主的分数推算出场顺序。
 window.NETROLE='guest';relay={teams:[[0,4,5],[1,3,2]]};picks=[4,2];setup();
 assert.deepEqual(players.map(p=>p.role),[4,2]);assert.ok(relay);
 window.NETROLE=null;setup(true);

 // 三好东在实际开大时锁定血差。斩杀仅在此刻判定。
 const activate=(hp,enemy,role=2)=>{
  const [p,o]=match(4,role);p.hp=hp;o.hp=enemy;startSpecial(p);return [p,o];
 };
 assert.equal(activate(120,100)[0].form,'light');
 assert.equal(activate(119.75,100)[0].form,'human');
 assert.equal(activate(80.25,100)[0].form,'human');
 assert.equal(activate(80,100)[0].form,'dark');
 [a,b]=activate(80,49);assert.equal(b.hp,0);assert.equal(report[0].damage,49);
 run(YARU.cut);assert.equal(phase,'ko');assert.equal(win,0);
 [a,b]=activate(70,50);run(YARU.cut);
 assert.equal(b.hp,50);assert.equal(reachFor(a,'kick'),moves.kick.reach+30);
 assert.equal(reachFor(a,'punch'),moves.punch.reach+30);
 strike(a,b,'punch',1);assert.equal(b.hp,43);assert.ok(!b.freeze&&!b.slow);
 [a,b]=match(4,1);b.hp=19;beginBear(b);startSpecial(a);run(YARU.cut);
 assert.equal(b.hp,19);takeDamage(b,90);assert.equal(b.hp,1);
 b.bear=0;run(1);assert.equal(b.hp,1);
 [a,b]=match(4,1);b.hp=30;a.power=b.power=100;
 requestSpecial(a);requestSpecial(b);run(2+LU.cut+YARU.cut);
 assert.ok(b.bear>0&&b.hp===30&&a.form==='light');
 [a,b]=activate(40,100);run(YARU.cut);
 assert.equal(takeDamage(b,10),30);assert.equal(takeDamage(a,10),15);
 assert.equal(takeDamage(a,99),24);assert.equal(a.hp,1);assert.ok(!a.revive);
 takeDamage(a,1);assert.equal(a.hp,0);
 [a,b]=match(4,4);a.hp=100;b.hp=40;a.power=b.power=100;
 requestSpecial(a);requestSpecial(b);run(1+YARU.cut);
 assert.equal(b.hp,1);assert.ok(!b.revive);assert.equal(a.form,'light');
 [a,b]=activate(110,100);run(YARU.cut);
 run(959);assert.equal(a.shield,0);run(1);assert.equal(a.shield,30);
 takeDamage(a,12);assert.equal(a.hp,110);assert.equal(a.shield,18);
 run(960);assert.equal(a.shield,30);
 const formPacket=JSON.parse(JSON.stringify(netSnap()));
 a.form=null;a.shield=0;netApply(formPacket,step);
 assert.equal(a.form,'human');assert.equal(a.shieldClock,960);assert.equal(a.shield,30);
 assert.equal(takeDamage(a,40),10);assert.equal(a.hp,100);
 assert.ok(!voiceFiles.yaru);

 [a,b]=match();b.guard=true;b.guardTime=.02;
 strike(a,b,'kick',1);assert.equal(b.guardHP,100);assert.equal(b.hp,MAX_HP);
 assert.equal(a.hp,MAX_HP-3);assert.equal(report[1].damage,3);
 b.guardTime=.085;b.block=0;strike(a,b,'kick',1);
 assert.equal(b.guardHP,75);assert.equal(b.hp,MAX_HP-6.5);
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
 a.guard=true;a.guardTime=.02;strike(b,a,'kick',-1);assert.equal(a.power,50);
 b.guard=true;b.guardTime=.4;b.guardHP=10;strike(a,b,'kick',1);assert.equal(a.power,50);
 [a,b]=match(CLAUDE,0);a.power=49;requestSpecial(a);assert.ok(!a.pending);
 addViolation(a,30);assert.equal(a.power,50);requestSpecial(a);assert.ok(a.pending);run(30);
 assert.ok(!b.ban&&!a.cast&&!a.power);
 [a,b]=match(CLAUDE,CLAUDE);b.x=a.x+300;
 for(const p of players){p.power=50;startSpecial(p)}
 run(30);assert.ok(players.every(p=>p.cast&&p.ban===240));
 run(REVIEW.cut);assert.ok(players.every(p=>!p.cast&&p.ban===240));
 run(240);assert.ok(players.every(p=>!p.ban&&p.reviewLock===240));
 run(240);assert.ok(players.every(p=>!p.reviewLock&&!p.specialSpent));

 [a,b]=match(0,2,true);run(240);
 assert.equal(clock,60);assert.equal(a.power,100);assert.equal(b.x,1040);
 b.hp=2;strike(a,b,'kick',1);assert.equal(b.hp,1);assert.equal(stats.last,13);
 run(220);assert.equal(b.hp,MAX_HP);
 practice.mode='guard';run(30);assert.ok(b.guard);
 strike(a,b,'punch',1);assert.equal(stats.last,3.5);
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
 // 成绩只记录实际对战。打一拳命中，再踢空，最后一次踢腿被格挡。
 [a,b]=match();b.x=a.x+160;
 pressed.add('KeyJ');run(75);
 assert.equal(report[0].damage,7);assert.equal(report[0].hits,1);
 b.x=1160;pressed.add('KeyK');run(80);
 assert.equal(accuracy(report[0]),'50%');
 b.x=a.x+180;held.add('ArrowDown');run(15);pressed.add('KeyK');run(40);
 assert.equal(report[1].blocks,1);assert.equal(report[0].damage,13.5);
 assert.equal(accuracy(report[0]),'33%');assert.equal(accuracy(report[1]),'—');
 assert.equal(netSnap().report,undefined);
 [a,b]=match();b.guard=true;b.guardTime=.02;strike(a,b,'kick',1);
 b.guardTime=.2;
 for(let i=0;i<4;i++)strike(a,b,'kick',1);
 assert.equal(report[1].perfect,1);assert.equal(report[1].blocks,5);
 assert.equal(report[0].breaks,1);assert.ok(earnedTitles(1).includes('龟壳战神'));
 report[0].blocks=5;assert.ok(!earnedTitles(1).includes('龟壳战神'));
 for(let i=0;i<4;i++)strike(a,b,'kick',1);
 assert.equal(report[0].maxCombo,4);assert.equal(report[0].maxChain,49);
 assert.ok(earnedTitles(0).includes('连招大师'));
 [a,b]=match(FISH,CLAUDE);a.hp=100;startSpecial(a);
 for(let i=0;i<3;i++){eatRice(a);for(let j=0;j<120;j++)duoStep()}
 assert.equal(report[0].healed,100);assert.equal(report[0].specials,1);
 assert.ok(earnedTitles(0).includes('干饭之王'));
 issueBan(b,a);assert.ok(!earnedTitles(1).includes('封号管理员'));
 issueBan(b,a);assert.ok(earnedTitles(1).includes('封号管理员'));
 [a,b]=match();a.hp=20;b.hp=60;run(1);b.hp=0;run(1);
 assert.ok(earnedTitles(0).includes('极限反杀'));
 until(()=>phase!=='ko','KO slow motion completes',340);assert.equal(round,2);assert.ok(report[0].comeback);
 phase='play';players[1].hp=0;run(1);until(()=>phase!=='ko','KO slow motion completes',340);
 assert.equal(phase,'result');assert.ok(earnedTitles(0).includes('天中拳王'));
 const finalPacket=JSON.parse(JSON.stringify(netSnap()));
 setup();assert.equal(report[0].comeback,false);
 netApply(finalPacket,step);assert.ok(report[0].comeback);
 setup(true);assert.equal(report,null);
 [a,b]=match(0,2,true);assert.equal(report,null);setup(true);

 // 车轮战：继承血量和必杀次数，清除增益，超时和双倒推进队列。
 relay={teams:[[FISH,2,3],[CLAUDE,4,5]]};bot=false;setup();
 function endDuel(hp0,hp1){
  phase='play';players[0].hp=hp0;players[1].hp=hp1;clock=step;
  run(1);assert.equal(phase,'ko');until(()=>phase!=='ko','KO slow motion completes',340);
 }
 players[0].hp=60;phase='play';startSpecial(players[0]);
 endDuel(100,0);
 assert.deepEqual(picks,[FISH,4]);assert.equal(players[0].hp,100);
 assert.ok(players[0].specialSpent&&!players[0].feast);
 assert.equal(report[0].healed,40);assert.equal(players[1].hp,200);
 endDuel(45,55);assert.deepEqual(picks,[2,4]);assert.equal(players[1].hp,55);
 endDuel(0,0);assert.deepEqual(picks,[3,5]);assert.deepEqual(score,[2,2]);
 endDuel(32,32);assert.equal(phase,'result');assert.equal(win,-1);
 assert.ok(!earnedTitles(0).includes('天中拳王'));
 launchMatch();assert.deepEqual(picks,[FISH,CLAUDE]);assert.equal(report[0].healed,0);
 endDuel(100,0);endDuel(80,0);endDuel(70,0);
 assert.equal(phase,'result');assert.equal(win,0);assert.deepEqual(score,[3,0]);
 setup(true);assert.equal(relay,null);
 // 单挑必须赢整场，车轮战只需赢对应出场轮。队伍计入替补。
 const hasTitle=(side,title)=>earnedTitles(side).includes(title);
 match(1,8);endDuel(70,0);
 assert.ok(!hasTitle(0,'反贪局长')&&!hasTitle(0,'黑吃黑'));
 endDuel(55,30);
 assert.ok(hasTitle(0,'反贪局长')&&hasTitle(0,'黑吃黑'));
 assert.ok(!hasTitle(1,'黑吃黑'));
 const packet=JSON.parse(JSON.stringify(netSnap()));
 setup();assert.ok(!hasTitle(0,'反贪局长'));netApply(packet,step);
 assert.ok(hasTitle(0,'反贪局长')&&hasTitle(0,'黑吃黑'));
 match(8,8);endDuel(0,50);endDuel(0,45);
 assert.ok(hasTitle(1,'黑吃黑')&&!hasTitle(1,'反贪局长'));
 relay={teams:[[0,2,8],[8,4,5]]};setup();
 endDuel(100,0);assert.ok(hasTitle(0,'黑吃黑')&&!hasTitle(0,'反贪局长'));
 endDuel(0,90);endDuel(0,70);endDuel(0,40);
 assert.equal(win,1);assert.ok(hasTitle(0,'黑吃黑'));
 relay={teams:[[0,2,3],[8,1,5]]};setup();
 endDuel(100,0);assert.ok(hasTitle(0,'反贪局长')&&!hasTitle(0,'黑吃黑'));
 setup();endDuel(0,0);assert.ok(!hasTitle(0,'反贪局长'));
 endDuel(55,0);assert.ok(!hasTitle(0,'黑吃黑'));
 relay={teams:[[0,2,8],[1,3,4]]};setup();
 endDuel(100,0);assert.ok(hasTitle(0,'黑吃黑')&&!hasTitle(0,'反贪局长'));
 setup(true);
 // 假牙按整场实际胜局数统计，双倒导致的记分不算胜局。
 match();report[1].damage=199.75;endDuel(50,0);endDuel(20,0);
 assert.ok(hasTitle(1,'假牙'));assert.ok(!hasTitle(0,'假牙'));
 report[1].damage=200;assert.ok(!hasTitle(1,'假牙'));
 match();endDuel(10,0);endDuel(0,20);endDuel(0,30);assert.ok(!hasTitle(0,'假牙'));
 relay={teams:[[4,1,2],[0,3,5]]};setup();phase='play';players[0].hp=60;startSpecial(players[0]);run(YARU.cut);
 takeDamage(players[0],90);endDuel(1,0);assert.equal(players[0].form,'dark');assert.ok(!players[0].revive);
 endDuel(1,0);endDuel(1,0);assert.ok(hasTitle(1,'假牙'));
 setup();endDuel(0,0);endDuel(0,0);endDuel(0,0);assert.ok(!hasTitle(0,'假牙')&&!hasTitle(1,'假牙'));
 setup(true);
 // 随机只在整场开局抽取，单挑小局及车轮换人保留出场顺序。
 for(let i=0;i<120;i++){
  const team=drawTeam(3);
  assert.equal(new Set(team).size,3);assert.ok(team.every(n=>roster[n]));
 }
 for(const role of ['guest','viewer']){
  window.NETROLE=role;randomDuel(true);assert.equal(phase,'home');assert.equal(relay,null);
 }
 window.NETROLE=null;
 randomDuel(false);const single=picks.slice();
 assert.ok(randomMatch&&!relay);endDuel(10,0);assert.deepEqual(picks,single);
 endDuel(10,0);assert.equal(phase,'result');
 randomDuel(true);const order=relay.teams.map(t=>t.slice());
 assert.deepEqual(picks,order.map(t=>t[0]));
 endDuel(70,0);assert.deepEqual(picks,[order[0][0],order[1][1]]);
 assert.deepEqual(relay.teams,order);assert.equal(players[0].hp,70);
 setup(true);assert.ok(!randomMatch&&!relay);
 console.log('Combat, training, match reports, titles, random duels and 3v3 relay checks passed.');
}
vm.runInContext('('+checks.toString()+')()',context);

function campaignChecks(){
 const save=new Map();
 globalThis.localStorage={getItem:k=>save.get(k),setItem:(k,v)=>save.set(k,v)};
 loaded=true;setup(true);
 switchArena();assert.equal(arenaIndex(),1);
 randomDuel(true);assert.equal(arenaIndex(),1);
 setup(true);beginCase();assert.equal(arenaIndex(),0);
 const page=name=>assert.equal(Q.page,name,Q.node);
 function talk(){for(let n=0;n<40&&Q.page==='talk';n++)caseCommand(0)}
 function pick(node){
  page('map');const index=Q.route[Q.stage].indexOf(node);
  assert.ok(index>=0,node);caseCommand(index);talk();
 }
 function finish(loser=1){
  phase='play';players[loser].hp=0;checkDuelEnd();
  assert.equal(phase,'ko');counter=0;for(let i=0;i<120&&phase==='ko';i++)update(step);
 }
 function next(){page('receipt');caseCommand(0);talk()}
 function fight(node){pick(node);page('prep');caseCommand(0);finish();next()}
 const last=()=>caseCommand(caseOptions().length-1);
 caseCommand(0);page('talk');caseCommand(0);page('opening');
 assert.deepEqual(Q.log,caseLines.intro);
 caseCommand(1);page('fight');assert.equal(clock,15);
 phase='play';players[0].hp=1;clock=0;checkDuelEnd();counter=0;update(step);
 page('map');assert.equal(member(4).hp,185);assert.equal(Q.money,25);
 pick('court');assert.equal(arenaIndex(),1);caseCommand(0);finish();assert.ok(Q.bag.includes(1));next();
 exitCase();setup(true);beginCase();talk();caseCommand(0);finish(0);page('map');
 assert.equal(member(4).hp,200);assert.equal(Q.money,35);
 exitCase();setup(true);beginCase();talk();caseCommand(2);finish();page('map');
 function first(){
  pick('lead');next();pick('rice');last();pick('fish');page('prep');caseCommand(0);
 }
 first();finish(0);page('lost');caseCommand(0);
 first();finish();next();assert.ok(hasMember(10));
 member(10).hp=0;
 function tea(){
  Q.bag.unshift(2);caseCommand('bag');caseCommand('pick10');caseCommand(0);page('fight');
 }
 const beforeTea=[Q.wins,Q.money];
 tea();assert.equal(players[0].hp,70);assert.equal(players[1].hp,80);
 phase='play';clock=0;checkDuelEnd();counter=0;update(step);
 page('map');assert.equal(member(10).hp,0);
 tea();finish();page('map');assert.equal(member(10).hp,70);assert.equal(Q.stage,0);
 assert.deepEqual([Q.wins,Q.money],beforeTea);
 assert.equal(caseSave().run.teaChapter,Q.chapter);
 member(10).hp=0;Q.bag.unshift(2);caseCommand('bag');caseCommand('pick10');
 assert.equal(caseOptions()[0].off,true);caseCommand(0);page('bag');assert.equal(Q.bag.shift(),2);
 member(10).hp=70;last();
 pick('drill');caseCommand(0);players[0].hp=100;Q.fight.noHit=false;finish();
 assert.equal(member(4).hp,128);assert.equal(member(10).hp,70);next();
 pick('lead');next();member(10).hp=0;fight('bear');
 assert.equal(member(4).hp,166); // 18 基础、10 金杯、10 无伤，无章末全体恢复
 assert.equal(member(10).hp,0);
 Q.bag.unshift(2);caseCommand('bag');caseCommand('pick10');
 assert.equal(caseOptions()[0].off,false);Q.bag.shift();last();
 pick('ride');caseCommand(0);caseCommand(0);finish();next();
 pick('clinic');last();fight('wand');
 pick('rocket');assert.equal(arenaIndex(),1);caseCommand(0);assert.equal(arenaIndex(),1);finish();next();pick('lead');next();pick('warehouse');caseCommand(0);
 const p=players[0];p.action='punch';p.age=moveFor(p).wind;p.x=650;p.face=1;
 for(let i=0;i<10;i++){p.hit=false;hitCaseDevice()}
 assert.equal(Q.fight.device.hp,0);finish();page('reward');caseCommand(0);caseCommand(0);next();
 fight('star');pick('store');last();pick('ban');assert.equal(Q.node,'verify');caseCommand(0);finish();talk();
 assert.equal(Q.node,'ban');page('prep');caseCommand(0);finish();
 page('banChoice');caseCommand(0);next();page('hub');
 caseCommand(caseOptions().findIndex(o=>o.label===caseNodes.lead[0]));next();
 assert.equal(Q.relic.length,4);assert.equal(Q.proof.length,6);
 last();talk();caseCommand(0);caseCommand(0);phase='play';
 const boss=players[1],f=Q.fight;
 players[0].shield=0;boss.hp=575;f.fee=0;caseTick(step);assert.equal(boss.hp,575);
 const relic=Q.relic.pop();caseTick(step);assert.equal(boss.hp,605);Q.relic.push(relic);
 assert.equal(boss.cap,caseBossLife()-80);
 const hero=players[0];
 hero.x=300;hero.guard=true;hero.hp=200;
 f.cast={kind:'一票否决',width:175,x:hero.x,dir:-1,t:0};caseTick(step);
 assert.ok(hero.hp<200);const afterStamp=hero.hp;
 f.cast={kind:'一票否决',width:175,x:hero.x+180,dir:-1,t:0};caseTick(step);
 assert.equal(hero.hp,afterStamp);boss.stun=0;
 f.cast={kind:'层层加码',width:720,x:720,dir:-1,t:0,left:2};
 hero.y=100;caseTick(step);assert.equal(hero.hp,afterStamp);assert.equal(f.cast.left,1);
 const packet=JSON.parse(JSON.stringify(netSnap()));
 f.cast=null;netApply(packet,step);assert.equal(f.cast.kind,'层层加码');
 f.cast.t=0;hero.y=0;caseTick(step);assert.ok(hero.hp<afterStamp);assert.equal(f.cast,null);
 boss.stun=1;boss.ban=1;f.pressure=135;caseTick(step);assert.equal(boss.armor,0);
 boss.ban=0;caseTick(step);assert.ok(boss.armor>0);assert.equal(boss.stun,0);
 players[0].hp=0;checkDuelEnd();assert.equal(players[1],boss);
 assert.equal(boss.hp,605);assert.equal(players[0].role,1);
 finish();page('ending');assert.equal(caseSave().run.ending,'truth');
 assert.equal(Q.tier,0);
 caseCommand(0);page('cover');
 caseCommand(2);page('confirm');caseCommand(0);page('cover');
 assert.equal(caseSave().run.ending,'truth');
 const old=caseSave();delete old.run.tier;delete old.checkpoint.tier;
 save.set(caseSlot,JSON.stringify(old));caseCommand(0);page('ending');
 assert.equal(Q.tier,0);assert.deepEqual(caseEncounter('fish'),[10,135,0]);
 caseCommand(0);caseCommand(2);caseCommand(1);assert.equal(Q.tier,1);
 const legacy=caseSave();
 for(const state of [legacy.run,legacy.checkpoint]){delete state.tier;state.hard=true}
 save.set(caseSlot,JSON.stringify(legacy));
 exitCase();openCase();caseCommand(0);assert.equal(Q.tier,1);
 assert.equal(caseCheckpoint.tier,1);
 assert.deepEqual(caseEncounter('fish'),[10,150,1]);
 assert.deepEqual(caseEncounter('wand'),[3,200,2]);
 assert.deepEqual(caseEncounter('escape'),[2,75,1]);
 Q.proof=[0,1,2,3,4,5];Q.relic=[0,1,2,3];
 Q.node='boss';casePrep();startCaseFight();phase='play';
 assert.equal(players[1].cap,1020);assert.equal(Q.fight.level,2);
 Q.fight.pressure=100;Q.fight.fee=0;players[1].hp=950;caseTick(step);
 assert.equal(players[1].hp,950);assert.equal(Q.fight.reprieve,5);
 finish(0);caseCommand(0);assert.equal(Q.tier,1);
 exitCase();openCase();caseCommand(3);page('confirm');caseCommand(1);
 assert.equal(Q.tier,2);exitCase();openCase();caseCommand(0);
 assert.equal(Q.tier,2);assert.equal(caseCheckpoint.tier,2);
 for(const node in caseFoes){
  const [id,hp,level]=caseEncounter(node);
  assert.equal(level,node==='revive'?0:2);assert.ok(expertRules[id]);
  Q.tier=1;assert.equal(caseEncounter(node)[1],hp);Q.tier=2;
 }
 function duel(node){
  Q.node=node;casePrep();startCaseFight();phase='play';
  return players[1];
 }
 const fish=duel('fish');
 assert.equal(fish.power,35);fish.hp=80;startFeast(fish);
 const defender=players[0];defender.guard=true;defender.guardTime=1;
 strike(fish,defender,'kick',-1);assert.equal(fish.hp,140);
 defender.block=defender.guardTime=fish.mealDelay=0;
 strike(fish,defender,'kick',-1);assert.equal(fish.bowls,2);
 fish.mealDelay=0;defender.guardTime=1;Q.tier=1;
 strike(fish,defender,'kick',-1);assert.equal(fish.bowls,2);
 Q.tier=2;
 const bear=duel('bear');bear.bear=120;
 const ally=players[0];ally.bear=120;
 expertStrike(ally,bear,'kick',false,false,10);assert.equal(ally.bear,120);
 for(let i=0;i<5;i++)expertStrike(bear,players[0],'kick',false,false,10);
 assert.equal(bear.bear,480);
 const qin=duel('rocket');qin.rocket={x:700,t:4,dead:true};
 caseTick(step);assert.equal(rockets.length,0);qin.rocket.dead=false;
 caseTick(step);caseTick(step);assert.equal(rockets.length,1);
 const mirror=duel('verify'),hero4=players[0];
 hero4.form='human';hero4.shield=25;beginYaru(hero4);assert.equal(hero4.shield,55);
 hero4.shieldClock=1;stepForm(hero4);assert.equal(hero4.shield,55);
 for(const form of ['light','dark']){
  hero4.form=form;hero4.shield=10;beginYaru(hero4);assert.equal(hero4.shield,30);
 }
 mirror.form='human';beginYaru(mirror);assert.equal(mirror.shield,0);
 for(const tier of [0,1,2]){
  Q.tier=tier;
  const boss=duel('boss'),f=Q.fight,a=players[0];boss.hp=boss.cap*.65;
  f.cool=0;caseTick(step);assert.ok(f.barrier);
  f.cool=0;caseTick(step);assert.equal(f.cast.kind,'招商引资');
  assert.equal(f.cast.left,tier===2?3:2);
  const snapshot=JSON.parse(JSON.stringify(netSnap()));f.cast=null;netApply(snapshot,step);
  assert.equal(f.cast.kind,'招商引资');assert.equal(f.cast.total,tier===2?3:2);
  const t=f.cast.t;f.protect=.5;caseTick(step);assert.equal(f.cast.t,t);f.protect=0;
  const start=a.hp;a.x+=250;f.cast.t=0;caseTick(step);
  assert.equal(a.hp,start);assert.equal(f.cast.x,a.x);
  a.guard=true;a.guardTime=0;const shield=boss.shield;
  f.cast.t=0;caseTick(step);assert.ok(boss.shield<shield);assert.equal(a.hp,start);
  if(tier===2){a.guard=false;f.cast.t=0;caseTick(step);assert.ok(a.hp<start)}
  assert.equal(f.cast,null);assert.ok(boss.stun>0);
  boss.hp=boss.cap*.29;boss.stun=f.cool=0;caseTick(step);
  f.cool=0;caseTick(step);assert.equal(f.cast.kind,'招商引资');
 }
 const chief=duel('boss'),final=Q.fight;
 final.phase=2;players[0].y=100;
 final.cast={kind:'层层加码',width:720,x:720,dir:-1,t:0,left:1};
 caseTick(step);assert.equal(final.cast.kind,'一票否决');
 assert.equal(final.cast.x,players[0].x);assert.equal(final.cast.t,1.1);
 const prev=players[0].hp;players[0].x+=240;final.cast.t=0;
 caseTick(step);assert.equal(players[0].hp,prev);assert.ok(chief.stun>0);
 finish(0);caseCommand(0);assert.equal(Q.tier,2);
 exitCase();assert.equal(Q,null);assert.equal(arenaIndex(),1);
 console.log('Story route, three tiers, expert mechanics, retries, revival, relics, boss relay and save checks passed.');
}
vm.runInContext('('+campaignChecks.toString()+')()',context);
