'use strict';
function guardStep(p,dt){
 if(p.broken>0){
  p.broken=Math.max(0,p.broken-dt);
  if(p.broken<1e-8){
   p.broken=0;p.guardHP=(p.guardLimit||GUARD.max);p.guardDelay=0;
   if(p.stun<=dt+1e-8)p.stun=0;
  }
 }else if(p.guardDelay>0)p.guardDelay=Math.max(0,p.guardDelay-dt);
 else p.guardHP=Math.min((p.guardLimit||GUARD.max),p.guardHP+GUARD.regen*dt);
}
function takeDamage(p,amount,guarded=false,execute=false){
 const attacker=players[1-p.i];
 const scaled=p.tower?towerDamage(p,amount):Q?.fight?caseScale(p,amount,(attacker.form==='dark'?3:1)*(p.form==='dark'?1.5:1)):amount*(attacker.form==='dark'?3:1)*(p.form==='dark'?1.5:1);
 const remaining=absorbShield(p,scaled);
 const infinite=training&&practice.life;
 const slay=execute&&!p.bear&&p.hp>0&&attacker.form==='light';
 const incoming=slay?Math.max(remaining,p.hp):remaining;
 const save=p.revive&&p.hp>0&&incoming>=p.hp&&!infinite;
 const floor=p.bear||save?1:0;
 const damage=infinite&&!p.bear?incoming:Math.min(incoming,Math.max(0,p.hp-floor));
 p.hp=save?1:Math.max(infinite?1:0,p.hp-damage);
 if(save){
  p.revive=false;if(p.tower)p.saved=true;
  sparks(p.x,ground-p.y-150,forms.dark.color,24,'ring',p.face);
  note(p,'瓦碎 · 留命',.85);
 }else if(slay&&!infinite){
  sparks(p.x,ground-p.y-150,forms.light.color,30,'ring',attacker.face);
  note(attacker,'斩杀',.65);
 }else if(incoming>damage&&p.bear>0)note(p,'保留 1 血',.4);
 if(p.tower&&damage)towerHit(p,damage);
 if(Q?.fight)caseHit(p,damage);
 if(report)report[1-p.i].damage+=damage;
 if(training)practiceDamage(p,damage,guarded);
 return damage;
}
function fighter(i){
 const role=picks[i];
 return {i,role,bao:role===BAO,skin:baoSkin[i],pulses:0,shield:0,shieldTicks:0,wang:role===0,lu:role===1,dragon:role===2,fan:role===3,yaru:role===4,harry:role===5,qin:role===6,cuffed:false,rocket:null,dash:null,rider:role===7,arr:null,pig:role===8,sew:null,pin:0,dot:0,barCd:0,drainT:Math.round(10/step),gid:role===8?6:(role===7?5:(role===6?4:(role===5?3:(role===4?2:(role===2?1:0))))),freeze:0,slow:0,form:null,revive:false,shieldClock:0,dome:0,
  cry:-1,bear:0,cast:0,ride:0,rage:0,armor:0,pending:false,specialSpent:false,
  x:i?1040:400,y:0,face:i?-1:1,dx:0,vy:0,walk:0,speed:0,hp:MAX_HP,trail:MAX_HP,...duoState(role),
  stun:0,block:0,guard:false,guardTime:0,flash:0,action:null,age:0,buffer:'',life:0,land:0,
  guardHP:GUARD.max,guardDelay:0,broken:0,domeTouch:false,hitAt:-1,
  route:'',confirm:false,riposte:0,protect:0,launched:false,inputs:[],
  normalHits:0,normalDamage:0,comboDamage:0,combo:0,link:0,note:'',noteT:0};
}
function note(p,s,t=.5){p.note=s;p.noteT=t}
function changePower(p,by){
 if(p.specialSpent||p.claude||p.tower)return;
 if(Q&&!p.i)by*=1+(hasRelic(2)?.1:0)+(hasBoost(5)?.25:0)+(Q.tutor?.15:0);
 if(p.power<100&&p.power+by>=100){sound('full');note(p,'能量已满',.7)}
 p.power=clamp(p.power+by,0,100);
}
function advance(p,o,dt){
 guardStep(p,dt);
 const cpu=bot&&p.i===1;
 const down=k=>cpu?aiKeys.includes(k):held.has(fightKeys(p.i)[k]);
 const tap=k=>cpu?aiTap.includes(k):pressed.has(fightKeys(p.i)[k]);
 const direction=Number(down(1))-Number(down(0));
 for(const k of ['stun','block','flash','life','land','protect','riposte','link','noteT','freeze','slow'])p[k]=Math.max(0,p[k]-dt);
 p.trail=Math.max(p.hp,p.trail-MAX_HP*.20*dt);
 changePower(p,2.25*dt);
 if(p.dash){motorMove(p,dt);return}
 if(!p.link&&p.combo)endChain(p);
 if(!p.life&&p.buffer){p.buffer='';p.inputs.length=0}
 if(!p.action&&p.stun<=0&&p.block<=0&&p.freeze<=0)p.face=sign(o.x-p.x)||p.face;
 if(p.action){
  p.age+=dt*(p.bear>0?LU.speed:1)*(p.slow>0?.7:1)*(p.dome>0?DOME.speed:1);
  if(p.age>=moveFor(p).total){p.action=null;p.age=0}
 }
 const locked=p.ban||p.stamp||p.tower&&(p.cuffed||p.pin);
 if((tap(4)||tap(5))&&!p.cuffed&&!p.broken&&!locked){
  p.buffer=tap(5)?'kick':'punch';p.life=.18;
 }else if(!p.buffer&&p.inputs.length){
  p.buffer=p.inputs.shift();p.life=.18;
 }
 if(p.action==='kick'&&p.route==='JJK'&&p.confirm&&tap(2)&&!p.y&&!p.stun&&!p.freeze&&!p.broken){
  p.action=null;p.vy=805;p.land=0;dust(p);sound('jump');
 }
 const free=!p.action&&!p.stun&&!p.block&&!p.freeze&&!p.broken&&!locked;
 p.guard=(free&&down(3)&&p.y===0&&p.vy===0)||p.block>0;
 p.guardTime=p.guard?p.guardTime+dt:0;
 if(free&&!p.guard&&tap(2)&&p.y===0&&p.vy===0){
  p.vy=1025;p.land=0;dust(p);sound('jump')
 }
 const cancel=p.confirm&&!p.stun&&!p.freeze&&!p.broken&&(
  (p.action==='punch'&&p.route==='J'&&p.age>=.15)||
  (p.action==='hook'&&p.route==='JJ'&&p.age>=.18));
 const counter=free&&p.guard&&p.riposte>0&&p.buffer==='punch'&&!p.ride;
 if(p.buffer&&(counter||((free||cancel)&&!p.guard))){
  let m=p.buffer;p.buffer='';p.life=0;
  let route='';
  if(counter){route='counter';m='hook';p.guard=false;p.guardTime=0}
  else if(p.ride)m=m==='punch'?'bolt':'sweep';
 else if(p.y>0||p.vy>0){p.airInput=m;m='air'}
  else if(cancel){
   route=p.route+(m==='punch'?'J':'K');
   if(m==='punch')m='hook';
  }else if(m==='punch')route='J';
  if(report&&basicMoves.has(m))report[p.i].attempts++;
  p.route=route;p.action=m;p.hit=p.confirm=false;p.age=p.riposte=0;
  if(p.sew&&(m==='punch'||m==='kick'||m==='hook'))sewCharge(p);
  if(m==='bolt')tone(530,740,.09,.10,'triangle');
  else{
   const leg=m==='kick'||m==='air'||m==='sweep';
   sound(leg?'swish':'jab');
   if(p.rage)tone(2800,155,.31,.34,'noise');
   if(!p.y)p.dx=p.face*(leg?225:310)
  }
 }
 if(p.action==='bolt'&&!p.hit&&p.age>=moves.bolt.wind)fireBolt(p);
 if(p.bao&&p.action==='wave')emitPulse(p);
 else if(p.action==='wave'&&p.age>=moves.wave.wind&&!p.hit){
  p.hit=true;shots.push({x:p.x+129*p.face,i:p.i,d:p.face,y:ground-178});p.dx=-p.face*248;
  sound('wave')
 }
 let target=direction*(p.y>0?445:410);
 if(p.tower)target*=p.mobility;
 if(Q&&!p.i)target*=1+(hasBoost(9)?.1:0)+(Q.fight.drink?.15:0);
 if(locked||p.guard||p.stun||p.broken||p.freeze>0||(p.action&&p.y===0))target=0;
 p.speed+=(target-p.speed)*Math.min(1,dt*(p.y?7:24));
 if(Math.abs(p.speed)<1)p.speed=0;
 p.walk+=Math.abs(p.speed)*dt/220;
 p.x+=(p.speed+p.dx)*dt;p.dx*=Math.exp(-6.7*dt);
 if(p.y>0||p.vy!==0){
  p.vy-=2300*dt;p.y+=p.vy*dt;
  if(p.y<=0){p.y=p.vy=0;p.launched=false;p.land=.088;dust(p);if(p.action==='air')p.action=null}
 }
 p.x=clamp(p.x,116,W-116);
}
function strike(p,o,m,d,shotY){
 const normal=isNormal(m),route=normal?p.route:'';
 if(normal&&o.protect>0)return;
 const a=moveFor(p,m),pulse=m==='pulse'||m==='pulseEnd',heavy=m==='wave'||m==='pulseEnd',bolt=m==='bolt'||m==='pulse',guard=o.guard&&o.face===-d,perfect=guard&&o.guardTime<GUARD.perfectWindow+(o.parryBonus||0)&&!o.block;
 const pigMelee=p.pig&&!p.boss&&m!=='bar'&&m!=='ram'&&m!=='rocket'&&m!=='missile';
 const raw=p.tower?towerRaw(p,o,m,a.damage):pigMelee?(p.sew?0:3):a.damage;
 const fire=p.rage>0&&!heavy&&!bolt;
 const full=raw*(fire?RAGE.damage:1);
 // 普通格挡统一把伤害降到原来的一半；完美格挡仍然零伤害。
 const incoming=guard?(perfect?0:full*.5):normal&&p.normalHits>=3?Math.round(full*.8):full;
 const damage=takeDamage(o,incoming,guard);
 const unstoppable=o.armor||o.dash;
 let kind=normal?m:heavy||['ram','missile','sweep'].includes(m)?'special':'hit';
 if(!unstoppable){
  o.dx=d*(guard&&m==='sweep'?moves.kick.push:a.push)*(guard?.44:1);o.speed=0;
 }
 if(guard){
  endChain(p);
  kind=perfect?'parry':'block';
  o.block=perfect?.065:.15;o.riposte=.32;changePower(o,perfect?18:7);
  note(o,perfect?'完美格挡':'格挡',.38);
  if(perfect){
   // 完美格挡不耗槽，并把这一招原本伤害的 20% 反弹给攻击方。
   const back=Math.round(raw*GUARD.reflect);
   if(back>0){
    const dealt=takeDamage(p,back);
    note(p,'反弹 -'+dealt,.6);
    sparks(p.x,ground-p.y-150,'#88faff',12,'ring',-d);
   }
  }else{
   o.guardDelay=GUARD.recoveryDelay;
   o.guardHP=Math.max(0,o.guardHP-(GUARD.cost[m]??12)*(p.smash||1));
   if(!o.guardHP){
    endChain(o);kind='break';
    o.guard=false;o.guardTime=o.block=o.life=o.riposte=0;
    o.broken=o.stun=GUARD.breakSeconds;o.buffer='';o.inputs.length=0;o.pending=false;
    note(o,'破防！',o.broken);
   }
  }
  if(perfect&&!heavy&&!bolt&&!p.armor&&!p.dash){p.action=null;p.stun=.27;p.dx=-d*390;p.buffer='';p.inputs.length=0}
 }else if(unstoppable){
  note(o,o.dash?'免控':'霸体',.28);
  changePower(o,damage*.97);
 }else{
  endChain(o);
  o.action=null;o.stun=Math.max(o.broken,a.stun);o.flash=.098;o.riposte=0;o.buffer='';o.inputs.length=0;o.noteT=0;
  if(m==='sweep')sweepImpact(o,d);
  p.combo++;p.link=.78;p.comboDamage+=damage;
  if(heavy)o.vy=380;
  if(normal){
   p.confirm=true;p.normalHits++;p.normalDamage+=p.tower?damage/p.attack:damage;
   if(o.launched||p.normalDamage>=45){
    // 追空仅限一次，普攻保护不拦截必杀或被动伤害。
    o.launched=false;o.protect=.36;o.stun=.105;o.dx=d*1120;o.vy=180;
    p.confirm=false;note(o,'连击保护',.36);
   }else if(route==='JJK'){
    o.vy=670;o.launched=true;note(o,'浮空',.36);
   }else if(m==='hook'&&route!=='JJ'){
    o.vy=290;
    if(route==='counter')note(p,'防反',.38);
   }
  }
  o.hitAt=tick;
  if(p.hitAt===tick){endChain(p);endChain(o)}
  changePower(o,damage*.97);
 }
 if(!heavy&&!pulse)changePower(p,guard?6:14);
 if(p.tower)towerStrike(p,o,m,guard,perfect,damage,kind);
 recordStrike(p,o,m,guard,perfect,damage);
 duoHit(p,o,m,guard,perfect,damage);
 if(Q?.tier===2&&Q.fight&&Q.node!=='revive')expertStrike(p,o,m,guard,perfect,damage);
 if(!p.dash&&!bolt&&!pulse&&(o.x<134||o.x>W-134))p.dx=-d*(heavy?610:345);
 const height=fire?flameContact(p,m,Math.abs(o.x-p.x)-73):a.level;
 const atY=shotY??ground-clamp(p.y+height,o.y+75,o.y+310);
 if(!o.hp&&kind==='special')kind='finish';
 impact(kind,o.x-d*73,atY,d,damage,o.armor?gold:fire&&!guard?'#ff5918':'');
}
function collision(){
 const [a,b]=players;
 const dist=Math.abs(a.x-b.x),dir=sign(b.x-a.x)||a.face;
 const gap=150*clamp(1.25-Math.abs(a.y-b.y)/130,0,1);
 if(dist<gap&&!a.dash&&!b.dash){
  let mid=clamp((a.x+b.x)/2,116+gap/2,W-116-gap/2);a.x=mid-dir*gap/2;b.x=mid+dir*gap/2
 }
 for(const g of players){
  const e2=players[1-g.i];
  const distance=Math.abs(e2.x-g.x);
  if(!g.dome||e2.dash||distance>DOME.radius+1){g.domeTouch=false;continue}
  if(distance<DOME.radius){
   const dir=sign(e2.x-g.x)||g.face;
   e2.x=clamp(g.x+dir*DOME.radius,116,W-116);
   g.x=e2.x-dir*DOME.radius;
   e2.speed=0;
   if(!g.domeTouch){
    g.domeTouch=true;e2.dx=dir*620;
    if(e2.action&&e2.age<moveFor(e2).wind)e2.action=null;
    sparks(e2.x,ground-e2.y-150,'#b8ffd9',12,'ring',dir);
   }
  }
 }
 if(Q?.fight)hitCaseDevice();
 let events=[];
 for(let p of players){
  const o=players[1-p.i],r=o.rocket;
  if(r&&!r.dead&&p.action&&p.action!=='wave'&&p.action!=='bolt'&&!p.hit&&p.age>=moveFor(p).wind&&p.age<=moveFor(p).end){
   const rdx=(r.x-p.x)*p.face;
   if(rdx>=-34&&rdx<=(p.form==='light'?reachFor(p,p.action):moveFor(p).reach)+60){
    r.hp-=moveFor(p).damage*(p.form==='dark'?3:1);p.hit=true;
    sparks(r.x,ground-70,'#ffd24a',12,'hit',p.face);sound('hit');
    changePower(p,moveFor(p).damage*.6);
    if(r.hp<=0){r.dead=true;sparks(r.x,ground-80,'#ff7038',36,'boom',p.face);shake=16;sound('boom');note(o,'火箭被摧毁！',1.1)}
   }
  }
 }
 for(let p of players){
  const o=players[1-p.i],m=p.action,move=moveFor(p);
  if(!m||m==='wave'||m==='bolt'||p.hit||p.age<move.wind||p.age>move.end)continue;
  const dx=(o.x-p.x)*p.face,dy=p.y+move.level-o.y;
  if(dx>=-18&&dx<=reachFor(p,m)&&dy>15&&dy<(m==='air'?370:340)){events.push([p,o,m,p.face]);p.hit=true}
 }
 resolveProjectiles(events);
 for(const p of players)if(p.dash)motorContact(p,players[1-p.i],events);
 for(let e of events)strike(...e);
}
