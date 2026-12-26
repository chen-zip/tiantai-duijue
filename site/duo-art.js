'use strict';
// Each key drawing has its own source bounds, grounded pivot and scale.
const duoFrames=[
[[19,0,267,311,177],[325,0,265,312,482],[636,12,295,295,797],[951,0,271,275,1109],
[18,344,265,275,167],[321,320,285,303,479],[635,318,315,304,799],[963,302,275,313,1107],
[9,626,249,309,172],[299,628,313,307,432],[615,624,328,268,776],[950,668,288,269,1120],
[6,938,290,307,159],[312,945,298,286,463],[616,1042,319,196,768],[944,935,304,313,1114]],
[[8,0,268,311,161],[324,2,263,305,483],[616,6,311,295,783],[951,0,286,281,1110],
[1,340,292,278,159],[314,319,291,302,462],[614,308,321,308,765],[942,301,293,319,1098],
[9,623,269,316,150],[301,624,312,310,436],[615,626,321,263,762],[948,664,289,268,1101],
[3,948,279,300,140],[303,951,304,273,464],[616,1062,337,175,784],[958,938,280,309,1120]]
];
const mealPivot=[238,640,1053,225,643,1068,225,637,1063];
const sealPivot=[199,611,1028,198,615,1047,203,600,1038];
function duoPoseData(side,f){
 if(f<16)return [sprites[45+side],...duoFrames[side][f],side?1.16:1.13];
 const n=f-16,x=n%3*418,y=Math.floor(n/3)*418;
 return [sprites[47+side],x,y,418,side?410:411,(side?sealPivot:mealPivot)[n],.856];
}
const duoPortraitSheet=role=>sprites[role===FISH?49:50];
function duoPortrait(role,side,x,y,size,target=ctx){
 const crop=role===FISH?[253,58,680,680]:[300,0,620,620];
 const flip=role===CLAUDE?!side:side;
 target.save();target.translate(x+(flip?size:0),y);target.scale(flip?-1:1,1);
 target.fillStyle=role===FISH?'#213e79':'#70302a';target.fillRect(0,0,size,size);
 target.drawImage(duoPortraitSheet(role),...crop,0,0,size,size);
 target.restore();
}
const duoPoses=[0,1,4,6,9,15,3,12,14,1,2,1,5,7,8,10,11,15];
function drawDuo(p){
 const k=pose(p);
 let f=duoPoses[k];
 if(k===7&&(p.stun>.27||phase==='ko'))f=13;
 if(p.ban&&phase==='play')f=12;
 else if(phase==='ko'||phase==='result')f=duoPoses[k];
 else if(p.stamp)f=16+Math.floor(7*(1-p.stamp/REVIEW.wind));
 else if(p.cast)f=23;
 else if(!k&&p.reviewLock>(p.tower?(players[1-p.i].chief?1320:960):REVIEW.duration+REVIEW.cooldown)-30)f=24;
 else if(!k&&p.feast&&RICE.duration-p.feast<108)f=16+Math.floor((RICE.duration-p.feast)/12);
 else if(!k&&p.fish&&p.healPop)f=18+Math.floor((68-p.healPop)/10);
 const [sheet,x,y,w,h,ax,scale]=duoPoseData(p.role-FISH,f);
 const lift=(f===10?39:0)+(k===0?Math.round(3+3*Math.sin(tick*5+p.i)):0);
 const floor=ground-p.y-lift,top=floor-h*scale;
 ctx.save();ctx.translate(Math.round(p.x),floor);ctx.scale(p.face,1);
 if(p.flash>.04&&!p.ban)ctx.filter='brightness(1.85)';
 ctx.drawImage(sheet,x,y,w,h,Math.round((x-ax)*scale),-h*scale,w*scale,h*scale);
 ctx.restore();
 if(p.noteT>0&&phase==='play'&&!p.ban)text(p.note,p.x,Math.max(178,top-36),24,gold,6);
}
function duoMeter(p,pos,align){
 if(p.claude){
  const label=p.reviewLock?'冷却 '+(Math.ceil(p.reviewLock*step*10)/10).toFixed(1)+'s':
   p.stamp?'审核中':p.power>=REVIEW.full?'可封禁':'违规 '+p.power;
  text(label,pos(460),127,20,p.power>=REVIEW.full?gold:'#ffad7f',4,align,1);
  if(p.reviewLock||p.stamp){
   const ratio=p.stamp?1-p.stamp/REVIEW.wind:p.reviewLock/(p.tower?(players[1-p.i].chief?1320:960):REVIEW.duration+REVIEW.cooldown);
   rect(Math.min(pos(166),pos(445)),122,279,12,'#372a48');
   rect(Math.min(pos(166),pos(166+279*ratio)),123,279*ratio,10,p.stamp?'#ff6645':'#aa88da');
  }
  return;
 }
 cut(pos(309)-146,115,292,26,4,ink);
 text('干饭  '+(Math.ceil(p.feast*step*10)/10).toFixed(1)+'s',pos(267),128,19,'#99ffcf',0,'center',1);
 for(let j=0;j<(p.signature?5:3);j++){
  const x=pos(355+(p.signature?20:33)*j),on=j<p.bowls;
  rect(x-8,121,16,6,on?'#fffbe3':'#493e59');
  poly([x-12,126,x+12,126,x+7,136,x-7,136],on?'#69d7ff':'#483e59');
  rect(x-5,136,10,2,on?paper:'#483e59');
 }
}
function drawDuoEffects(p){
 const x=p.x,y=ground-p.y;
 if(p.healPop){
  const a=1-p.healPop/68;
  ctx.save();ctx.globalAlpha=Math.min(1,p.healPop/18);
  for(let j=0;j<15;j++){
   const u=x+Math.sin(j*37)*(40+a*116),v=y-120-170*a-(j*67%94)+a*a*115;
   ctx.fillStyle=j%3?'#fff9d4':'#6effb8';
   ctx.beginPath();ctx.ellipse(u,v,3,7,a*6+j,0,Math.PI*2);ctx.fill();
  }
  if(p.healValue)text('+'+Math.round(p.healValue),x-p.face*85,Math.max(183,y-280-a*104),42,'#75ffac',7,'center',2);
  ctx.restore();
 }
 if(p.stamp){
  const z=1-p.stamp/REVIEW.wind;
  const left=Math.max(0,x-REVIEW.radius),right=Math.min(W,x+REVIEW.radius);
  rect(left,ground-9,right-left,9,'#f4384288');
  rect(left,ground-9,(right-left)*z,5,'#ffe1b9');
  text('审核中',x,Math.max(186,y-388),26,'#ff9d6f',6,'center',1);
 }
 if(!p.ban)return;
 ctx.save();
 for(const dir of [-1,1]){
  ctx.save();ctx.translate(x,y-160);ctx.rotate(dir*.47);
  for(let j=-6;j<=6;j++){
   const w=j%2?4:10;
   ctx.beginPath();ctx.ellipse(j*20,0,14,w,0,0,Math.PI*2);
   ctx.lineWidth=7;ctx.strokeStyle='#4f1023';ctx.stroke();
   ctx.lineWidth=3;ctx.strokeStyle='#ff5e53';ctx.stroke();
  }
  ctx.restore();
 }
 const cy=Math.max(184,y-384);
 cut(x-99,cy-23,198,46,8,'#ff6253');cut(x-96,cy-20,192,40,6,'#540f24');
 text('已封禁  '+(Math.ceil(p.ban*step*10)/10).toFixed(1)+'s',x,cy,25,paper,0,'center',1);
 rect(x-90,cy+15,180*p.ban/REVIEW.duration,4,'#ffab70');
 ctx.restore();
}
function stampBanner(p){
 const t=1-p.cast/REVIEW.cut;
 ctx.save();rect(0,0,W,H,'#170c23a8');
 ctx.translate(720,391);ctx.rotate(-.06);
 const scale=1+.34*Math.max(0,1-t*6);
 ctx.scale(scale,scale);
 cut(-389,-124,778,248,18,'#261021');cut(-382,-117,764,234,13,'#ff5642');
 cut(-374,-109,748,218,10,'#40131c');
 text('A C C O U N T    S U S P E N D E D',0,-73,22,'#ffac8f',0,'center',1);
 text('永久封禁',0,-4,87,'#ff6855',6,'center',2);
 const who=players.every(q=>q.claude&&q.cast)?'双方':playerTag(1-p.i);
 text(who+'  账号已停用    /    有效期  '+(players[1-p.i].chief?'1.0':'2.0')+' 秒',0,72,28,paper,0,'center',2);
 ctx.restore();
}
