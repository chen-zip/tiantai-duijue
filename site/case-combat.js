'use strict';
const caseBossLife=()=>(Q.tier?1100:900)+Math.max(0,living().length-3)*(Q.tier?170:125);
const earlyRecruit=node=>['fish','bear','wand'].includes(node);
// 前三场招募逐步升温，复活赛统一使用普通陪练。
function caseEncounter(node=Q.node){
 const [id,hp,level]=caseFoes[node];
 if(node==='revive')return [id,hp,level];
 let cap=hp;
 if(node==='boss')cap=caseBossLife()-(hasProof(2)?80:0);
 else if(earlyRecruit(node))cap=hp-(Q.tier?0:15);
 else if(Q.tier&&!['escape','tutor'].includes(node))cap=Math.round(hp*1.15);
 return [id,cap,Math.min(2,level+Q.tier)];
}
const caseTurn=()=>Q?.fight?.turn||0;
const fightKeys=i=>keys[i||caseTurn()];
const caseMax=p=>p.cap||MAX_HP;
function startCaseFight(){
 const [enemy,cap,level]=caseEncounter(),boss=Q.node==='boss';
 const line=boss?Q.order.slice():Q.order.slice(0,3);
 Q.page='fight';Q.rev++;Q.vote=null;
 Q.fight={boss,cap,level,line,used:[],assists:[],protect:0,aid:0,lock:0,resist:0,drink:0,
  turn:window.NETROLE&&!window.NETPEER?0:Q.turn||0,noHit:true,elapsed:0,phase:1,fee:10,remote:0,cool:1.2,pressure:0,reprieve:0,last:'',shields:[],guard:hasMember(5),
  device:Q.node==='warehouse'?{name:'碎纸机',x:735,hp:50,limit:35}:null};
 if(Q.node==='escape')Q.fight.before=cloneCase(member(4));
 picks=[line[0],enemy];bot=true;setup();sync();
}
function installCaseFighters(){
 const f=Q.fight,[p,b]=players;
 b.cap=f.cap;b.hp=b.trail=f.cap;b.boss=f.boss;
 if(f.boss){b.guardLimit=b.guardHP=200;b.specialSpent=true}
 if(Q.node==='wand')b.power=50;
 if(Q.tier===2&&!b.boss&&!b.claude&&!earlyRecruit(Q.node)&&Q.node!=='revive')b.power=70;
 if(Q.node==='escape')clock=15;
 if(Q.node==='tutor')clock=30;
 if(Q.node==='revive')member(p.role).hp=70;
 prepareHero(p);
}
function prepareHero(p){
 const f=Q.fight,m=member(p.role);
 p.cap=maxLife();p.hp=p.trail=m.hp;
 p.power=Math.min(powerCap(p),m.power+(Q.tutor&&f.boss?20:0));
 p.guardLimit=p.guardHP=hasBoost(2)?120:100;
 p.shield=m.shield+(hasBoost(7)?20:0);p.extra=m.extra;
 if(p.shield)p.shieldTicks=Math.round(20/step);
 m.shield=m.extra=0;
 if(p.role!==4)Q.solo=false;
 collect(f.used,p.role);
 if(f.boss&&p.yaru&&living().length===1&&f.line.length>1){
  p.hp=p.trail=Math.min(p.cap,p.hp+30);changePower(p,30);note(p,'全班的希望',2);
 }
}
function storeHero(){
 const p=players[0],m=member(p.role);
 m.hp=p.hp;m.power=Math.floor(p.power/2);
}
function caseReplace(){
 const f=Q.fight;
 storeHero();
 const backup=f.reserve;
 const id=backup?.id??f.line.find(n=>member(n).hp>0&&!f.used.includes(n));
 if(id==null)return false;
 picks[0]=id;names[0]=roster[id].name;
 const p=players[0]=fighter(0);
 prepareHero(p);
 if(backup){
  p.specialSpent=backup.spent;p.form=backup.form;p.revive=backup.revive;p.shieldClock=backup.shieldClock;
  f.reserve=null;
 }
 p.x=players[1].x>720?350:1090;p.face=p.x<players[1].x?1:-1;
 f.protect=1.5;shots=[];rockets=[];clearKeys();resetCpu();
 if(window.NETPEER)f.turn=1-f.turn;
 note(p,'替补上场 · 保护 1.5 秒',1.5);sync();window.netCase?.();return true;
}
function caseSettle(){
 const [a,b]=players,f=Q.fight;
 if(!a.hp&&b.hp&&clock>0&&caseReplace())return;
 storeHero();
 const passed=Q.node==='escape'?a.hp>0:Q.node==='tutor'?a.hp>0&&report[0].maxCombo>=3&&report[0].perfect>=2:
  Q.node==='rocket'?a.hp>0&&!b.hp:a.hp>0&&a.hp>b.hp;
 win=passed?0:1;score[win]=1;matchOver=true;finishRecord(win);
 phase='ko';counter=2.4;clearKeys();shots=[];rockets=[];stopVoice();stopBgm();stopUlt();stopHarryBgm();sound('ko');
 f.summary='造成 '+Math.round(report[0].damage)+' 伤害 · 最高 '+report[0].maxCombo+' 连击 · 完美格挡 '+report[0].perfect+' 次';
}
function caseResult(){
 Q.summary=Q.fight.summary;
 if(Q.node==='escape')finishEscape(win===0);
 else if(win===0)caseWin();else caseDefeat();
 casePush();
}
function caseScale(p,amount,mult){
 const [a,b]=players;
 if(!p.i){
  if(Q.fight.protect>0)return 0;
  return amount*mult*(hasRelic(0)?.85:1)*(b.boss&&hasProof(4)?.9:1)*(b.boss?[0,1.15,1.3,1.5][Q.fight.phase]:1);
 }
 const plus=(hasRelic(1)?.15:0)+(hasBoost(1)?.08:0)+(hasBoost(4)&&a.hp<.3*a.cap?.25:0)
  +(hasBoost(8)&&living().length===1?.35:0)+(a.extra||0);
 return amount*(mult+plus)*(b.shield&&hasRelic(1)?1.3:1);
}
function caseHit(p,damage){
 if(!p.i&&damage>0)Q.fight.noHit=false;
 if(!p.i&&!p.hp&&hasBoost(10)&&!Q.usedLife){
  Q.usedLife=true;p.hp=40;note(p,'逆天改命',1);
 }
 if(p.boss&&damage>0&&!Q.fight.reprieve)Q.fight.pressure+=damage;
 if(p.boss&&Q.fight.barrier&&!p.shield){
  Q.fight.barrier=false;p.armor=0;p.stun=1.5;Q.fight.pressure=0;Q.fight.reprieve=2;note(p,'金钱护盾击破',1.5);
 }
}
function caseControl(b,seconds){
 if(b.ban||b.freeze||Q.fight.resist>0)return false;
 b.freeze=seconds;b.action=null;b.guard=false;b.buffer='';b.inputs.length=0;
 Q.fight.resist=seconds+2;return true;
}
const caseShortcuts={KeyU:'aid',KeyI:'lock',KeyO:'eat',KeyY:'throw',KeyH:'pass',KeyB:'swap'};
function caseSkill(action,source=0){
 if(!window.NETROLE)source=caseTurn();
 if(!Q?.fight||phase!=='play'||paused||viewing()||players.some(p=>p.cast)||freeze>0)return;
 if(window.NETROLE==='guest'){window.netChoose?.('skill',action);return}
 const f=Q.fight,[p,b]=players;
 if(['escape','revive'].includes(Q.node)&&action!=='pass')return;
 if(!p.hp||!b.hp)return;
 if(action==='pass'){
  if(source!==f.turn||window.NETROLE==='host'&&!window.NETPEER)return;
  f.turn=1-f.turn;clearKeys();note(p,'交给 '+(f.turn+1)+'P',1);
 }else if(action==='swap'){
  if(source!==f.turn||f.boss||f.swap||p.stun||p.ban||p.pin||p.dash||p.y||p.action||p.freeze)return;
  if(!caseReplace())return;
  f.swap=true;
  // 主动换下保留存活者，替补阵亡后仍可回场，但不刷新必杀。
  f.reserve={id:p.role,spent:p.specialSpent,form:p.form,revive:p.revive,shieldClock:p.shieldClock};
 }else if(action==='lock'){
  if(!hasRelic(3)||f.lock||!caseControl(b,1.5))return;
  f.lock=30;note(b,'挂坠盒 · 禁锢',1.5);
 }else if(action==='aid'){
  const id=f.line.find(n=>n!==p.role&&member(n).hp>0&&!f.assists.includes(n));
  if(id==null||f.aid)return;
  if(id===10)p.hp=Math.min(p.cap,p.hp+35);
  else if(id===4||id===5){p.shield+=25;p.shieldTicks=1200}
  else if(id===11){if(!caseControl(b,.8))return}
  else if(id===1)f.protect=1.2;
  else if(id===7)p.x=clamp(p.x-p.face*300,120,1320);
  else takeDamage(b,id===6?22:15);
  f.assists.push(id);f.aid=8;note(p,roster[id].name+' 援助',1);
 }else if(action==='eat'||action==='throw'){
  const i=action==='throw'?Q.bag.indexOf(1):0;
  if(i<0||!Q.bag.length||f.food)return;
  const id=Q.bag.splice(i,1)[0];f.food=3;f.usedFood=id;f.thrown=action==='throw';
  if(action==='throw'){
   takeDamage(b,25);b.stun=Math.max(b.stun,.5);note(b,'硬菜！',.8);
   if(!b.hp){collect(Q.medals,'物理意义上的硬菜');f.chicken=true}
  }else{
   const tmp={id:p.role,hp:p.hp,power:p.power,shield:p.shield,extra:p.extra};
   eatCase(tmp,id);p.hp=tmp.hp;p.power=tmp.power;p.shield=tmp.shield;p.extra=tmp.extra;
   if(id===1)p.shieldTicks=1200;
   if(id===2)f.drink=15;
   note(p,foods[id][0],.9);
  }
 }else return;
 sound('full');
 if(!b.hp)checkDuelEnd();
}
function hitCaseDevice(){
 const f=Q.fight,d=f.device,p=players[0],m=moveFor(p);
 if(!d||d.hp<=0||!p.action||p.hit||!isNormal(p.action)||p.age<m.wind||p.age>m.end)return;
 const dx=(d.x-p.x)*p.face;
 if(dx< -45||dx>reachFor(p,p.action)+50)return;
 p.hit=true;d.hp=Math.max(0,d.hp-m.damage*(hasMember(6)?2:1)*(hasRelic(1)?1.3:1));
 impact('hook',d.x,ground-105,p.face,m.damage,gold);
 if(!d.hp){
  note(p,d.name+'已摧毁',1);
  if(d.name==='保险柜'){players[1].stun=3;f.cool=3}
 }
}
// 与 roster 下标对应。极限只强化敌方，队员入队后仍用原版能力。
const expertRules=[
 '狂暴时打中普通格挡可续时。完美格挡或拉开距离，最多续 3 秒。',
 '黑熊每次直接命中延长 1 秒，最多 3 秒。挡住攻击，等变身结束。',
 '能量球直击返还 40 能量。跳过或格挡，别让奶龙连发。',
 '魔法弹直击会让出招减速 1.5 秒。先挡弹，再近身。',
 '镜像完美格挡可获得 20 盾。错开出拳节奏，避免连续抢攻。',
 '光罩内直接命中会补充 15 盾。防住近身攻击，等光罩消退。',
 '发射器第 4 秒加射一枚追踪弹。优先拆掉发射器。',
 '冲撞直击后获得 35 盾。起跳或格挡，阻止充能。',
 '二阶段起双震后追加落印。君乐宝战队空降三轮，逐次横移或完美格挡。',
 '星链脉冲末段直击补充 25 盾。挡住最后一发。',
 '干饭时勾拳、踢击和空袭打中普通格挡也能回血。完美格挡或退开。',
 '近战打中普通格挡也能累积违规。变换距离，别一直防守。'
];
function expertStrike(p,o,m,guard,perfect,damage){
 const f=Q.fight;
 if(!p.hp||!o.hp||f.protect)return;
 function shield(b,n){
  b.shield=Math.min(80,b.shield+n);b.shieldTicks=Math.max(b.shieldTicks,480);
  note(b,'护盾充能',.7);
 }
 if(!p.i){
  if(o.yaru&&perfect)shield(o,20);
  return;
 }
 if(perfect)return;
 if(guard){
  if(p.fish&&['hook','kick','air'].includes(m))eatRice(p);
  if(p.claude&&isNormal(m))addViolation(p,10);
 }
 if((p.rage&&guard||p.bear&&!guard&&damage>0)&&(f.extended||0)<3){
  f.extended=(f.extended||0)+1;
  if(p.rage)p.rage+=120;else p.bear+=120;
  note(p,'变身延长 1 秒',.65);
 }
 if(guard||!damage)return;
 if(p.dragon&&m==='wave')changePower(p,40);
 if(p.fan&&m==='bolt'){o.slow=Math.max(o.slow,1.5);note(o,'出招减速',.8)}
 if(p.harry&&p.dome)shield(p,15);
 if(p.rider&&m==='ram')shield(p,35);
 if(p.bao&&m==='pulseEnd')shield(p,25);
}
// 每波锁定一次位置，预警期间不追踪。换人、禁锢时与其他首领技能一起暂停。
function sponsorWave(f,a,b,left=Q.tier===2?3:2){
 const duration=[1.55,1.3,1.12][Q.tier],width=[160,185,205][Q.tier];
 f.cast={kind:'招商引资',x:a.x,width,dir:sign(a.x-b.x)||1,left,total:Q.tier===2?3:2,t:duration,duration};
 b.armor=Math.max(b.armor,Math.ceil(duration/step));
 b.guard=false;b.dx=b.speed=0;sound('charge');
}
function caseTick(dt){
 const f=Q.fight,[a,b]=players;
 for(const k of ['protect','aid','lock','resist','drink','remote','food','cool','reprieve'])if(f[k])f[k]=Math.max(0,f[k]-dt);
 f.elapsed+=dt;
 if(!a.hp||!b.hp)return;
 if(f.barrier&&b.shieldTicks===1)f.barrier=false;
 const d=f.device;
 if(d&&d.hp>0){
  d.limit-=dt;
  if(d.limit<=0){
   if(d.name==='保险柜'){b.hp=Math.min(b.cap,b.hp+150);note(b,'销毁成功 +150',1)}
   f.device=null;
  }else if(d.name==='缝纫机'&&(d.pulse-=dt)<=0){
   if(a.y<70&&!a.guard&&!f.protect){takeDamage(a,8);a.stun=.38}
   d.pulse=2;
  }
 }
 if(Q.tier===2&&b.rocket&&!b.rocket.dead&&b.rocket.t>=4&&!f.salvo){
  f.salvo=true;fireBigMissile(b);note(b,'追加追踪弹',.8);
 }
 if(!b.boss)return;
 f.pressure=Math.max(0,f.pressure-22*dt);
 if(f.burst&&(f.burst.t-=dt)<=0)f.burst=null;
 if(Q.relic.length<4&&(f.fee-=dt)<=0&&!f.protect){
  f.fee=10;const amount=takeDamage(a,20);
  if(amount)b.hp=Math.min(b.cap,b.hp+30);
  note(b,'强制收费',1);note(a,'扣款 '+Math.ceil(amount),1);
 }
 const fraction=b.hp/b.cap;
 f.phase=Math.max(f.phase,fraction<=.3?3:fraction<=.7?2:1);
 if(b.freeze||b.ban||b.broken||f.protect)return;
 // 连续压制触发短霸体，破防、禁锢和封号期间不能反击。
 if(f.pressure>=(Q.tier?90:120)&&!f.reprieve){
  f.pressure=0;f.reprieve=Q.tier?5:7;
  b.armor=Math.round(1.05/step);b.stun=0;b.dx=0;
  f.cool=0;note(b,'拍板反击 · 霸体',1);
 }
 if(b.stun)return;
 if(f.cast){
  const s=f.cast;s.t-=dt;if(s.t>0)return;
  f.cast=null;f.cool=[0,2.1,1.7,1.25][f.phase]*(Q.tier?.75:1);
  f.burst={kind:s.kind,x:s.x,width:s.width,t:.38};
  const inLane=Math.abs(a.x-s.x)<s.width;
  if(s.kind==='招商引资'){
   if(inLane){
    if(a.guard&&a.guardTime<GUARD.perfectWindow){
     takeDamage(b,30);note(b,'完美格挡 · 撤资',.8);
    }else{
     takeDamage(a,a.guard?8:28,a.guard);
     if(!a.guard)a.stun=.2;
    }
   }
   if(s.left>1&&b.hp>0&&a.hp>0)sponsorWave(f,a,b,s.left-1);
   else{b.armor=0;b.stun=Math.max(b.stun,.85)}
  }else if(s.kind==='一票否决'){
   if(inLane){
    takeDamage(a,34);a.stun=.32;a.dx=sign(a.x-s.x)*470;
   }else b.stun=.55;
  }else if(s.kind==='层层加码'){
   if(a.y<75&&!a.dash){takeDamage(a,24);a.vy=445;a.stun=.25}
   if(--s.left>0){s.t=s.duration=.98;f.cast=s}
   else if(Q.tier===2&&f.phase>=2){
    // 落点在第二波结束时锁定，留出完整横移预警。
    f.cast={kind:'一票否决',dir:s.dir,x:a.x,width:175,t:1.1,duration:1.1};
    b.armor=Math.max(b.armor,Math.ceil(1.1/step));
    f.last='一票否决';f.remote=3.4;
   }else b.stun=.6;
  }else if(s.kind==='销毁账本'){
   f.device={x:720,name:'保险柜',hp:100,limit:8};f.cool=8;
  }else if(s.kind==='自愿购买'){
   const hit=a.y<95&&inLane;
   b.x=clamp(s.x+s.dir*(s.width-70),116,W-116);
   if(hit){takeDamage(a,28);a.dx=s.dir*640;a.stun=.38}
   else b.stun=1;
  }else if(s.kind==='统一征订'){
   if(inLane)takeDamage(a,a.guard?6:12,a.guard);
   if(--s.left>0){s.t=s.duration=.85;s.x=clamp(a.x,180,1260);f.cast=s}else b.stun=.65;
  }else if(s.kind==='缝纫机乐队'){
   f.device={x:720,name:'缝纫机',hp:60,limit:11,pulse:2};
  }else if(s.kind==='一点心意'){
   if(f.guard){f.guard=false;note(a,'护卫挡下金条',1)}
   else if(a.y<110&&inLane){
    if(a.guard&&a.guardTime<GUARD.perfectWindow){takeDamage(b,25);note(b,'金条退回',1)}
    else takeDamage(a,a.guard?9:18,a.guard);
   }
  }
  impact('special',s.x,ground-90,s.dir,0,gold);return;
 }
 if(f.cool>0||b.action||b.block)return;
 if(!f.shields.includes(f.phase)){
  f.shields.push(f.phase);b.shield=75+20*f.phase-(hasProof(0)?30:0);b.shieldTicks=960;f.barrier=true;f.cool=.75;
  note(b,'金钱护体',1);return;
 }
 if(f.phase>=2&&f.sponsored!==f.phase){
  f.sponsored=f.phase;
  sponsorWave(f,a,b);return;
 }
 let kind;
 if(fraction<=.25&&!f.final){
  f.final=true;
  if(hasProof(5)){note(b,'原件已备份！',2);b.stun=3;return}
  kind='销毁账本';
 }else{
  const pool=['自愿购买','一点心意','一票否决'];
  if(f.phase>=2)pool.push('统一征订','缝纫机乐队','层层加码');
  if(Q.tier&&f.phase===1)pool.push('层层加码');
  if(f.device?.hp>0)pool.splice(pool.indexOf('缝纫机乐队'),1);
  const choices=pool.filter(k=>k!==f.last&&(!f.remote||k==='自愿购买')&&(!f.until?.[k]||f.until[k]<=f.elapsed));
  if(!choices.length)return;
  kind=choices.includes('一票否决')&&a.guard?'一票否决':sampleCase(choices);
 }
 const dir=sign(a.x-b.x)||1,charge=kind==='自愿购买',w=hasProof(3)?205:255;
 const wave=kind==='层层加码',stamp=kind==='一票否决';
 const duration=charge?.72:stamp?.9:kind==='一点心意'?.58:wave?1.1:1;
 f.cast={kind,dir,x:wave?W/2:charge?b.x+dir*w:a.x,width:wave?W/2:charge?w:stamp?175:160,
  t:duration,duration,left:wave?2:hasProof(1)?3:4};
 if(stamp||wave)b.armor=Math.max(b.armor,Math.ceil(duration/step));
 f.last=kind;if(!charge)f.remote=Q.tier?3.4:4.5;
 f.until??={};f.until[kind]=f.elapsed+({'自愿购买':7,'一点心意':7,'统一征订':18,'缝纫机乐队':21,'一票否决':10,'层层加码':15}[kind]||60)*(Q.tier?.75:1);
 b.guard=false;b.dx=b.speed=0;sound('charge');
}

function caseSnapshot(){
 const {turn,phase,fee,device,cast,aid,assists,lock,food,protect,swap,resist}=Q.fight;
 return {burst:Q.fight.burst||null,turn,phase,fee,device,cast,aid,assists,lock,food,protect,swap,resist,usedFood:Q.fight.usedFood,thrown:Q.fight.thrown,bag:Q.bag,health:Q.team.map(m=>m.hp)};
}
