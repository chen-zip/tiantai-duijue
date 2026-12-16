'use strict';
function guardStep(p,dt){
 if(p.broken>0){
  p.broken=Math.max(0,p.broken-dt);
  if(p.broken<1e-8){
   p.broken=0;p.guardHP=GUARD.max;p.guardDelay=0;
   if(p.stun<=dt+1e-8)p.stun=0;
  }
 }else if(p.guardDelay>0)p.guardDelay=Math.max(0,p.guardDelay-dt);
 else p.guardHP=Math.min(GUARD.max,p.guardHP+GUARD.regen*dt);
}
function takeDamage(p,amount,guarded=false){
 const remaining=absorbShield(p,amount);
 const infinite=training&&practice.life;
 const damage=infinite&&!p.bear?remaining:Math.min(remaining,Math.max(0,p.hp-(p.bear>0?1:0)));
 p.hp=Math.max(infinite?1:0,p.hp-damage);
 if(remaining>damage&&p.bear>0)note(p,'保留 1 血',.4);
 if(training)practiceDamage(p,damage,guarded);
 return damage;
}
function fighter(i){
 const role=picks[i];
 return {i,role,bao:role===BAO,skin:baoSkin[i],pulses:0,shield:0,shieldTicks:0,wang:role===0,lu:role===1,dragon:role===2,fan:role===3,yaru:role===4,harry:role===5,qin:role===6,cuffed:false,rocket:null,dash:null,rider:role===7,arr:null,pig:role===8,sew:null,pin:0,dot:0,barCd:0,drainT:Math.round(10/step),gid:role===8?6:(role===7?5:(role===6?4:(role===5?3:(role===4?2:(role===2?1:0))))),freeze:0,slow:0,yaruGlow:0,dome:0,
  cry:-1,bear:0,cast:0,ride:0,rage:0,armor:0,pending:false,specialSpent:false,
  x:i?1040:400,y:0,face:i?-1:1,dx:0,vy:0,walk:0,speed:0,hp:MAX_HP,trail:MAX_HP,...duoState(role),
  stun:0,block:0,guard:false,guardTime:0,flash:0,action:null,age:0,buffer:'',life:0,land:0,
  guardHP:GUARD.max,guardDelay:0,broken:0,domeTouch:false,
  chain:0,combo:0,link:0,note:'',noteT:0};
}

function requestSpecial(p){
 if(p.broken>0||p.ban||p.stamp||p.reviewLock)return;
 if(p.fish&&p.hp>=MAX_HP&&!training){note(p,'已经吃撑了');return}
 if(training&&practice.repeatSpecial&&(p.rocket||p.arr))return;
 if(p.cuffed){note(p,'已被逮捕');sound('low');return}
 if(p.pending||p.cast||p.action==='wave')return;
 if(p.specialSpent){note(p,'本回合必杀已用');sound('low');return}
 if(buffed(p)){note(p,'技能生效中');return}
 if(p.power<100){note(p,'能量不足');sound('low');return}
 p.pending=true;
 if(p.y>0||p.vy>0)note(p,'落地释放');
}
function startSpecial(p){
 const o=players[1-p.i];
 if(phase==='play'){
  // 实际发动才扣次数。预览和浮空预输入都不消耗本回合的必杀。
  if(p.specialSpent){p.pending=false;return}
  p.specialSpent=!p.dragon&&!p.claude&&!(training&&practice.repeatSpecial);
  p.power=training&&practice.energy?100:0;p.armor=ARMOR_TICKS;
  o.combo=o.link=0;
 }
 p.pending=false;p.guard=p.hit=false;
 p.stun=p.block=p.guardTime=p.flash=p.dx=p.vy=p.speed=p.age=p.chain=p.life=p.noteT=0;
 p.face=sign(o.x-p.x)||p.face;
 p.buffer='';p.action=null;
 sound('charge');
 if(p.fish)startFeast(p);
 else if(p.claude)startReview(p);
 else if(p.dragon){p.action='wave';dust(p)}
 else if(p.bao){p.cast=BAO_CUT;p.pulses=0;sound('pulse1')}
 else if(p.wang){p.cast=RAGE.cut;p.cry=0;say('wang')}
 else if(p.lu){p.cast=LU.cut;say('special');tone(68,150,.65,.18,'sawtooth')}
 else if(p.yaru){p.cast=YARU.cut;p.cry=0;say('yaru')}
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
 p.dash=null;p.land=.075;dust(p);
 tone(850,145,.22,.16,'triangle');
 p.face=sign(players[1-p.i].x-p.x)||p.face
}
function drawMotor(p){
 const m=p.dash,d=m.d,t=m.t;
 ctx.save();ctx.translate(p.x,ground);ctx.scale(d,1);
 // 灯光、轮圈、电弧和逐帧排出的尾迹
 const glow=ctx.createLinearGradient(126,0,367,0);
 glow.addColorStop(0,'#95ffffef');glow.addColorStop(1,'#35ebff00');
 poly([126,-144,366,-167,366,-91,126,-121],glow);
 for(let j=0;j<21;j++){
  let x=-35-(j*89+t*1200)%310,y=-20-j*11,w=55+(j*71)%155;
  poly([x,y,x-w,y+3,x-7,y+4+j%4],j%4===0?'#ffffee':j%2?'#ffcb31aa':'#44ffffb9')
 }
 ctx.lineWidth=3;
 for(let j=0;j<4;j++){
  let y=-25-j*51;
  ctx.beginPath();ctx.moveTo(-86,y);
  for(let i=1;i<13;i++)ctx.lineTo(-86-i*21,y+Math.sin(i*7.9+j+Math.floor(t*45))*12);
  ctx.strokeStyle=j%2?'#fff682':'#71faff';ctx.stroke()
 }
 ctx.save();
 if(p.flash>.04)ctx.filter='brightness(1.65)';
 ctx.drawImage(sprites[36],-206,-287+Math.sin(t*64)*1.35,432,288);
 ctx.restore();
 for(const cx of [-113,131]){
  for(let n=0;n<5;n++){
   ctx.beginPath();let a=t*34+n*1.257;
   ctx.arc(cx,-44,33,a,a+.78);ctx.strokeStyle=n%2?'#3fffff':'#fff5ab';ctx.lineWidth=3;ctx.stroke()
  }
 }
 ctx.restore();
 if(p.noteT>0)text(p.note,clamp(p.x,165,W-165),ground-327,29,'#81ffff',6);
}
function motorCut(p){
 const t=1-p.cast/MOTOR.cut;
 const a=clamp(Math.min(t*10,(1-t)*12),0,1);
 ctx.save();rect(0,0,W,H,'rgba(10,5,25,'+a*.45+')');
 ctx.translate(720+(1-a)*-850*p.face,406);ctx.rotate(-.042);
 ctx.globalAlpha=a;
 rect(-763,-196,1526,392,ink);rect(-763,-189,1526,378,gold);
 rect(-763,-182,1526,364,grad(-182,364,'#104257','#040f1e','#103447'));
 for(let j=0;j<41;j++)rect(((j*173+t*1950)%1280)-330,j*8-164,35+32*(j%9),1+j%3,j%3?'#3fe9ff47':'#ffcc304b');
 ctx.save();ctx.beginPath();ctx.moveTo(-743,-182);ctx.lineTo(35,-182);ctx.lineTo(-85,182);ctx.lineTo(-743,182);ctx.clip();
 const z=1+t*.062;ctx.drawImage(sprites[37],-743-(z-1)*316,-198*z,786*z,393*z);ctx.restore();
 poly([26,-182,39,-182,-81,182,-94,182],'#fff4b1');
 poly([47,-182,54,-182,-65,182,-72,182],'#62fdff');
 ctx.transform(1,0,-.13,1,327,0);
 const who=players.every(q=>q.rider&&q.cast)?'双方':playerTag(p.i);
 text(who+'   小4k    /    雅迪冠能',0,-106,37,'#8dfcff',7,'center',1);
 text('冠能冲撞',0,-6,116,grad(-62,125,'#fffff1','#ffe052','#ff8d06'),13,'center',4);
 cut(-228,79,456,62,8,'#ffcf32');
 text('78 伤害    /    冲刺免控',0,110,32,ink,0,'center',1);
 ctx.restore()
}

function beginYaru(p){
 yaruUsed=true;
 // 儒雅：金色光环硬控对手 3 秒，并留下 30% 攻速衰减。
 const o=players[1-p.i];
 p.yaruGlow=YARU.glow;
 shake=12;dust(p);
 sparks(p.x,ground-168,'#ffd75a',46,'ring',p.face);
 sparks(p.x,ground-168,'#fff3c4',20,'ring',p.face);
 sound('boom');tone(760,1240,.72,.16,'triangle');
 if(o.hp>0&&Math.abs(o.x-p.x)<=YARU.radius){
  if(o.dash){note(o,'免控',.35);sparks(o.x,ground-141,'#83ffff',18,'ring',o.face);return}
  o.freeze=YARU.freeze;o.slow=YARU.slow;
  o.action=null;o.age=0;o.buffer='';o.guard=false;o.block=0;o.speed=0;o.dx=0;o.combo=0;o.link=0;
  sparks(o.x,ground-150,'#ffe08a',32,'ring',o.face);
  note(o,'硬控 3 秒',1.1);
 }
}
function beginDome(p){
 p.dome=DOME.duration;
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
 if(!r.dead&&r.n>=QIN.count&&!r.big&&r.t>(QIN.count+1)*QIN.shotEvery+.8){fireBigMissile(p);r.big=true}
 if(r.t>=QIN.life)endQin(p);
}
function endQin(p){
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
function sewStatus(p){
 const x=p.i?W-453:48,y=156;
 cut(x-4,y-4,413,57,7,ink);cut(x,y,405,49,5,'#3d2f10');
 rect(x+5,y+43,Math.ceil(395*clamp(p.sew.chg/SEW.need,0,1)),4,'#ffd75a');
 rect(x+15,y+17,29,17,'#ffd75a');rect(x+21,y+9,17,29,'#ffd75a');rect(x+25,y+15,9,17,'#3d2f10');
 text('缝纫机 '+Math.floor(p.sew.chg)+'/'+SEW.need,x+52,y+20,21,'#ffe078',2,'left',1);
 text('出拳充能 +7',x+250,y+20,19,paper,2,'left');
}
function rocketStatus(p){
 const x=p.i?W-453:48,y=156,r=p.rocket;
 cut(x-4,y-4,413,57,7,ink);cut(x,y,405,49,5,'#40310f');
 if(r)rect(x+5,y+43,Math.ceil(395*clamp(r.hp/QIN.hp,0,1)),4,'#ffd24a');
 poly([x+18,y+37,x+30,y+10,x+42,y+37],'#f2c53d');
 poly([x+24,y+28,x+36,y+28,x+36,y+20,x+24,y+20],'#e2483a');
 text(p.cuffed?'被逮捕·无法出招':r?(r.dead?'火箭已摧毁':r.big?'导弹已发射':'火箭 '+r.n+'/'+QIN.count):'推进器',x+52,y+20,21,p.cuffed?'#9adcff':'#ffe078',2,'left',1);
 text(r?Math.ceil(Math.max(0,QIN.life-r.t)*10)/10+' 秒':'',x+383,y+20,25,gold,2,'right',1);
}
function castStep(p){
 if(--p.cast)return;
 if(p.claude)return;
 if(p.wang){
  p.cry=shoutCue;p.rage=RAGE.duration;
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
 if(p.armor>0)p.armor--;
 if(p.shieldTicks>0&&--p.shieldTicks===0)p.shield=0;
 if(p.bear>0)bearStep(p);
 if(p.rocket)rocketStep(p,step);
 if(p.pig){barsStep(p,step)}
 if(p.pin>0)pinStep(p,step);
 if(p.arr)arrestStep(p,step);
 if(p.dash)motorFinish(p);
 if(p.pig&&phase==='play'&&p.drainT>0&&--p.drainT===0){
  const o=players[1-p.i],ok=[1,3,4,5,6,7,BAO].indexOf(o.role)>=0;
  p.drainT=Math.round(10/step);
  if(ok&&o.hp>0){
   const drain=takeDamage(o,20);
   const _heal=Math.round(p.hp*.2);
   p.hp=Math.min(MAX_HP,p.hp+_heal);
   note(p,'吸血 -'+drain+'  +'+_heal,1.1);
   note(o,drain?'被吸血 -'+drain:o.bear?'保留 1 血':'星盾吸收',1.1);
   sparks(o.x,ground-o.y-150,'#ff4d6d',22,'ring',p.face);
   sparks(p.x,ground-p.y-150,'#7bff8d',16,'ring',p.face);
   sound('boom');
  }
 }
 if(p.dome>0&&--p.dome===0){sparks(p.x,ground-150,'#b8ffd9',16,'ring',p.face);tone(392,196,.4,.12,'sine')}
 if(p.ride>0&&--p.ride===0)endSpell(p);
 if(p.rage>0&&--p.rage===0){
  sparks(p.x,ground-p.y-147,'#ff9939',13,'ring',p.face);
  tone(530,110,.26,.10,'triangle');
 }
}

function note(p,s,t=.5){p.note=s;p.noteT=t}
function changePower(p,by){
 if(p.specialSpent||p.claude)return;
 if(p.power<100&&p.power+by>=100){sound('full');note(p,'能量已满',.7)}
 p.power=clamp(p.power+by,0,100);
}
function sparks(x,y,color,n,style='hit',d=1){
 fx.push({x,y,color,type:style,t:0,ttl:style==='ring'?.33:.22,d});
 for(let i=0;i<n;i++){
  let a=Math.random()*Math.PI*2,v=110+Math.random()*470;
  fx.push({x,y,color:i%3?color:'#fffadc',type:'spark',t:0,ttl:.14+Math.random()*.28,vx:Math.cos(a)*v+d*95,vy:Math.sin(a)*v-80,size:3+Math.random()*6})
 }
}
function dust(p){for(let j=0;j<8;j++)fx.push({x:p.x+(Math.random()-.5)*140,y:ground-4,type:'dust',t:0,ttl:.2+Math.random()*.2,vx:(Math.random()-.5)*400,vy:-Math.random()*106,size:5+Math.random()*15})}

function advance(p,o,dt){
 guardStep(p,dt);
 const cpu=bot&&p.i===1;
 const down=k=>cpu?aiKeys.includes(k):held.has(keys[p.i][k]);
 const tap=k=>cpu?aiTap.includes(k):pressed.has(keys[p.i][k]);
 const direction=Number(down(1))-Number(down(0));
 for(const k of ['stun','block','flash','life','land','chain','link','noteT','freeze','slow','yaruGlow'])p[k]=Math.max(0,p[k]-dt);
 p.trail=Math.max(p.hp,p.trail-MAX_HP*.20*dt);
 changePower(p,2.25*dt);
 if(p.dash){motorMove(p,dt);return}
 if(!p.link)p.combo=0;
 if(!p.life)p.buffer='';
 if(!p.action&&p.stun<=0&&p.block<=0&&p.freeze<=0)p.face=sign(o.x-p.x)||p.face;
 if(p.action){
  p.age+=dt*(p.bear>0?LU.speed:1)*(p.slow>0?.7:1)*(p.dome>0?DOME.speed:1);
  if(p.age>=moves[p.action].total){p.action=null;p.age=0}
 }
 const locked=p.ban||p.stamp;
 if((tap(4)||tap(5))&&!p.cuffed&&!p.broken&&!locked){
  p.buffer=tap(5)?'kick':'punch';p.life=.155;
 }
 const free=!p.action&&!p.stun&&!p.block&&!p.freeze&&!p.broken&&!locked;
 p.guard=(free&&down(3)&&p.y===0)||p.block>0;
 p.guardTime=p.guard?p.guardTime+dt:0;
 if(free&&!p.guard&&tap(2)&&p.y===0){
  p.vy=1025;p.land=0;dust(p);sound('jump')
 }
 const cancel=p.action==='punch'&&p.hit&&p.age>.175;
 if((free||cancel)&&p.buffer&&!p.guard){
  let m=p.buffer;p.buffer='';p.life=0;
  if(p.ride)m=m==='punch'?'bolt':'sweep';
 else if(p.y>0||p.vy>0){p.airInput=m;m='air'}
  if(m==='punch'&&p.chain>0)m='hook';
  p.chain=m==='punch'?.5:0;p.action=m;p.hit=false;p.age=0;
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
 if(locked||p.guard||p.stun||p.broken||p.freeze>0||(p.action&&p.y===0))target=0;
 p.speed+=(target-p.speed)*Math.min(1,dt*(p.y?7:24));
 if(Math.abs(p.speed)<1)p.speed=0;
 p.walk+=Math.abs(p.speed)*dt/220;
 p.x+=(p.speed+p.dx)*dt;p.dx*=Math.exp(-6.7*dt);
 if(p.y>0||p.vy!==0){
  p.vy-=2300*dt;p.y+=p.vy*dt;
  if(p.y<=0){p.y=p.vy=0;p.land=.088;dust(p);if(p.action==='air')p.action=null}
 }
 p.x=clamp(p.x,116,W-116);
}
function strike(p,o,m,d,shotY){
 const a=moves[m],pulse=m==='pulse'||m==='pulseEnd',heavy=m==='wave'||m==='pulseEnd',bolt=m==='bolt'||m==='pulse',guard=o.guard&&o.face===-d,perfect=guard&&o.guardTime<.095&&!o.block;
 const pigMelee=p.pig&&m!=='bar'&&m!=='ram'&&m!=='rocket'&&m!=='missile';
 const base=guard?(perfect?0:pulse?(heavy?3:1):heavy?5:m==='punch'||bolt?0:2):(pigMelee?(p.sew?0:3):a.damage);
 const fire=p.rage>0&&!heavy&&!bolt;
 // 先计算格挡和狂暴伤害，再限制黑熊形态下能扣掉的体力。
 const incoming=base*(fire?RAGE.damage:1);
 const damage=takeDamage(o,incoming,guard);
 const unstoppable=o.armor||o.dash;
 if(!unstoppable){
  o.dx=d*(guard&&m==='sweep'?moves.kick.push:a.push)*(guard?.44:1);o.speed=0;
 }
 if(guard){
  o.block=.15;changePower(o,perfect?18:7);note(o,perfect?'完美格挡':'格挡',.38);sound('block');
  if(!perfect){
   o.guardDelay=GUARD.recoveryDelay;
   o.guardHP=Math.max(0,o.guardHP-(GUARD.cost[m]??12));
   if(!o.guardHP){
    o.guard=false;o.guardTime=o.block=o.life=o.link=o.combo=o.chain=0;
    o.broken=o.stun=GUARD.breakSeconds;o.buffer='';o.pending=false;
    note(o,'破防！',o.broken);sound('boom');shake=Math.max(shake,12);
    sparks(o.x,ground-o.y-165,'#ff633f',26,'ring',d);
   }
  }
  if(perfect&&!heavy&&!bolt&&!p.armor&&!p.dash){p.action=null;p.stun=.27;p.dx=-d*390;p.chain=0}
 }else if(unstoppable){
  note(o,o.dash?'免控':'霸体',.28);
  changePower(o,damage*.97);sound('block')
 }else{
  o.action=null;o.stun=Math.max(o.broken,a.stun);o.flash=.098;o.chain=0;o.combo=0;o.link=0;o.buffer='';o.noteT=0;
  if(m==='sweep')sweepImpact(o,d);
  p.combo++;p.link=.78;
  // 近战、飞行物和被动攻击都可能同帧互击，双方受击后同时断连。
  o.hitAt=tick;
  if(p.hitAt===tick)p.combo=p.link=o.combo=o.link=0;
  if(heavy||m==='hook')o.vy=heavy?380:290;
  changePower(o,damage*.97);sound(heavy?'boom':'hit')
 }
 if(!heavy&&!pulse)changePower(p,guard?6:14);
 duoHit(p,o,m,guard,perfect,damage);
 shake=Math.max(shake,guard?3:heavy?16:8);freeze=Math.max(freeze,guard?.033:heavy?.125:.063);
 if(!p.dash&&!bolt&&!pulse&&(o.x<134||o.x>W-134))p.dx=-d*(heavy?610:345);
 const height=fire?flameContact(p,m,Math.abs(o.x-p.x)-73):a.level;
 const atY=shotY??ground-clamp(p.y+height,o.y+75,o.y+310);
 sparks(o.x-d*73,atY,o.armor?gold:guard?'#88faff':heavy?colors[p.i]:fire?'#ff5918':'#ffbc3e',guard?9:heavy?38:fire?27:19,guard||o.armor?'ring':'hit',d)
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
    if(e2.action&&e2.age<moves[e2.action].wind)e2.action=null;
    sparks(e2.x,ground-e2.y-150,'#b8ffd9',12,'ring',dir);
   }
  }
 }
 let events=[];
 for(let p of players){
  const o=players[1-p.i],r=o.rocket;
  if(r&&!r.dead&&p.action&&p.action!=='wave'&&p.action!=='bolt'&&!p.hit&&p.age>=moves[p.action].wind&&p.age<=moves[p.action].end){
   const rdx=(r.x-p.x)*p.face;
   if(rdx>=-34&&rdx<=moves[p.action].reach+60){
    r.hp-=moves[p.action].damage;p.hit=true;
    sparks(r.x,ground-70,'#ffd24a',12,'hit',p.face);sound('hit');
    changePower(p,moves[p.action].damage*.6);
    if(r.hp<=0){r.dead=true;sparks(r.x,ground-80,'#ff7038',36,'boom',p.face);shake=16;sound('boom');note(o,'火箭被摧毁！',1.1)}
   }
  }
 }
 for(let p of players){
  const o=players[1-p.i],m=p.action,move=moves[m];
  if(!m||m==='wave'||m==='bolt'||p.hit||p.age<move.wind||p.age>move.end)continue;
  const dx=(o.x-p.x)*p.face,dy=p.y+move.level-o.y;
  if(dx>=-18&&dx<=reachFor(p,m)&&dy>15&&dy<(m==='air'?370:340)){events.push([p,o,m,p.face]);p.hit=true}
 }
 resolveProjectiles(events);
 for(const p of players)if(p.dash)motorContact(p,players[1-p.i],events);
 for(let e of events)strike(...e);
}
