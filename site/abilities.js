'use strict';
const LU={duration:Math.round(6/step),speed:1.30,cut:Math.round(1.325/step)};
function beginBear(p){
 // 狂暴伤害带小数，变身前可能仅剩不足 1 点体力。
 if(p.hp>0&&p.hp<1)p.hp=1;
 p.bear=p.tower?600:LU.duration;
 shake=11;dust(p);sparks(p.x,ground-160,'#ffa12b',27,'ring',p.face);
 sound('boom');tone(126,45,.54,.22,'sawtooth');
}
function bearStep(p){
 if(--p.bear!==0)return;
 sparks(p.x,ground-p.y-148,colors[p.i],14,'ring',p.face);
 tone(360,110,.21,.11,'triangle');
}

const FAN = {duration:Math.round(10/step),cut:Math.round(1.45/step),mint:'#61ffc5'};
const DOME={duration:Math.round(7/step),cut:Math.round(1.45/step),radius:190,speed:1.2,reach:1.3};
const QIN={cut:Math.round(1.45/step),life:10,shotEvery:1,count:7,hp:50};
const SEW={cut:Math.round(1.5/step),need:67,charge:6,slow:3,pin:5,dot:10,barR:178,barDmg:7,barCd:.5};
function beginSew(p){
 const o=players[1-p.i];
 p.sew={x:clamp(p.x+p.face*130,180,W-180),chg:0,t:0};
 if(!o.pin&&!o.dash)o.slow=Math.max(o.slow,SEW.slow);
 shake=12;dust(p);
 sparks(p.sew.x,ground-150,'#ffd75a',34,'ring',p.face);
 sound('boom');tone(180,90,.5,.3,'sawtooth');
}
function sewCharge(p){
 if(!p.sew)return;
 if(players[1-p.i].pin>0){note(p,'对方被控，无法充能',.6);return}

 p.sew.chg=Math.min(SEW.need,p.sew.chg+SEW.charge);
 sparks(p.sew.x,ground-140,'#fff0b0',8,'ring',p.face);
 if(p.sew.chg>=SEW.need){
  p.sew.chg-=SEW.need;
  const o=players[1-p.i];
  if(o.dash){note(o,'免控',.35);return}
  if(p.tower&&++p.pins>2)return;
  o.pin=p.tower?3:SEW.pin;o.slow=SEW.slow;o.action=null;o.buffer='';o.speed=0;o.dx=0;
  o.dot=0;
  note(o,'天中校服！',1.4);
  sparks(o.x,ground-150,'#5aa8ff',30,'ring',o.face);
  shake=14;sound('boom');tone(520,1040,.5,.2,'square');
 }
}
function pinStep(p,dt){
 if(p.pin<=0)return;
 p.pin-=dt;
 p.speed=0;p.dx=0;p.action=null;p.buffer='';
 p.dot=(p.dot||0)+SEW.dot*dt;
 if(p.dot>=1){
  const d=Math.floor(p.dot);p.dot-=d;
  takeDamage(p,d);
 }
 if(p.pin<=0){p.pin=0;note(p,'束缚解除',.9);sparks(p.x,ground-140,'#9adcff',18,'ring',p.face)}
}
function barsStep(p,dt){
 if(p.sew||p.barCd>0){if(p.barCd>0)p.barCd-=dt;return}
 const o=players[1-p.i];
 if(Math.abs(o.x-p.x)<SEW.barR&&o.hp>0){
  p.barCd=SEW.barCd;
  strike(p,o,'bar',sign(o.x-p.x)||p.face);
  if(!o.dash&&!o.armor)o.dx=(sign(o.x-p.x)||p.face)*520;
  sparks(o.x,ground-150,'#ffd75a',14,'ring',p.face);
 }
}

moves.bolt = {...moves.punch};
// 只有正面命中、未被格挡的摆尾使用双倍水平冲量。
moves.sweep = {...moves.kick, push:moves.kick.push*2};

function spellSound(){
 for(const [i,hz] of [392,494,587,784,988,1175].entries())
  tone(hz,hz,.28,.13,'triangle',.04+.08*i);
}
function beginRide(p){
 p.ride=p.tower?960:FAN.duration;
 shake=7;dust(p);
 sparks(p.x,ground-156,FAN.mint,24,'ring',p.face);
 tone(380,1318,.38,.2,'triangle');sound('swish');
}
function endSpell(p){
 // 到时恢复常态。已离手的魔法弹仍沿自己的轨迹飞行。
 if(p.action==='bolt'||p.action==='sweep'){p.action=null;p.age=0}
 p.confirm=false;
 if(!p.y){dust(p);p.land=.09}
 sparks(p.x,ground-p.y-170,FAN.mint,11,'ring',p.face);
 tone(784,294,.28,.16,'triangle');
}
function fireBolt(p){
 p.hit=true;
 shots.push({d:p.face,i:p.i,x:p.x+152*p.face,y:ground-p.y-258,bolt:true});
 tone(1210,282,.18,.19,'triangle');tone(1760,440,.10,.055,'square');
}
function sweepImpact(o,d){
 note(o,'击退',.38);
 if(!o.y)dust(o);
 for(let j=0;j<8;j++){
  fx.push({type:'spark',t:0,ttl:.22+j*.016,x:o.x-d*64,y:ground-o.y-112-j*19,
   vx:d*(360+(j*173)%490),vy:-40-(j*27)%120,size:6+j%4,color:j%2?FAN.mint:'#ffec89'});
 }
 tone(148,49,.2,.28,'triangle');
}
function resolveProjectiles(events){
 // 同一方可以接连发弹。碰撞只消去真正相交的两枚，保留其余投射物。
 for(let i=0;i<shots.length;i++){
  const s=shots[i];
  if(s.spent)continue;
  for(let j=i+1;j<shots.length;j++){
   const t=shots[j];
   if(t.spent||s.i===t.i||s.d===t.d)continue;
   if(Math.abs(s.x-t.x)>=105||Math.abs(s.y-t.y)>95)continue;
   s.spent=t.spent=true;
   sparks((s.x+t.x)/2,(s.y+t.y)/2,'#fff4ac',26);shake=9;sound('boom');
   break;
  }
 }
 shots=shots.filter(s=>{
  if(s.spent)return false;
  // 呼神护卫：光罩吃掉进入范围的远程弹
  const guard=players.find(q=>q.dome>0&&q!==players[s.i]);
  if(guard&&Math.abs(guard.x-s.x)<DOME.radius&&Math.abs((ground-guard.y-150)-s.y)<210){
   sparks(s.x,s.y,'#b8ffd9',16,'ring',s.d);sound('block');return false;
  }
  const o=players[1-s.i],level=ground-o.y-s.y;
  const contact=s.bolt||s.pulse ? Math.abs(o.x-s.x)<92&&level>-14&&level<340
                       : Math.abs(o.x-s.x)<105&&o.y<175;
  if(contact){
   const move=s.pulse?(s.pulse===3?'pulseEnd':'pulse'):s.bolt?'bolt':'wave';
   events.push([players[s.i],o,move,s.d,s.y]);
   return false;
  }
  return s.x>-100&&s.x<W+100;
 });
}

function requestSpecial(p){
 if(p.tower&&(p.cd>0||p.pin||p.rocket||p.arr||p.sew)){if(!p.i)note(p,'冷却中');return}
 if(p.broken>0||p.ban||p.stamp||p.reviewLock)return;
 if(p.fish&&p.hp>=caseMax(p)&&!training){note(p,'已经吃撑了');return}
 if(training&&practice.repeatSpecial&&(p.rocket||p.arr))return;
 if(p.cuffed){note(p,'已被逮捕');sound('low');return}
 if(p.pending||p.cast||p.action==='wave')return;
 if(p.specialSpent){note(p,'本回合必杀已用');sound('low');return}
 if(buffed(p)){note(p,'技能生效中');return}
 if(p.power<powerCap(p)){note(p,'能量不足');sound('low');return}
 if(p.tower&&p.signature&&p.yaru&&!p.i&&!p.choice){p.choosing=true;clearKeys();return}
 p.pending=true;
 if(p.y>0||p.vy>0)note(p,'落地释放');
}
function startSpecial(p){
 const o=players[1-p.i];
 if(phase==='play'){
  // 实际发动才扣次数。预览和浮空预输入都不消耗本回合的必杀。
  if(p.specialSpent){p.pending=false;return}
  if(report)report[p.i].specials++;
  p.specialSpent=!p.dragon&&!p.claude&&!(training&&practice.repeatSpecial);
  p.power=training&&practice.energy?powerCap(p):0;p.armor=ARMOR_TICKS;
  if(p.tower)towerCast(p);
  endChain(o);
 }
 p.pending=false;p.guard=p.hit=p.confirm=false;p.route='';p.riposte=0;p.inputs.length=0;
 p.stun=p.block=p.guardTime=p.flash=p.dx=p.vy=p.speed=p.age=p.life=p.noteT=0;
 p.face=sign(o.x-p.x)||p.face;
 p.buffer='';p.action=null;
 sound('charge');
 if(p.fish)startFeast(p);
 else if(p.claude)startReview(p);
 else if(p.dragon){p.action='wave';dust(p)}
 else if(p.bao){p.cast=BAO_CUT;p.pulses=0;sound('pulse1')}
 else if(p.wang){p.cast=RAGE.cut;p.cry=0;say('wang')}
 else if(p.lu){p.cast=LU.cut;say('special');tone(68,150,.65,.18,'sawtooth')}
 else if(p.yaru)castForm(p,o);
 else if(p.harry){p.cast=DOME.cut;p.cry=0;tone(523,784,.7,.16,'sine');say('harry')}
 else if(p.qin){p.cast=QIN.cut;p.cry=0;tone(262,523,.7,.18,'square')}
 else if(p.rider){counter=0;p.cast=MOTOR.cut;p.freeze=p.slow=0;say('rider');ignition();startUlt('riderUlt')}
 else if(p.pig){p.cast=SEW.cut;p.cry=0;say('zhu3')}
 else {p.cast=FAN.cut;spellSound();say('fan')}
}
// 冲刺以固定的对战时钟推进。移动前后的位置构成扫描区间，碰撞只结算一次。
const MOTOR={cut:114,speed:1590,front:207,rear:94,hitHeight:192};
moves.ram={damage:78,push:740,stun:.43,level:155};
function ignition(){
 tone(630,630,.13,.16,'sine');tone(940,940,.14,.15,'sine',.115);
 tone(85,425,.73,.19,'sawtooth',.16);tone(325,1440,.7,.12,'triangle',.21)
}
function mount(p){
 const d=p.face;
 p.freeze=p.slow=p.pin=p.dot=p.stun=p.block=p.vy=p.dx=p.speed=p.armor=0;
 p.dash={d,from:p.x,prev:p.x,end:d>0?W-116:116,hit:false,t:0};
 dust(p);sparks(p.x,ground-105,'#54faff',18,'ring',d);
 tone(110,490,.71,.26,'sawtooth');tone(440,1550,.53,.14,'sine');
 tone(5100,450,.66,.33,'noise')
}
function motorMove(p,dt){
 const m=p.dash;
 m.prev=p.x;m.t+=dt;
 const dist=Math.min(Math.abs(m.end-p.x),MOTOR.speed*dt*Math.min(1,.35+m.t*6));
 p.x=clamp(p.x+m.d*dist,116,W-116);
 if(Math.floor(m.t/step)%6===1)dust({x:p.x-m.d*125})
}
function motorContact(p,o,events){
 const m=p.dash;
 if(!m||m.hit||o.y>MOTOR.hitHeight)return;
 const front=(o.x-p.x)*m.d,back=(o.x-m.prev)*m.d;
 if(front>MOTOR.front||back< -MOTOR.rear)return;
 m.hit=true;
 if(events)events.push([p,o,'ram',m.d]);
 else sparks(o.x,ground-148,gold,26,'hit',m.d);
}
function motorFinish(p){
 const dm=p.dash;
 if(Math.abs(p.x-dm.end)>2&&dm.t<1.35)return;
 if(p.signature&&!dm.returning){p.face=-dm.d;mount(p);p.dash.returning=true;return}
 p.dash=null;p.land=.075;dust(p);
 tone(850,145,.22,.16,'triangle');
 p.face=sign(players[1-p.i].x-p.x)||p.face
}
function beginDome(p){
 p.dome=p.tower?720:DOME.duration;
 shake=9;dust(p);
 sparks(p.x,ground-170,'#ffe9a8',30,'ring',p.face);
 sparks(p.x,ground-170,'#b8ffd9',20,'ring',p.face);
 sound('boom');tone(523,784,.8,.16,'sine');
}
function beginRocket(p){
 p.rocket={hp:QIN.hp,t:0,n:0,big:false,dead:false,x:clamp(p.x+p.face*95,150,W-150)};
 shake=8;dust(p);
 sparks(p.x,ground-140,'#ffd24a',24,'ring',p.face);
 sound('boom');tone(392,784,.5,.16,'square');
}
function fireQinRocket(p){
 const r=p.rocket;
 rockets.push({owner:p.i,x:r.x,y:ground-104,vx:p.face*560,vy:-70,kind:'rocket',big:false,t:0,ttl:3});
 sound('jab');tone(760,1220,.09,.12,'sawtooth');
}
function fireBigMissile(p){
 const r=p.rocket;
 rockets.push({owner:p.i,x:r.x,y:ground-120,vx:p.face*220,vy:-160,kind:'missile',big:true,t:0,ttl:4.5});
 shake=10;sound('boom');tone(180,90,.5,.3,'sawtooth');
}
function rocketStep(p,dt){
 const r=p.rocket;if(!r)return;
 r.t+=dt;
 if(!r.dead&&r.n<QIN.count&&r.t>(r.n+1)*QIN.shotEvery+.5){fireQinRocket(p);r.n++}
 if(!r.dead&&r.n>=QIN.count&&!r.big&&r.t>(QIN.count+1)*QIN.shotEvery+.8){fireBigMissile(p);if(p.signature)fireBigMissile(p);r.big=true}
 if(r.t>=QIN.life)endQin(p);
}
function endQin(p){
 if(p.tower){p.rocket=null;if(!p.signature){p.cuffed=true;p.detain=3;p.action=null;note(p,'拘留 3 秒',1)}return}
 if(p.arr)return;
 const dir=p.x<W/2?1:-1;
 p.arr={t:0,fromX:p.x,carX:clamp(p.x+dir*330,300,W-300),carFrom:clamp(p.x+dir*330,300,W-300)+dir*(W+320)};
 p.arr.t=-1e-6;p.rocket=null;
 note(p,'警察来了！',1.4);
 sparks(p.x,ground-150,'#5a7cff',30,'ring',p.face);
 shake=12;sound('boom');
}
function arrestStep(p,dt){
 if(!p.arr)return;
 const A=p.arr;A.t+=dt;
 if(A.t>=2.0&&!p.cuffed){
  p.cuffed=true;
  note(p,'已被逮捕',1.2);
  sparks(p.x,ground-150,'#5a7cff',22,'ring',p.face);
  tone(520,180,.42,.2,'square');
 }
 // 2.5s 起被两名警察押着走向警车
 if(A.t>2.5&&A.t<4.2){
  const k=clamp((A.t-2.5)/1.7,0,1),s=k*k*(3-2*k);
  p.x=A.fromX+(A.carX-A.fromX)*s;
  p.speed=0;p.dx=0;p.action=null;p.face=sign(A.carX-A.fromX)||p.face;
 }
 if(A.t>6){
  p.arr=null;
  if(training&&practice.repeatSpecial)p.cuffed=false;
 }
}
function rocketTick(dt){
 for(const r of rockets){
  const o=players[1-r.owner],ty=ground-o.y-160;
  if(r.big){
   const sp=580,a=Math.atan2(ty-r.y,o.x-r.x);
   r.vx+=(Math.cos(a)*sp-r.vx)*3.4*dt;
   r.vy+=(Math.sin(a)*sp-r.vy)*3.4*dt;
  }else{
   r.vx+=(sign(o.x-r.x)||1)*300*dt;
   r.vy+=(-90-r.vy)*1.6*dt;
  }
  r.x+=r.vx*dt;r.y+=r.vy*dt;r.t+=dt;
  const hit=Math.abs(r.x-o.x)<(r.big?88:56)&&Math.abs(r.y-(ground-o.y-150))<(r.big?120:95);
  if(hit){strike(players[r.owner],o,r.kind,sign(r.vx)||1,r.y);r.dead=1}
  if(r.t>r.ttl||r.x<-140||r.x>W+140)r.dead=1;
 }
 rockets=rockets.filter(r=>!r.dead);
}
function castStep(p){
 if(--p.cast)return;
 if(p.claude)return;
 if(p.wang){
  p.cry=shoutCue;p.rage=p.tower?(p.signature?1320:840):RAGE.duration;
  shake=10;dust(p);sparks(p.x,ground-160,'#ff7315',32,'ring',p.face);
  sound('boom');tone(1120,65,.55,.40,'noise');
 }else if(p.lu)beginBear(p);
 else if(p.yaru)beginYaru(p);
 else if(p.harry)beginDome(p);
 else if(p.qin)beginRocket(p);
 else if(p.rider)mount(p);
 else if(p.pig)beginSew(p);
 else if(p.bao){p.action='wave';p.age=0;dust(p)}
 else beginRide(p);
}
function statusStep(p){
 if(p.yaru)stepForm(p);
 if(p.armor>0)p.armor--;
 if(p.shieldTicks>0&&--p.shieldTicks===0)p.shield=0;
 if(p.bear>0)bearStep(p);
 if(p.rocket)rocketStep(p,step);
 if(p.pig&&!p.boss){barsStep(p,step)}
 if(p.pin>0)pinStep(p,step);
 if(p.arr)arrestStep(p,step);
 if(p.dash)motorFinish(p);
 if(p.pig&&!p.boss&&phase==='play'&&p.drainT>0&&--p.drainT===0){
  const o=players[1-p.i],ok=[1,3,4,5,6,7].indexOf(o.role)>=0;
  p.drainT=Math.round(10/step);
  if(p.tower&&o.hp>0&&p.hp>0){
   const n=takeDamage(o,Math.min(40,o.cap*.03));
   if(n)towerHeal(p,Math.min(30,p.cap*.04));
  }else if(!p.tower&&ok&&o.hp>0){
   const drain=takeDamage(o,20);
   const _heal=Math.round(p.hp*.2);
   recordHeal(p,Math.min(MAX_HP-p.hp,_heal));
   p.hp=Math.min(MAX_HP,p.hp+_heal);
   note(p,'吸血 -'+drain+'  +'+_heal,1.1);
   note(o,drain?'被吸血 -'+drain:o.bear?'保留 1 血':'星盾吸收',1.1);
   sparks(o.x,ground-o.y-150,'#ff4d6d',22,'ring',p.face);
   sparks(p.x,ground-p.y-150,'#7bff8d',16,'ring',p.face);
   sound('boom');
  }
 }
 if(p.dome>0&&--p.dome===0){if(p.signature)towerPower(p,35);sparks(p.x,ground-150,'#b8ffd9',16,'ring',p.face);tone(392,196,.4,.12,'sine')}
 if(p.ride>0&&--p.ride===0)endSpell(p);
 if(p.rage>0&&--p.rage===0){
  sparks(p.x,ground-p.y-147,'#ff9939',13,'ring',p.face);
  tone(530,110,.26,.10,'triangle');
 }
}
