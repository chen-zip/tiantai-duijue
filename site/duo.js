'use strict';
// Durations use the same 120 Hz combat clock as armor. Hit stops and cinematics pause it.
const FISH=10, CLAUDE=11;
const RICE={initial:40,heal:20,portions:3,duration:960,interval:120};
const REVIEW={two:10,mix:30,three:10,perfect:30,break:20,window:.78,
 radius:450,wind:30,cut:72,duration:240,cooldown:240,full:50};

function duoState(role){
 return {fish:role===FISH,claude:role===CLAUDE,power:role===CLAUDE?0:35,
  feast:0,bowls:0,mealDelay:0,healPop:0,healValue:0,
  stamp:0,ban:0,reviewLock:0,review:null};
}
function duoSound(fish){
 if(fish){
  tone(530,790,.13,.1,'sine');
  tone(790,1050,.18,.08,'sine',.09);
 }else{
  tone(95,38,.2,.28,'triangle');
  tone(880,330,.11,.11,'square',.08);
 }
}
function riceHeal(p,amount){
 const gain=Math.min(amount,caseMax(p)-p.hp);
 recordHeal(p,gain);
 p.hp+=gain;p.trail=Math.max(p.trail,p.hp);
 p.healValue=gain;p.healPop=68;
 sparks(p.x,ground-p.y-140,'#86ffb6',9,'ring',p.face);
 duoSound(true);
}
function startFeast(p){
 p.feast=RICE.duration;p.bowls=p.signature?5:RICE.portions;p.mealDelay=0;
 if(p.tower)towerHeal(p,p.cap*.1);else riceHeal(p,RICE.initial);
}
function eatRice(p){
 if(!p.feast||!p.bowls||p.mealDelay||p.hp<=0||p.hp>=caseMax(p))return;
 p.bowls--;p.mealDelay=p.tower?180:RICE.interval;
 if(p.tower)towerHeal(p,p.cap*.04);else riceHeal(p,RICE.heal);
 if(!p.bowls)p.feast=0;
}
function addViolation(p,amount){
 if(p.tower){if(p.specialSpent)return;amount=Math.round(amount*p.charge)}
 if(!p.claude||p.reviewLock||p.stamp||p.ban||p.power>=REVIEW.full)return;
 const gain=Math.min(REVIEW.full-p.power,Q&&p.i?Math.ceil(amount*1.2):amount);
 p.power+=gain;
 if(p.power===REVIEW.full){note(p,'可以封号！',.65);sound('full')}
 else note(p,'违规 +'+gain,.4);
}
function duoHit(p,o,m,guard,perfect,damage){
 if(o.claude){
  if(perfect)addViolation(o,REVIEW.perfect);
  if(!guard)o.review=null;
 }
 if(p.fish&&!guard&&damage>0&&['hook','kick','air'].includes(m))eatRice(p);
 if(!p.claude)return;
 if(guard){
  p.review=null;
  if(o.broken)addViolation(p,REVIEW.break);
  return;
 }
 if(!damage||p.reviewLock||p.stamp||p.ban||p.hitAt===tick||o.ban)return;
 // J -> J becomes a hook automatically. Reward changes of button, not animation.
 const key=m==='air'?p.airInput:m==='kick'?'kick':'punch';
 const chain=p.review??{count:0,first:key,mixed:false};
 chain.count++;chain.left=REVIEW.window;
 let reward=chain.count===2?REVIEW.two:0;
 if(!chain.mixed&&key!==chain.first){chain.mixed=true;reward+=REVIEW.mix}
 if(chain.count===3&&chain.mixed)reward+=REVIEW.three;
 if(reward)addViolation(p,reward);
 p.review=chain.count===3?null:chain;
}
function startReview(p){
 p.review=null;p.stamp=REVIEW.wind;
 tone(185,540,.22,.1,'triangle');
}
function issueBan(p,o){
 if(o.boss){
  if(Q.fight.resist>0||o.freeze){note(o,'控制抗性');return}
  Q.fight.resist=4;
 }
 if(report)report[p.i].bans++;
 p.cast=REVIEW.cut;
 p.reviewLock=REVIEW.duration+REVIEW.cooldown;
 o.ban=o.chief?120:REVIEW.duration;o.pending=false;
 if(p.tower)p.reviewLock=o.ban+(o.chief?1200:720);
 o.action=o.review=null;o.buffer='';o.guard=false;
 o.block=o.guardTime=o.speed=o.dx=o.life=o.riposte=o.noteT=0;endChain(o);o.inputs.length=0;
 shake=13;sparks(o.x,ground-o.y-150,'#ff6855',24,'ring',p.face);
 duoSound(false);
}
function duoStep(){
 // Both combatants finish moving before checking stamp range, including mirror matches.
 const hits=[];
 for(const p of players){
  if(p.healPop)p.healPop--;
  if(p.mealDelay)p.mealDelay--;
  if(p.feast&&!--p.feast)p.bowls=0;
  if(p.review&&(p.review.left-=step)<=0)p.review=null;
  if(p.reviewLock)p.reviewLock--;
  if(p.ban&&!--p.ban){if(players[1-p.i].signature)p.slow=2;note(p,'申诉通过',.52)}
  if(p.stamp&&!--p.stamp){
   const o=players[1-p.i];
   if(!o.dash&&Math.abs(p.x-o.x)<=REVIEW.radius&&p.hp&&o.hp)hits.push(p);
   else note(p,o.dash?'对方免控':'超出范围',.6);
  }
 }
 for(const p of hits)issueBan(p,players[1-p.i]);
 for(const p of hits)players[1-p.i].stamp=0;
}
function duoPreview(p,o,t){
 duoStep();
 if(p.fish){
  if(t>1&&p.bowls)eatRice(p);
  if(t>3.85){setup(true);sync()}
 }else if(t>2.85){setup(true);sync()}
}
