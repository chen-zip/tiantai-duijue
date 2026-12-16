'use strict';
const LU={duration:Math.round(6/step),speed:1.30,cut:Math.round(1.325/step)};
function beginBear(p){
 // 狂暴伤害带小数，变身前可能仅剩不足 1 点体力。
 if(p.hp>0&&p.hp<1)p.hp=1;
 p.bear=LU.duration;
 shake=11;dust(p);sparks(p.x,ground-160,'#ffa12b',27,'ring',p.face);
 sound('boom');tone(126,45,.54,.22,'sawtooth');
}
function bearStep(p){
 if(--p.bear!==0)return;
 sparks(p.x,ground-p.y-148,colors[p.i],14,'ring',p.face);
 tone(360,110,.21,.11,'triangle');
}

// 动作裁框按战斗图、移动图的顺序排列。第五项是水平重心，第六项为场上显示高度。
const FAN = {duration:Math.round(10/step),cut:Math.round(1.45/step),mint:'#61ffc5'};
const YARU={cut:Math.round(1.3/step),freeze:3,slow:5,radius:520,glow:1.1};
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
  o.pin=SEW.pin;o.slow=SEW.slow;o.action=null;o.buffer='';o.speed=0;o.dx=0;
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
 p.ride=FAN.duration;
 shake=7;dust(p);
 sparks(p.x,ground-156,FAN.mint,24,'ring',p.face);
 tone(380,1318,.38,.2,'triangle');sound('swish');
}
function endSpell(p){
 // 到时恢复常态。已离手的魔法弹仍沿自己的轨迹飞行。
 if(p.action==='bolt'||p.action==='sweep'){p.action=null;p.age=0}
 p.chain=0;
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

// 每组为裁框 x、y、宽、高、水平支点占比、游戏中显示高度。
// 图集先战斗后移动。支点随攻击重心变化，保证扎地的脚和骑乘时的臀部稳定。
