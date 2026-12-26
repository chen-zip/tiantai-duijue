'use strict';
const towerCooldown=[6,12,2,6,8,8,12,6,8,5,10,0];
const towerWarnings=['怒吼 · 离开红区','震地 · 跳起躲避','抢饭 · 靠近阻止回血','双发追踪 · 起跳或防守','魔法弹幕 · 防守','区域封禁 · 离开红区','星链反击 · 停止攻击','连续冲撞 · 起跳','形态轮转 · 注意攻防','招商引资 · 君乐宝战队来袭'];
function installTower(){
 const t=tower,n=t.node,f=t.floor,growth=Math.floor((f-1)/5);
 clock=n.rule===1?30:90;
 for(const p of players){
  const cpu=!!p.i,c=id=>cpu?0:towerCount(id),has=id=>cpu&&n.traits.includes(id);
  const cap=cpu?n.hp:t.max;
  Object.assign(p,{tower:true,cap,chief:cpu&&n.boss,elite:cpu&&n.elite,
   cost:p.claude?50:100-25*c('rapid'),power:cpu?(p.claude?0:30):t.energy,
   limit:n.rule===2?0:cpu?towerLimit(f):Infinity,specialSpent:n.rule===2,
   attack:cpu?(f<=10?.75:f<=20?.95:Math.min(1.6,1+.05*Math.floor((f-1)/10))):1+growth*.07+c('atk')*.08+c('king')*.15+c('power')*.1,
   defense:1-c('armor')*.06,mobility:has('fast')?1.18:1+c('speed')*.06,
   extraReach:c('reach')*10,parryBonus:c('parry')*.025,smash:1+c('smash')*.3,
   shield:cpu?0:t.shield+50*c('shield'),signature:c('signature'),passive:1.5+c('battery')*.5,
   charge:(1+c('charge')*.15)*(has('energy')?1.3:1)*(n.rule===3?1.6:1),
   cooldown:towerCooldown[p.role]*Math.max(.5,1-.12*c('bell')-.2*c('rapid')),
   healRate:1+c('heal')*.15,steal:has('vamp')?.06:c('drain')*.04,
   cd:0,casts:0,hurt:0,parries:0,best:0,elapsed:0,quiet:0,rests:n.boss?4:2,rest:0,
   stolen:0,bearHeal:0,healed:0,detain:0,pins:0,reflect:0,nextSkill:12,warning:0,volley:0,shotDelay:0});
  p.hp=p.trail=cpu?cap:t.hp;
  p.guardHP=p.guardLimit=cpu?(n.boss?155:100)+(has('hard')?55:0):100+3*growth+15*c('guard');
 }
}
function towerActive(p){
 return buffed(p)||p.sew||p.rocket||p.cuffed||p.action==='wave';
}
function towerPower(p,amount,passive=false){
 if(p.specialSpent||p.claude||p.power>=p.cost)return;
 if(towerActive(p)&&(p.i||!towerCount('perpetual')))amount*=passive?0:.5;
 if(!amount)return;
 p.power=Math.min(p.cost,p.power+amount);
 if(p.power===p.cost&&!p.i)sound('full');
}
function towerCast(p){
 p.specialSpent=++p.casts>=p.limit;
 p.power=p.i||p.claude?0:15*towerCount('refund');
 p.cd=p.cooldown;p.pins=0;
 if(p.dragon&&p.signature){p.volley=1;p.shotDelay=.55}
 if(p.pig){p.sewTime=12;if(p.signature)p.volley=3}
}
function towerHeal(p,amount){
 if(!p.hp||tower.sudden)return;
 // 首领和高层回血角色不能借助无限必杀无限续命。
 const budget=p.i?p.cap*.25-p.healed:Infinity;
 const gain=Math.max(0,Math.min(p.cap-p.hp,budget,Math.round(amount*p.healRate*10)/10));
 if(gain){p.hp+=gain;p.healed+=gain;p.trail=Math.max(p.trail,p.hp);p.healValue=Math.round(gain);p.healPop=68}
}
function towerRaw(p,o,m,base){
 if(m==='wave')return 45;
 if(m==='ram')return p.dash?.returning?50:100;
 if(m==='pulse')return 19;
 if(m==='pulseEnd')return 32;
 if(m==='bolt'&&p.signature&&o.hp<o.cap*.25)return base*2;
 if(p.pig&&isNormal(m))return base*.75;
 return base;
}
function towerDamage(p,amount){
 const a=players[1-p.i];
 let scale=a.attack*(a.form==='dark'?2:a.form==='light'?1.2:1)*p.defense;
 if(p.form==='dark')scale*=1.25;
 if(p.cuffed)scale*=.5;
 if(a.i&&tower.node.traits.includes('rage')&&a.hp<a.cap*.35)scale*=1.25;
 if(!a.i&&towerCount('combo'))scale*=1+Math.min(.4,a.casts*.08);
 if(tower.node.rule===4)scale*=1.35;
 return Math.round(amount*scale*10)/10;
}
function towerHit(p,damage){
 p.hurt+=damage;p.quiet=p.rest=0;
 if(!p.hp){
  if(p.i&&tower.node.traits.includes('last')&&!p.savedLast){p.savedLast=true;p.hp=Math.ceil(p.cap*.1)}
  if(!p.i&&towerCount('revive')&&!tower.used){tower.used=true;p.hp=Math.ceil(p.cap*.5)}
  if(p.hp){p.armor=120;note(p,'逆天改命',1)}
 }
}
function towerStrike(p,o,m,guard,perfect,damage,kind){
 const normal=isNormal(m);
 if(normal)towerPower(p,(guard?3:8)*p.charge);
 if(kind==='break')towerPower(p,10);
 towerPower(o,guard?(perfect?12:4):Math.min(15,damage*.5));
 if(perfect){
  o.parries++;
  if(!o.i&&o.parries<=10)towerHeal(o,o.cap*.01);
 }
 p.best=Math.max(p.best,p.combo);
 if(normal&&!guard&&damage){
  if(p.steal&&p.stolen<p.cap*.15){
   const heal=Math.min(p.cap*.15-p.stolen,damage*p.steal);
   p.stolen+=heal;towerHeal(p,heal);
  }
  if(p.signature&&p.bear&&p.bearHeal<40){p.bearHeal+=4;towerHeal(p,4)}
  if(o.reflect>0)takeDamage(p,5);
 }
}
function towerTick(dt){
 for(const p of players){
  p.elapsed+=dt;p.quiet+=dt;
  if(p.sew&&(p.sewTime-=dt)<=0)p.sew=null;
  if(p.cuffed&&(p.detain-=dt)<=0){p.cuffed=false;note(p,'解除拘留')}
  if(!towerActive(p))p.cd=Math.max(0,p.cd-dt);
  towerPower(p,p.passive*dt,true);
  if(!p.i&&!tower.sudden){
   if(!p.rest&&p.rests&&p.hp<p.cap*.7&&p.quiet>=6){p.rest=480;p.rests--;note(p,'课间休息',1)}
   if(p.rest&&--p.rest%120===0){towerHeal(p,p.cap*.02);if(!p.rest)p.quiet=0}
  }
  if(p.volley&&(p.shotDelay-=dt)<=0){
   p.volley--;p.shotDelay=.38;
   const d=sign(players[1-p.i].x-p.x)||p.face;
   const shot={i:p.i,d,x:p.x+d*90,y:ground-145,bolt:true};
   if(p.pig){
    shot.carton=p.nextCarton??0;
    p.nextCarton=(shot.carton+1)%4;
   }
   shots.push(shot);
  }
 }
 if(tower.node.boss)towerBoss(dt);
}
// 场地技有独立预警和间隔，不消耗角色必杀次数。
function towerBoss(dt){
 const [a,b]=players;
 b.reflect=Math.max(0,b.reflect-dt);
 if(b.warning>0){
  b.warning=Math.max(0,b.warning-dt);
  if(b.warning)return;
  const inside=Math.abs(a.x-b.zone)<175;
  switch(b.role){
   case 0:if(inside)takeDamage(a,a.guard?8:22);break;
   case 1:if(a.y<50)takeDamage(a,20);break;
   case 10:if(Math.abs(a.x-b.x)>290)towerHeal(b,b.cap*.035);else towerHeal(a,15);break;
   case 6:for(const vx of [-300,300])rockets.push({owner:1,x:b.x,y:ground-200,vx,vy:-190,kind:'missile',big:true,t:0,ttl:3});break;
   case 3:b.volley=5;break;
   case 11:if(inside&&!a.dash){a.ban=120;a.pending=false;a.action=null;a.inputs=[]};break;
   case 9:b.reflect=3;note(b,'反击 3 秒',3);break;
   case 7:if(!b.dash&&!b.pin&&!b.ban){b.face=sign(a.x-b.x)||1;mount(b)}break;
   case 4:b.form=({light:'dark',dark:'human',human:'light'})[b.form]||'light';beginYaru(b);break;
   case 8:b.volley=6;break;
  }
  b.nextSkill=b.hp>b.cap*.5?13:9;
 }else if((b.nextSkill-=dt)<=0){b.warning=1.6;b.zone=a.x}
}
