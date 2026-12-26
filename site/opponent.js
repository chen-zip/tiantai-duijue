'use strict';
const levels=['普通','困难','天中之颠'];
let difficulty=0;
const cpuProfiles=[
 null,
 {delay:15,interval:.066,defend:.69,combo:.73,mistake:.15},
 {delay:5,interval:.025,defend:.97,combo:.98,mistake:.015}
];
let brain;
function resetCpu(){
 aiTap=[];aiKeys=[];aiTime=0;
 brain={views:[],attack:null,defend:false,followed:false,kicks:0,guards:0,
  challenge:0,wasStunned:false,wasAttacking:false};
}
function planOpponent(dt){
 if(players[1].ban||players[1].stamp){aiTap=[];aiKeys=[];return}
 if(training&&practice.mode!=='cpu'){planDrill(dt);return}
 const level=tower?.node.level??Q?.fight?.level??(training?practice.level:difficulty);
 if(!level){botPlan(dt);return}
 planDuel(dt,level);
}
function planDrill(dt){
 const [o,p]=players;
 aiTap=[];aiKeys=[];
 if(practice.mode==='idle')return;
 if(practice.mode==='guard'||practice.mode==='recover'){
  if(practice.mode==='guard'||stats.recovery)aiKeys=[3];
  return
 }
 stats.drill-=dt;
 const attack=practice.mode==='attack';
 const dist=Math.abs(p.x-o.x),forward=p.x<o.x?1:0;
 const m=attack?(dist>reachFor(p,'punch')? 'kick':'punch'):practice.move;
 if(p.stun||p.block||p.broken||p.freeze||p.pin||p.dash)return;
 if(p.y>0){
  if(m==='air'&&p.vy<120&&!p.action)aiTap=[5];
  return;
 }
 if(p.action){
  if(attack&&p.action==='punch'&&p.confirm&&p.age>.17)aiTap=[5];
  return;
 }
 if(m==='special'?(p.claude&&dist>REVIEW.radius-60):dist>reachFor(p,m)-32){aiKeys=[forward];return}
 if(stats.drill>0)return;
 if(m==='special'){
  if(p.power>=powerCap(p)&&!buffed(p)&&!p.specialSpent&&!p.cuffed)requestSpecial(p);
 }else aiTap=[m==='air'?2:m==='punch'?4:5];
 stats.drill=attack?.18:m==='punch'?.72:m==='special'?1.55:1;
}
// Sample visible state only. Higher difficulty shortens the observation delay;
// every action still goes through the same controls and resources as a player.
function observe(o,p){
 let impact=Infinity;
 for(const s of shots){
  if(s.i!==o.i||(p.x-s.x)*s.d<0||p.dome)continue;
  impact=Math.min(impact,(Math.abs(p.x-s.x)-(s.bolt||s.pulse?92:105))/(s.bolt||s.pulse?940:805));
 }
 for(const r of rockets)if(r.owner===o.i)
  impact=Math.min(impact,(Math.abs(p.x-r.x)-(r.big?88:56))/Math.max(250,Math.abs(r.vx)));
 return {x:o.x,y:o.y,vy:o.vy,speed:o.speed,action:o.action,route:o.route,age:o.age,hit:o.hit,
  reach:o.action?reachFor(o,o.action):0,guard:o.guard,guardTime:o.guardTime,guardHP:o.guardHP,
  stun:Math.max(o.stun,o.freeze,o.broken,o.pin,o.ban*step),armor:o.armor>0,dash:!!o.dash,
  rage:o.rage,dome:o.dome,bear:o.bear,slow:o.slow,impact};
}
function planDuel(dt,level){
 const [enemy,p]=players,top=level===2,cfg=cpuProfiles[level];
 aiTap=[];
 brain.views.push(observe(enemy,p));
 if(brain.views.length<=cfg.delay)return;
 const o=brain.views.shift();
 // A short defensive read on recovery stops predictable wake-up jabs.
 brain.challenge=Math.max(0,brain.challenge-dt);
 if(top&&(brain.wasStunned&&!p.stun||brain.wasAttacking&&!p.action&&!p.stun&&o.stun<.105)){
  brain.challenge=.093;aiTime=0;
 }
 brain.wasStunned=p.stun>0;
 brain.wasAttacking=!!p.action;
 aiTime-=dt;
 if(aiTime>0)return;
 aiTime=cfg.interval;aiKeys=[];
 const ageDelay=cfg.delay*step,dx=o.x-p.x,dist=Math.abs(dx),forward=dx>0?1:0;
 const punch=reachFor(p,'punch'),kick=reachFor(p,'kick');
 const speed=(p.bear?LU.speed:1)*(p.dome?DOME.speed:1)*(p.slow?.7:1);
 const forecast=t=>Math.abs(dx+o.speed*(ageDelay+t));
 const newAttack=o.action&&(!brain.attack||o.action!==brain.attack||o.age<brain.age);
 if(newAttack){
  brain.defend=Math.random()<cfg.defend;
  brain.kicks=brain.kicks*.74+(o.action==='kick'?.26:0);
 }
 brain.attack=o.action;brain.age=o.age;
 brain.guards=brain.guards*.96+(o.guard?.04:0);
 const a=moveFor(o),rate=(o.bear?LU.speed:1)*(o.dome?DOME.speed:1)*(o.slow?.7:1);
 const eta=a?(a.wind-o.age)/rate-ageDelay:Infinity;
 const exposure=a?(a.total-o.age)/rate-ageDelay:0;
 const threat=a&&!o.hit&&o.reach>0&&o.action!=='bolt'&&dist<o.reach+44&&
  (a.end-o.age)/rate>=ageDelay;
 const projectile=o.impact-ageDelay;
 const canUlt=!p.cd&&!p.specialSpent&&!p.pending&&p.power>=powerCap(p)&&!buffed(p)&&!p.cuffed&&!p.broken;
 if(p.broken||p.cuffed||p.pin||p.freeze||p.dash)return;
 const danger=(threat&&eta<.09)||projectile<.12||o.dash;
 const punish=Math.max(o.stun-ageDelay,exposure);
 // Wait for vulnerable targets for the charge and for close range for control.
 if(canUlt&&(!p.action||p.stun||p.block)&&!o.bear){
  const aim=p.fish?p.hp<=(p.tower?p.cap*.6:120)||clock<6&&p.hp<MAX_HP:
    p.claude?dist<(punish>.18?420:335)&&!o.dash:
    p.rider?(o.y<95&&!o.guard&&(punish>.11||dist<305)):
    p.yaru?true:
    p.dragon||p.bao?(!o.dome&&(dist>310||punish>.22||p.stun)):
    p.lu?(p.hp<=(p.tower?p.cap*.5:100)||clock<10||p.stun):
    p.qin?(clock<16||p.hp<(p.tower?p.cap*.41:82)):
    p.harry?(danger||dist<420):
    p.pig||p.fan||dist<480;
  if(aim||!p.fish&&!p.claude&&(p.hp<=25||clock<4)){requestSpecial(p);return}
 }
 if(p.stun||p.block){if(danger||top&&p.stun>0&&p.stun<.045)aiKeys=[3];return}
 if(p.y>0||p.vy>0){
  if(dist<270&&p.vy<350&&!p.action)aiTap=[5];
  if(dist>200)aiKeys=[forward];
  return
 }
 if(p.action){
  if(p.action==='punch'&&p.confirm&&!brain.followed&&p.age>.16){
   brain.followed=true;
   if(Math.random()<cfg.combo)aiTap=[dist<202&&!o.guard&&!p.claude?4:5];
  }
  return
 }
 brain.followed=false;
 if(Math.random()<cfg.mistake){aiKeys=[1-forward];return}
 if(o.dash||projectile<.16){
  if(!o.dash&&projectile>.09&&p.guardHP<35)aiTap=[2];
  else aiKeys=[3];
  return
 }
 if(threat&&brain.defend&&!p.armor){
  if(eta<=(top?.066:.105)||p.guard){aiKeys=[3];return}
  if(eta<.18){aiKeys=[1-forward];return}
 }
 if(brain.challenge>0&&dist<281&&!o.guard&&!p.armor&&punish<.08&&p.guardHP>12){
  aiKeys=[3];return
 }
 if(o.y>0&&o.vy<0&&dist<255&&o.y<200){
  if(o.action==='air')aiKeys=[3];else aiTap=[4];
  return
 }
 if(p.ride&&dist>260&&!o.dome){aiTap=[4];return}
 const pressured=o.guard||brain.guards>.48;
 if(pressured&&o.guardTime>.09&&dist<kick+12){aiTap=[5];return}
 if(o.armor&&dist<kick&&p.guardHP>20){aiKeys=[3];return}
 const leading=clock<7&&(p.tower?p.hp/p.cap>enemy.hp/enemy.cap+.06:p.hp>enemy.hp+12);
 if((leading||o.bear&&enemy.hp<=8)&&!punish&&dist<480&&p.x>170&&p.x<W-170){
  aiKeys=[1-forward];return
 }
 // Choose an attack by predicting reach on its first active frame.
 const canPunch=forecast(moves.punch.wind/speed)<punch+(top?25:12);
 const canKick=forecast(moves.kick.wind/speed)<kick+16;
 if(canPunch&&!p.ride){
  aiTap=[pressured&&o.guardHP<26?5:4];if(dist>180)aiKeys=[forward];return
 }
 if(canKick&&(punish>.12||dist<kick+10||brain.kicks>.42)){
  aiTap=[5];return
 }
 if(top&&o.action==='kick'&&!o.hit&&eta>0&&dist<o.reach+80){aiKeys=[1-forward];return}
 aiKeys=[forward];
 if(dist>kick+80&&dist<kick+130&&!leading&&Math.random()<(top?.025:.075))aiTap=[2];
}
