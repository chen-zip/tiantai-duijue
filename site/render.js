'use strict';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
const ink='#140d26',gold='#ffdb42',paper='#fff8ea',sprites=files.map(src=>{if(!src)return null;let img=new Image;img.src=src;return img});
const frames=[
[[51,12,289,389],[468,12,259,392],[873,55,306,345],[29,423,349,397],[436,423,357,393],[830,438,394,372],[70,838,228,336],[455,855,271,390],[823,1108,415,137],[35,22,356,362],[485,21,260,364],[849,30,383,356],[45,475,330,345],[468,417,335,409],[949,423,196,397],[40,870,366,283],[475,948,306,286],[952,845,204,402]],
[[59,12,290,382],[465,23,293,370],[895,73,268,321],[36,435,369,359],[446,435,366,369],[820,445,405,349],[59,826,253,318],[405,848,326,366],[803,1037,427,181],[43,26,323,339],[480,30,281,339],[868,30,334,339],[44,468,313,321],[459,420,320,369],[926,434,223,355],[27,851,362,315],[448,935,345,287],[925,837,237,387]]];
const dragonPivots=[.481,.493,.45,.405,.266,.406,.49,.55,.5,.47,.425,.49,.50,.49,.39,.35,.5,.5];
const pivots=[.49,.45,.48,.39,.24,.40,.45,.56,.5,.47,.42,.48,.46,.43,.4,.31,.5,.5];
frames.push([[0,0,418,418],[418,0,418,418],[836,0,418,418],[0,418,418,418],[418,418,418,418],[836,418,418,418],[0,836,418,418],[418,836,418,418],[836,836,418,418],[0,0,418,418],[418,0,418,418],[836,0,418,418],[0,418,418,418],[418,418,418,418],[836,418,418,418],[0,836,418,418],[418,836,418,418],[836,836,418,418]]);
const pivot3=[.5,.5,.5,.5,.5,.5,.5,.5,.5,.5,.5,.5,.5,.5,.5,.5,.5,.5];
frames[2][18]=[0,0,418,418];pivot3[18]=.5;frames[3]=frames[2].slice(0,18);frames[4]=frames[2].slice(0,18);frames[5]=frames[2].slice(0,18);
frames[5]=[[47,9,299,397],[461,7,278,402],[868,42,320,365],[24,416,360,406],[428,420,371,402],[817,427,413,395],[65,833,241,341],[444,847,284,399],[811,1102,432,148],
[7,3,389,388],[454,5,290,396],[813,11,433,386],[22,459,359,371],[439,403,355,426],[917,411,235,419],[9,861,389,306],[437,927,345,320],[921,832,240,422]];
frames[6]=frames[2].slice(0,18);
// 猪肠姜的支撑点按每帧腰胯位置对齐，只调整绘制坐标。
const pigPivots=[.5,.47,.48,.39,.28,.39,.47,.54,.5,.5,.48,.51,.45,.42,.39,.31,.5,.5];
const pivotTable=[pivots,dragonPivots,pivot3,pivot3,pivot3,pivots,pigPivots];
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function poly(arr,c,line=0,edge=ink){
 ctx.beginPath();for(let i=0;i<arr.length;i+=2)ctx.lineTo(arr[i],arr[i+1]);ctx.closePath();
 if(line){ctx.strokeStyle=edge;ctx.lineWidth=line;ctx.stroke()}
 ctx.fillStyle=c;ctx.fill()
}
function text(s,x,y,n,c=paper,outline=0,align='center',bold=0){
 ctx.font=n+'px Pixel, "Microsoft YaHei", sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
 ctx.lineJoin='round';
 if(outline){ctx.strokeStyle=ink;ctx.lineWidth=outline+bold;ctx.strokeText(s,x,y+outline*.28);ctx.strokeText(s,x,y)}
 if(bold){ctx.strokeStyle=c;ctx.lineWidth=bold;ctx.strokeText(s,x,y)}
 ctx.fillStyle=c;ctx.fillText(s,x,y);ctx.lineJoin='miter'
}
function grad(y,h,...cols){
 const g=ctx.createLinearGradient(0,y,0,y+h);cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));return g
}
function cut(x,y,w,h,r,c){poly([x+r,y,x+w-r,y,x+w-r,y+r,x+w,y+r,x+w,y+h-r,x+w-r,y+h-r,x+w-r,y+h,x+r,y+h,x+r,y+h-r,x,y+h-r,x,y+r,x+r,y+r],c)}
function pose(p){
 if(p.freeze>0)return 7;
 if(phase==='result'||phase==='ko'&&counter<2.12)return win===p.i?17:win===-1?0:8;
 if(phase==='ko')return win===p.i||win===-1?0:7;
 if(p.stun)return 7;
 if(p.guard)return 2;
 const a=p.age;
 switch(p.action){
  case 'punch':return a<.075?12:a<.232?3:1;
  case 'hook':return a<.092?12:a<.3?13:0;
  case 'kick':return a<.14?14:a<.39?4:(p.yaru?18:14);
  case 'air':return a<.068?6:a<.35?15:6;
  case 'wave':if(p.bao&&a>=.255)return 5;return a<.08?16:a<.255?12:a<.58?5:1;
 }
 if(p.y>0)return 6;
 if(p.land)return 16;
 if(Math.abs(p.speed)>64)return [9,10,11,1][Math.floor(p.walk*6)%4];
 return 0
}
function person(p){
 if(p.fish||p.claude)return drawDuo(p);
 if(p.dash)return drawMotor(p);
 if(p.lu)return drawLu(p);
 if(p.fan)return drawFan(p);
 const k=pose(p),i=p.i,id=p.gid,bao=p.bao?baoFrame(p,k):null;
 const [x,y,w,h,anchor]=bao?bao.frame:frames[id][k],s=bao?bao.scale:id===1?.94:(id===2||id===3||id===4||id===6)?.80:.935;
 const bounce=k===0?Math.floor(3.6*(1+Math.sin(tick*5.6+i*1.8))):0;
 const floor=Math.round(ground-p.y),left=Math.round(-(bao?anchor:w*pivotTable[id][k])*s),height=Math.round(h*s)-bounce;
 let top=floor-height-(k===15?34:0);
 ctx.save();ctx.translate(Math.round(p.x),0);ctx.scale(p.face,1);
 if(p.rage)drawAura(k,left,top,Math.round(w*s),height,p);
 ctx.imageSmoothingEnabled=true;
 if(p.flash>.04&&phase==='play')ctx.filter='brightness(1.52) saturate(.75)';
 if(p.freeze>0&&phase==='play')ctx.filter='sepia(.55) brightness(1.2) saturate(1.4)';
 const image=bao?sprites[43+p.skin]:sprites[id<2?id+(k>=9?4:0):id===2?(k>=18?25:(k>=9?21:20)):id===3?(k>=9?27:26):id===4?(k>=9?31:30):id===5?(k>=9?35:34):(k>=9?39:38)];
 if(p.form)formVisual(p,top,height);

 ctx.drawImage(image,x,y,w,h,left,top,Math.round(w*s),height);
 if(p.rage){ctx.filter='none';drawEnchant(p,k,floor)}
 ctx.restore();
 if(p.action&&phase==='play'){
  const a=p.age,m=p.action,d=p.face;
  if(m==='wave'&&a<.29)orb(p.x+d*45,floor-167,i,.3+a*2,d);
  if(!p.rage&&(k===3||k===4||k===15)&&a<moves[m].end){
   const px=p.x+d*(k===3?190:242),py=floor-(p.bao?(k===15?130:k===4?178:198):id?(k===15?175:k===4?219:235):(k===15?180:k===4?271:292));
   for(let r=0;r<4;r++)rect(px-d*(100+r*20),py+r*14,d*(85+r*9),r%2?3:5,r%2?'#fff6d5b0':colors[i]+'ae')
  }
 }
 if(phase==='home'||phase==='intro'){
  const cx=p.x-p.face*91,cy=top-29+Math.round(4*Math.sin(tick*3+i));
  text(playerTag(i),cx,cy,36,colors[i],8,'center',2);
  poly([cx-10,cy+24,cx+10,cy+24,cx,cy+34],colors[i],6)
 }
 if(p.noteT>0&&phase==='play')text(p.note,p.x,Math.max(179,top-35),26,gold,6)
}
function shadow(p){
 const r=(p.bear?168:142)-p.y*.25;
 for(let j=0;j<3;j++){
  ctx.beginPath();ctx.ellipse(p.x,ground-6,r-j*25,18-j*4,0,0,Math.PI*2);ctx.fillStyle='#0b071b58';ctx.fill()
 }
}
function orb(x,y,i,s,d){
 ctx.save();ctx.translate(x,y);ctx.scale(s*d,s);
 let g=ctx.createRadialGradient(0,0,0,0,0,99);g.addColorStop(0,colors[i]);g.addColorStop(1,colors[i]+'00');
 rect(-100,-100,200,200,g);
 for(let j=0;j<7;j++){let v=Math.sin(tick*35+j*17)*26;rect(-115+v,10*j-30,108-v,6,j%2?colors[i]:dark[i])}
 for(let j=0;j<3;j++){
  let pts=[];
  for(let k=0;k<28;k++){
   let a=k*Math.PI/14+tick*7,r=(k%2?45:58)-j*12;
   pts.push(Math.round(Math.cos(a)*r/5)*5,Math.round(Math.sin(a)*r/5)*5)
  }
  poly(pts,[dark[i],colors[i],'#fffdd9'][j])
 }
 ctx.restore()
}
function shoutBanner(t,who,role){
 const yaruS=role===5;
 if(t<0)return
 ctx.save()
 if(t<shoutCue){
  const q=clamp(Math.min(t/.075,(shoutCue-t)/.09),0,1)
  rect(0,0,W,H,'rgba(5,7,37,'+q*.54+')')
  ctx.translate(720,407);ctx.transform(1,-.045,0,1,0,0);ctx.scale(1,Math.max(.01,q));ctx.translate(-720,0)
  rect(0,-182,W,364,ink);rect(0,-175,W,350,yaruS?'#ffe08a':'#62faff');
  rect(0,-169,W,338,yaruS?grad(-169,338,'#c08a1e','#2a1a06','#8a5a10'):grad(-169,338,'#023fb2','#0a0f40','#024baf'))
  ctx.save();ctx.beginPath();ctx.rect(0,-169,W,338);ctx.clip()
  for(let i=0;i<65;i++){
   const x=(i*251+t*1700)%1700-200,y=(i*47%336)-169;
   rect(x,y,45+i%8*36,i%3+1,i%4?(yaruS?'#ffd75a66':'#50dfff55'):'#fffffcaf')
  }
  ctx.save();ctx.beginPath();ctx.moveTo(0,-169);ctx.lineTo(641,-169);ctx.lineTo(481,169);ctx.lineTo(0,169);ctx.closePath();ctx.clip()
  const size=(role===8?648:672)+Math.floor(t*21);
  if(role===8)ctx.drawImage(sprites[41],0,-size*.33,size,size);
  else ctx.drawImage(sprites[role===6?33:role===5?29:(yaruS?23:7)],-23,-size*.54,size,size);
  ctx.restore()
  poly([636,-169,655,-169,495,169,476,169],'#e5ffff');
  poly([662,-169,675,-169,514,169,502,169],yaruS?'#ffd75a':'#35dffe')
  ctx.translate(1000,0);ctx.transform(1,0,-.14,1,0,0)
  text(who+'  '+((roster[role]||{}).name||'')+'   /   必杀',0,-104,33,yaruS?'#ffe9a8':'#99ffff',8,'center',1)
  const scale=1+.08*Math.exp(-6*t)
  ctx.scale(scale,scale)
  text((roster[role]||{}).skill||'',0,0,124,yaruS?grad(-64,128,'white','#ffe49a','#f0a92c'):grad(-64,128,'white','#a3fbff','#36bbff'),17,'center',4)
  for(let j=-23;j<=23;j++){
   const h=5+Math.floor(28*Math.pow(Math.sin(t*19+j*.53),4)*(1-Math.abs(j)/26));
   rect(j*11-3,113-h/2,7,h,j%3?(yaruS?'#ffcf5a':'#45e7ff'):'#efffff')
  }
  ctx.restore()
 }else{
  const u=t-shoutCue
  ctx.globalAlpha=clamp((2.85-t)/.23,0,1)
  ctx.translate(720,237);ctx.transform(1,0,-.12,1,0,0)
  const s=1+.14*Math.exp(-12*u);ctx.scale(s,s)
  poly([-313,-47,310,-47,286,47,-333,47],yaruS?'#2a1c06ed':'#091643ed',5,yaruS?'#ffd75a':'#69eaff')
  text(role===8?'缝纫机乐队，':role===6?'火箭推进器，':role===5?'呼神护卫，':'激爆潜能，',-151,0,43,yaruS||role>=5?'#ffe6a6':'#95eaff',6,'center',1)
  text(role===8?'天中校服，管够！':role===6?'全国创新技能大赛！':role===5?'万咒皆终！':'卓越一生！',119,0,role===6?46:62,gold,7,'center',2)
 }
 ctx.restore()
}
function effect(e){
 const a=e.t/e.ttl;ctx.save();ctx.globalAlpha=1-a*a;ctx.translate(e.x,e.y);
 if(e.type==='spark'){ctx.rotate(Math.atan2(e.vy,e.vx));rect(0,0,e.size*2.5,e.size,e.color)}
 if(e.type==='damage'){
  ctx.globalAlpha=clamp((1-a)*4,0,1);
  const size=(e.amount>=20?48:34)+Math.max(0,1-a*6)*9;
  text('−'+e.amount,0,-88*a,size,e.color,7,'center',2);
 }
 if(e.type==='shock'){
  ctx.strokeStyle=e.color;ctx.lineWidth=9*(1-a);ctx.globalAlpha=1-a;
  ctx.beginPath();ctx.arc(0,0,36+124*Math.sqrt(a),0,Math.PI*2);ctx.stroke();
 }
 if(e.type==='shard'){
  ctx.rotate(a*8+e.vx);poly([-10,-9,8,-4,12,18,-6,7],e.color);
  poly([-10,-9,8,-4,-3,2],'#fff3d2');
 }
 if(e.type==='dust'){ctx.globalAlpha=.38*(1-a);rect(0,0,e.size*2,e.size,'#ffeac3')}
 if(e.type==='hit'){
  for(let j=0;j<2;j++){
   let pts=[];for(let k=0;k<24;k++){
    let b=k*Math.PI/12,r=(k%2?24:k%4?54:99)*(1-a*.65)*(j?.63:1);
    pts.push(Math.cos(b)*r,Math.sin(b)*r)
   }poly(pts,j?'white':e.color)
  }
 }
 if(e.type==='ring'){ctx.strokeStyle=e.color;ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(0,0,28+20*a,56+65*a,0,0,Math.PI*2);ctx.stroke()}
 ctx.restore()
}
const nums=['01110110111101111011110111101101110','00100011000010000100001000010001110','11110000110001101110110001100011111','11110000110001101110000110001111110','00011001110101110011111110001100011','11111110001100011110000110001111110','01110110001100011110110111101101110','11111000110011001100011000110001100','01110110111101101110110111101101110','01110110111101101111000110001101110'];
function timer(){
 if(tower){text(tower.node.boss?'首领':tower.sudden?'决胜':String(Math.ceil(clock)),720,63,45,gold,6);text('第 '+tower.floor+' 层',720,126,23,paper,4);return}
 if(Q?.fight?.boss){text('首领',720,63,40,gold,6);text('阶段 '+Q.fight.phase,720,126,24,paper,4);return}
 if(training&&practice.time){
  text('训练',720,64,46,gold,9,'center',2);
  text('×'+practice.speed,720,125,23,paper,5);
  return;
 }
 let str=String(Math.ceil(clock)).padStart(2,'0');
 for(let r of [8,0]){
  for(let j=0;j<2;j++){
   let tiles=nums[Number(str[j])];
   for(let k=0;k<35;k++)if(tiles[k]==='1'){
    let y=Math.floor(k/5);
    rect(720-44+j*48+k%5*8-r,36+y*9-r,8+2*r,9+r*2.5,r?ink:clock<11?'#ff493e':y<5?'#fffbed':'#ffd98c')
   }
  }
 }
 text('ROUND '+round,720,129,26,gold,6,'center',1)
}
function hud(p){
 const i=p.i,side=i?-1:1,edge=i?W:0,c=colors[i],d=dark[i],pos=x=>edge+side*x;
 ctx.save();ctx.translate(edge,0);ctx.scale(side,1);
 cut(41,29,122,122,9,ink);cut(46,34,112,112,6,c);cut(50,38,104,104,4,ink);
 const bar=(x,y,w,h,r,color)=>poly([x,y,x+w,y,x+w-r,y+h,x,y+h],color);
 bar(158,74,474,40,19,ink);
 bar(162,79,462,30,14,'#eadffa');bar(162,82,457,24,12,'#371e3b');
 ctx.save();
 ctx.beginPath();ctx.moveTo(162,82);ctx.lineTo(619,82);ctx.lineTo(607,106);ctx.lineTo(162,106);ctx.clip();
 rect(162,82,458*p.trail/caseMax(p),24,'#ff464d');
 let len=458*p.hp/caseMax(p);
 rect(162,82,len,24,i?'#fc552b':'#018ef9');rect(162,82,len,14,c);rect(162,82,len,4,i?'#ffe8a7':'#b6ffff');
 for(let j=1;j<10;j++)rect(162+j*45.8,82,2,24,'#130b282e');
 ctx.restore();
 bar(160,119,298,18,9,ink);
 for(let j=0;j<10;j++){
  let n=clamp(p.power/powerCap(p)*10-j,0,1);
  rect(166+j*28,123,25,10,'#493451');
  if(n>0){rect(166+j*28,123,25*n,10,p.power>=powerCap(p)&&tick%1<.4?'#fffde1':p.claude?'#ff6947':gold);rect(166+j*28,123,25*n,3,'#fff2b4')}
 }
 for(let j=0;!tower&&j<(relay?teamSize:2);j++){
  let x=(relay?544:577)+j*33,y=51;
  poly([x-12,y,x,y-12,x+12,y,x,y+12],score[i]>j?gold:'#403452',7);
  poly([x-9,y,x,y-9,x+9,y,x,y+9],score[i]>j?gold:'#2e223e',2,score[i]>j?'#fff5a6':'#c4a4bc')
 }
 ctx.restore();
 portrait(p.role,i,pos(53)-(i?98:0),41,98,!!(p.bear||p.ride));
 const sideAlign=i?'right':'left',cpu=bot&&i;
 text(playerTag(i),pos(178),52,33,c,7,sideAlign,2);
 text(names[i],pos(cpu?248:232),49,names[i].length>4?31:40,paper,7,sideAlign,1.2);
 text(Math.ceil(p.hp)+' / '+caseMax(p),pos(174),93,19,'#ffffff',4,sideAlign,1);
 if(phase!=='home')drawGuard(p,pos);
 if(p.sew&&phase==='play')sewStatus(p);
 else if((p.rocket||p.cuffed)&&phase==='play')rocketStatus(p);
 else if(p.dome>0&&phase==='play')domeStatus(p);
 else if(p.pin>0&&phase==='play'){
  text('束缚 '+(Math.ceil(p.pin*10)/10).toFixed(1)+' 秒',pos(66),184,28,'#9adcff',6,sideAlign,1);
 }
 else if(p.bear>0&&(phase==='play'||phase==='home'))luStatus(p);
 else if(p.rage)rageStatus(p);
 else if(p.ride)drawSpellTimer(p);
 if(p.claude||p.feast)duoMeter(p,pos,sideAlign);
 else if(p.form&&!tower)formMeter(p,pos(310));
 else if(p.shield>0&&(!p.tower||p.bao&&p.shieldTicks))shieldMeter(p,pos(310));
 else if(p.specialSpent){
  cut(pos(310)-77,114,154,28,4,ink);
  text('本回合必杀已用',pos(310),127,19,'#e3d9ef',0,'center',1);
 }else if(p.power>=powerCap(p))text('MAX',pos(465),128,23,gold,5,sideAlign,1);
 if(p.dash)text('冲刺免控',pos(466),127,23,'#6fffff',6,sideAlign,1);
 else if(p.armor>0&&!p.cast&&!p.claude&&(phase==='play'||p.shield>0)){
  const label=p.shield>0?'霸体 '+(Math.ceil(p.armor*step*10)/10).toFixed(1)+'s':'霸体';
  text(label,pos(478),127,24,gold,6,sideAlign,1)
 }
 if(p.combo>1&&p.link>0&&phase==='play'){
  const y=buffed(p)?247:202;
  const rank=p.combo>=6?'极致':p.combo>=4?'精彩':p.combo>=3?'漂亮':'';
  text(p.combo+' HIT  '+rank,pos(58),y,39,gold,8,sideAlign,2);
  text(Math.round(p.comboDamage*10)/10+' 伤害',pos(58),y+37,24,paper,5,sideAlign,1);
 }
}
function vs(){
 ctx.save();ctx.translate(720,459);ctx.scale(.89,.89);ctx.transform(1,-.075,-.20,1,0,0);
 const V=[-110,-57,-78,-57,-78,-40,-70,-40,-70,-12,-62,-12,-62,16,-54,16,-54,3,-46,3,-46,-13,-38,-13,-38,-29,-30,-29,-30,-45,-22,-45,-22,-57,10,-57,10,-41,2,-41,2,-25,-6,-25,-6,-9,-14,-9,-14,7,-22,7,-22,23,-30,23,-30,39,-38,39,-38,55,-78,55,-78,39,-86,39,-86,11,-94,11,-94,-17,-102,-17,-102,-41,-110,-41];
 const S=[30,-57,111,-57,111,-33,49,-33,49,-25,41,-25,41,-15,49,-15,49,-10,95,-10,95,-2,103,-2,103,6,111,6,111,39,103,39,103,47,95,47,95,55,8,55,8,31,71,31,71,24,79,24,79,15,71,15,71,11,29,11,29,4,20,4,20,-4,12,-4,12,-41,20,-41,20,-49,30,-49];
 poly([-35,111,0,13,-22,17,35,-106,10,-14,33,-19],ink,7);
 poly([-35,111,0,13,-22,17,35,-106,10,-14,33,-19],paper);
 const paint=grad(-57,112,'#fffdd4','#ffef59','#ffb717','#ff5a23','#f82f39');
 for(let v of [V,S]){ctx.save();ctx.translate(-4,10);poly(v,ink,16);ctx.restore();poly(v,'#cb2827',14);ctx.save();ctx.translate(0,-5);poly(v,paint,3,'#fffaad');ctx.restore()}
 for(let i of [-1,1]){
  rect(128*i,-7,37*i,6,'#fff2a4');rect(125*i,6,22*i,4,'#fff2a4');rect(172*i,-7,8*i,6,'#fff2a4')
 }
 ctx.restore()
}
function controls(){
 rect(0,732,W,78,'#0e0a20ee');rect(0,732,W,2,'#75608995');
 for(let i=0;i<2;i++){
  let x=i?845:36,c=colors[i];
  text(playerTag(i),x+20,772,28,c,0,'center',1);
  x+=56;
  const groups=[['AD','左右','移动'],['W','上','跳'],['S','下','防'],['J','1','拳'],['K','2','腿'],['L','3','必杀']];
  let idx=0;
  for(const g of groups){
   for(let key of g[i]){
    let down=held.has(keys[i][idx++]);
    cut(x,755,34,34,3,down?c:'#514466');cut(x,755,34,30,3,down?c:'#e9e5f4');
    const ar='左右上下'.indexOf(key);
    if(ar<0)text(key,x+17,770,23,ink,0,'center',1);
    else{ctx.save();ctx.translate(x+17,770);ctx.rotate([Math.PI,0,-Math.PI/2,Math.PI/2][ar]);poly([-9,-2,0,-2,0,-8,9,0,0,8,0,2,-9,2],ink);ctx.restore()}
    x+=39
   }
   text(g[2],x+3,772,22,paper,0,'left');x+=g[2].length*22+11
  }
 }
}
// 君乐宝战队共用一张透明图集。不同包装的边缘和瓶盖高度略有差异。
const sponsorFrames=[[86,30,430,678],[609,30,430,678],[1125,16,435,692],[1652,37,446,671]];
const sponsorColors=['#ff92ad','#aff261','#87f1d7','#62caff'];
function drawCarton(id,x,y,width,angle){
 const [sx,sy,sw,sh]=sponsorFrames[id],height=width*sh/sw;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(sprites[54],sx,sy,sw,sh,-width/2,-height/2,width,height);
 ctx.restore();
}
function drawCartonShot(s){
 const color=sponsorColors[s.carton];
 for(let j=-1;j<=1;j++){
  const length=j?55:92;
  rect(s.x-s.d*13,s.y+j*17,-s.d*length,6,color+'aa');
  rect(s.x-s.d*(length+25),s.y+j*17,-s.d*10,6,color);
 }
 drawCarton(s.carton,s.x,s.y,59,s.d*.23);
}
function draw(){
 if(phase==='tower'){drawTower();return}
 if(phase==='adventure'){drawCase();return}
 if(phase==='select'){drawSelect();return}
 if(phase==='result'&&report){drawReport();return}
 ctx.save();
 if(shakeOn&&shake>.5){
  const power=Math.min(16,shake),zoom=1+Math.max(0,power-9)/700;
  ctx.translate(720+Math.round(Math.sin(tick*172)*power),405+Math.round(Math.cos(tick*230)*power*.55));
  ctx.scale(zoom,zoom);ctx.translate(-720,-405);
 }
 ctx.drawImage(arenaImage(),-10,-6,1460,822);
 rect(-10,-10,1460,210,grad(0,200,'#110a32bd','#120b3022','#120b3000'));
 rect(-10,555,1460,270,grad(555,235,'#160d2d00','#160d2d44','#10071cf5'));
 for(let n=0;n<19;n++){
  const t=tick*(1.1+n%3*.16)+n;
  const x=(n*293+tick*(32+n%6*8))%1540-50+18*Math.sin(t),y=(n*173+tick*(28+n%4*11))%790-45+9*Math.cos(t*2);
  if(y<320&&Math.abs(x-720)<320)continue;
  const flap=Math.sin(t*3),green=n%3?'#a4bd40':'#f6c647';
  ctx.save();ctx.globalAlpha=.82*clamp((720-y)/70,0,1);
  rect(x,y,8,3,green);rect(x+3,y+3*flap,5,3,'#779431');rect(x-3,y-3*flap,6,3,'#e1e86e');
  ctx.restore()
 }
 // 呼神护卫：护体光罩
 for(const p of players)if(p.dome>0){
  const R=DOME.radius,cx=p.x,cy=ground-p.y-150,a=Math.min(1,p.dome*step*3);
  ctx.save();
  ctx.globalAlpha=.30*a;
  const gr=ctx.createRadialGradient(cx,cy,R*.2,cx,cy,R*1.02);
  gr.addColorStop(0,'#7bffcd00');gr.addColorStop(.72,'#7bffcd44');gr.addColorStop(1,'#eafff6bb');
  ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(cx,cy,R*.94,R*1.06,0,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.9*a;
  for(let k=0;k<3;k++){
   const rr=R*(.9+.04*Math.sin(tick*3+k*1.7));
   ctx.strokeStyle=k?'#7bffcd99':'#eafff6dd';ctx.lineWidth=k?3:5;
   ctx.beginPath();ctx.ellipse(cx,cy,rr*.94,rr*1.06,0,0,Math.PI*2);ctx.stroke();
  }
  for(let k=0;k<10;k++){
   const ang=tick*.9+k*.6283;
   rect(cx+Math.cos(ang)*R*.9-3,cy+Math.sin(ang)*R*1.0-3,6,6,k%2?'#eafff6':'#9dffd8');
  }
  ctx.restore();
 }
 // 火箭推进器：沙坑 + 微型火箭 + 弹道
 for(const p of players){
  const r=p.rocket;if(!r)continue;
  const rx=r.x,by=ground;
  ctx.save();ctx.beginPath();ctx.ellipse(rx,by-2,152,26,0,0,Math.PI*2);ctx.fillStyle='#c89b4b';ctx.fill();
  ctx.strokeStyle='#8a6a2f';ctx.lineWidth=4;ctx.stroke();
  ctx.beginPath();ctx.ellipse(rx,by-9,118,17,0,0,Math.PI*2);ctx.fillStyle='#e6b862';ctx.fill();ctx.restore();
  const rb=by-16;
  if(!r.dead){
   poly([rx-30,rb-20,rx+30,rb-20,rx+21,rb-96,rx-21,rb-96],'#f2c53d');
   poly([rx-21,rb-96,rx+21,rb-96,rx,rb-134],'#e2483a');
   poly([rx-30,rb-22,rx-54,rb-2,rx-26,rb-8],'#2b2b33');
   poly([rx+30,rb-22,rx+54,rb-2,rx+26,rb-8],'#2b2b33');
   rect(rx-19,rb-66,38,15,'#f7f3e2');
   text('全国创新技能大赛',rx,rb-59,9,'#241d10',0,'center',1);
   rect(rx-42,rb-152,84,9,'#160d25');
   rect(rx-40,rb-150,80*clamp(r.hp/QIN.hp,0,1),5,r.hp>QIN.hp*.35?'#7bff8d':'#ff8a3d');
   text(Math.max(0,Math.ceil(r.hp))+' / '+QIN.hp,rx,rb-160,14,'#e9e2ff',4,'center',1);
  }else{
   poly([rx-34,rb-6,rx-10,rb-30,rx+14,rb-8,rx+34,rb-24,rx+30,rb-4],'#4a4038');
   poly([rx-18,rb-14,rx+6,rb-34,rx+22,rb-12],'#6a5a4a');
   text('已摧毁',rx,rb-56,16,'#ff9a6a',4,'center',1);
  }
 }
 for(const r of rockets){
  const big=r.big;
  ctx.save();
  if(big){
   ctx.translate(r.x,r.y);ctx.rotate(Math.atan2(r.vy,r.vx)+(r.vx<0?Math.PI:0));
   poly([-46,-16,26,-16,44,0,26,16,-46,16],'#e9e6f7');
   poly([26,-16,44,0,26,16],'#ff5b18');
   poly([-46,0,-74,-12,-46,-8],'#ffd24a');
   poly([-46,0,-74,12,-46,8],'#ffd24a');
   rect(-20,-6,30,12,'#ff3b2f');
  }else{
   ctx.translate(r.x,r.y);ctx.rotate(Math.atan2(r.vy,r.vx)+(r.vx<0?Math.PI:0));
   poly([-14,-7,10,-7,18,0,10,7,-14,7],'#ffd24a');
   poly([10,-7,18,0,10,7],'#ff7a1a');
   poly([-14,0,-26,-6,-14,-4],'#ff8a3d');
  }
  ctx.restore();
 }
 // 警察到场：巨型警车 + 两名制服警察押送
 for(const p of players)if(p.arr){
  const A=p.arr,t=A.t;
  // 警车进场 0 → 1.1s
  const e=clamp(t/1.1,0,1),ease=e*e*(3-2*e);
  const cx=A.carFrom+(A.carX-A.carFrom)*ease;
  const bounce=Math.sin(t*22)*2.2*(1-ease);
  ctx.save();ctx.translate(cx,ground+bounce);
  // 地面阴影
  ctx.fillStyle='#080b16cc';ctx.beginPath();ctx.ellipse(0,-6,262,26,0,0,Math.PI*2);ctx.fill();
  // 车身
  poly([-252,-96,252,-96,252,-14,-252,-14],'#f4f7ff');
  poly([-252,-58,252,-58,252,-14,-252,-14],'#1b2340');
  poly([-252,-96,-252,-14,-236,-14,-236,-96],'#20284a');
  // 车顶与车窗
  poly([-176,-96,-132,-166,132,-166,178,-96],'#eef2ff');
  poly([-156,-100,-120,-156,120,-156,158,-100],'#6fa8dc');
  poly([-6,-156,-6,-100],'#eef2ff');
  // 大灯 / 尾灯
  rect(-252,-92,26,20,'#fff6c4');rect(226,-92,26,20,'#fff6c4');
  rect(-252,-40,20,18,'#ff3b3b');rect(232,-40,20,18,'#ff3b3b');
  // 警灯闪烁
  const blink=Math.floor(t*9)%2;
  rect(-126,-186,100,26,'#0d1226');rect(26,-186,100,26,'#0d1226');
  ctx.globalAlpha=.95;rect(-120,-182,88,18,blink?'#ff2b2b':'#2a3a80');rect(32,-182,88,18,blink?'#2a3a80':'#ff2b2b');
  ctx.globalAlpha=.35;rect(-150,-196,340,40,blink?'#ff2b2b':'#2b6bff');
  ctx.globalAlpha=1;
  // 车轮
  for(const wx of [-166,168]){
   ctx.fillStyle='#0e1424';ctx.beginPath();ctx.arc(wx,-16,44,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#47527a';ctx.beginPath();ctx.arc(wx,-16,19,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#8d9bc4';ctx.lineWidth=3;ctx.beginPath();ctx.arc(wx,-16,30,0,Math.PI*2);ctx.stroke();
  }
  // 车门线 / 警徽 / 字样
  rect(-84,-96,4,82,'#c9d2ea');rect(84,-96,4,82,'#c9d2ea');
  ctx.fillStyle='#1b2340';ctx.beginPath();ctx.arc(-128,-76,15,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffd75a';ctx.beginPath();ctx.arc(-128,-76,9,0,Math.PI*2);ctx.fill();
  text('POLICE',0,-74,34,'#1b2340',0,'center',3);
  ctx.restore();

  // 警察：1.1s 后从车门下来，走到小勤两侧；2.5s 后押着他往车上走
  const walk=clamp((t-1.1)/.9,0,1);
  const escort=clamp((t-2.5)/1.7,0,1);
  for(const s2 of [-1,1]){
   const doorX=cx+s2*90;
   const standX=p.x+s2*84;
   const px=doorX+(standX-doorX)*walk;
   const px2=px+(A.carX+s2*120-px)*escort;
   const by=ground;
   ctx.save();ctx.globalAlpha=clamp((t-1.05)*5,0,1);
   // 腿
   rect(px2-15,by-56,12,56,'#1b2a55');rect(px2+3,by-56,12,56,'#1b2a55');
   rect(px2-18,by-8,18,10,'#0d1226');rect(px2+2,by-8,18,10,'#0d1226');
   // 制服身体
   rect(px2-21,by-122,42,68,'#233a7a');
   rect(px2-21,by-96,42,8,'#101a38');
   rect(px2-6,by-122,12,68,'#2d4a94');
   // 腰带 / 警徽
   rect(px2-21,by-84,42,9,'#0e1730');
   rect(px2-19,by-80,8,7,'#ffd75a');rect(px2+11,by-80,8,7,'#9adcff');
   rect(px2-16-s2*4,by-118,10,10,'#ffd75a');
   // 头 / 帽子
   rect(px2-14,by-156,28,34,'#e8c9a6');
   rect(px2-17,by-166,34,12,'#16224a');
   rect(px2-13,by-158,26,8,'#1b2a55');
   rect(px2-3,by-164,6,8,'#ffd75a');
   // 手（押送时伸向小勤）
   rect(px2+(escort>0?-s2*10:s2*8),by-110,14,9,'#e8c9a6');
   ctx.restore();
  }
  // 台词
  if(t>1.2&&t<4.2){
   const q=clamp(Math.min((t-1.2)*4,(4.2-t)*3),0,1);
   ctx.globalAlpha=q;cut(p.x-150,ground-286,300,44,6,'#120f27ef');
   text('警察：跟我们走一趟',p.x,ground-264,24,'#9adcff',2,'center',1);
   ctx.globalAlpha=1;
  }
 }
 // 猪肠姜：金条环绕 + 缝纫机 + 天中校服
 for(const p of players)if(p.pig){
  if(!p.sew){
   const n=8;
   for(let k=0;k<n;k++){
    const a=tick*1.5+k*(Math.PI*2/n);
    const rx=p.x+Math.cos(a)*SEW.barR,ry=ground-p.y-150+Math.sin(a)*46;
    const sz=30+10*Math.sin(a);
    ctx.save();ctx.translate(rx,ry);ctx.rotate(Math.sin(a)*.5);
    poly([-sz/2,-sz/4,sz/2,-sz/4,sz/2,sz/4,-sz/2,sz/4],'#ffd24a');
    poly([-sz/2,-sz/4,sz/2,-sz/4,sz/2,0,-sz/2,0],'#ffeaa0');
    ctx.restore();
   }
  }else{
   const sx=p.sew.x,by=ground;
   const mw=320,mh=Math.round(320*1.0578);
   ctx.save();
   ctx.beginPath();ctx.ellipse(sx,by-2,mw*0.42,14,0,0,Math.PI*2);ctx.fillStyle='#0b0e16bb';ctx.fill();
   ctx.globalAlpha=.97;
   ctx.drawImage(sprites[42],sx-mw*0.5,by-mh,mw,mh);
   ctx.globalAlpha=1;
   rect(sx-70,by-20,140,9,'#160d25');
   rect(sx-68,by-19,136*clamp(p.sew.chg/SEW.need,0,1),7,'#ffd75a');
   text(Math.floor(p.sew.chg)+' / '+SEW.need,sx,by-34,15,'#ffe9a8',4,'center',1);
   ctx.restore();
  }
 }
 for(const p of players)if(p.pin>0){
  const cx=p.x,cy=ground-p.y-150;
  ctx.save();
  poly([cx-42,cy-30,cx+42,cy-30,cx+52,cy+130,cx-52,cy+130],'#2f5fa8');
  poly([cx-42,cy-30,cx+42,cy-30,cx+40,cy+6,cx-40,cy+6],'#3a74c4');
  rect(cx-52,cy+64,104,10,'#1d3f74');
  rect(cx-6,cy-30,cx?12:12,160,'#264f8f');
  poly([cx-52,cy-58,cx-20,cy-44,cx-30,cy+130,cx-56,cy+130],'#2f5fa8');
  poly([cx+52,cy-58,cx+20,cy-44,cx+30,cy+130,cx+56,cy+130],'#2f5fa8');
  ctx.restore();
  text('束缚 '+Math.ceil(p.pin)+'s',cx,cy-76,20,'#9adcff',5,'center',1);
 }
 players.forEach(shadow);
 let order=players[0].dash||(!players[1].dash&&(players[0].action||players[1].stun))?[1,0]:[0,1];
 for(const i of order){
  const p=players[i];
  ctx.save();
  if(p.ban&&phase==='play')ctx.filter='grayscale(1)';
  person(p);ctx.restore();
 }
 if(phase==='play'||demo)for(const p of players)drawDuoEffects(p);
 for(const p of players)if(p.bao&&p.shield>0&&(!p.tower||p.shieldTicks))drawStarShield(p);
 for(const p of players)if(p.cuffed){
  const cx=p.x,cy=ground-p.y-150;
  ctx.save();ctx.strokeStyle='#8fd6ff';ctx.lineWidth=4;
  ctx.beginPath();ctx.ellipse(cx-26,cy+22,10,7,0,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.ellipse(cx+26,cy+22,10,7,0,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx-16,cy+22);ctx.lineTo(cx+16,cy+22);ctx.stroke();
  ctx.beginPath();ctx.ellipse(cx-16,cy+150,9,6,0,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.ellipse(cx+16,cy+150,9,6,0,0,Math.PI*2);ctx.stroke();
  ctx.restore();
  text('被逮捕',cx,cy-42,22,'#9adcff',6,'center',1);
 }

 if(phase==='play'&&picks[0]===picks[1])for(const p of players){
  cut(p.x-33,ground+6,66,32,4,ink);
  text(playerTag(p.i),p.x,ground+21,23,colors[p.i],0,'center',1);
 }
 for(let s of shots)if(s.carton!=null)drawCartonShot(s);else if(s.pulse)drawPulse(s);else if(s.bolt)drawBolt(s);else orb(s.x,s.y,s.i,1,s.d);
 fx.forEach(effect);
 if(training&&practice.boxes&&phase==='play')drawTrainingBoxes();
 ctx.restore();
 const cries=players.filter(p=>p.cry>=0).sort((a,b)=>a.cry-b.cry);
 if(cries[0]?.yaru){for(const q of cries)if(q.yaru&&q.form)formBanner(q)}
 else if(cries.length)shoutBanner(cries[0].cry,cries[1]?.cry===cries[0].cry?'双方':playerTag(cries[0].i),cries[0].role);
 players.forEach(hud);timer();
 if(relay)for(const i of [0,1])drawLineup(relay.teams[i],i,relay.teams[i].indexOf(picks[i]),false);
 if(phase==='home'&&!demo)vs();
 if(phase==='intro')text(counter>.64?(tower?'第 '+tower.floor+' 层':Q?caseNodes[Q.node]?.[0]||'复活赛':'ROUND '+round):'准备',720,401,83,paper,16,'center',4);
 if(phase==='play'&&counter>0&&!players.some(p=>p.cast||p.dash))text('开战!',720,396,84,gold,16,'center',4);
 if(phase==='ko'||phase==='result'){
  let result=phase==='result';
  text(result?(picks[0]===picks[1]?playerTag(win)+' ':'')+names[win]+' 获胜':win===-1?'平局':clock?'K.O.':'时间到',720,377,result?69:94,gold,14,'center',4);
  if(tower)text(win===0?'挑战成功':'挑战失败',720,470,44,win===0?qBlue:qPeach,6);
  else if(result||counter<1.6)text(score[0]+'  -  '+score[1],720,464,62,paper,12,'center',3)
 }
 if(tower)drawTowerHud();else if(Q)drawCaseCombat();else if(training&&phase==='play')drawPractice();else controls();
 const caster=players.find(p=>p.cast>0);
 if(caster?.claude)stampBanner(caster);
 if(caster?.bao)baoBanner(caster);
 if(caster?.lu)drawLuBanner(caster);
 if(caster?.fan)drawSpellBanner(caster);
 if(caster?.rider)motorCut(caster);
if(line?.id==='rider'&&!caster&&!cries.length&&phase!=='ko'&&tick-line.start<3.18){
  ctx.save();ctx.globalAlpha=clamp((3.18-(tick-line.start))*6,0,1);
  poly([431,157,1022,157,1003,218,412,218],'#120f27ef',4,gold);
  text('原价小4千，现价只有',806,187,35,paper,3,'right',1);
  text('2499！',822,185,47,gold,4,'left',2);
  ctx.restore()
 }

}
