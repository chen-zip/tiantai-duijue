'use strict';
// 根据每帧贴图的透明度计算轮廓。火焰在低分辨率网格中向上生长，随动作和朝向一起变换。
const flameMasks=new Map();
function flameMask(k){
 if(flameMasks.has(k))return flameMasks.get(k);
 const [x,y,w,h]=frames[0][k],cw=Math.round(w/4),ch=Math.round(h/4);
 const width=cw+32,height=ch+34;
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 c.drawImage(sprites[k>=9?4:0],x,y,w,h,16,30,cw,ch);
 const pixels=c.getImageData(0,0,width,height),src=pixels.data;
 const distance=new Float32Array(width*height);
 for(let n=0;n<distance.length;n++)distance[n]=src[4*n+3]>120?0:100;
 // 火舌向上蔓延得比横向远。只计算一次距离场，逐帧更新的是颜色和流动的边界。
 for(let row=1;row<height;row++)for(let col=1;col<width;col++){
  const i=row*width+col;
  distance[i]=Math.min(distance[i],distance[i-1]+2,distance[i-width]+6);
 }
 for(let row=height-2;row>=0;row--)for(let col=width-2;col>=0;col--){
  const i=row*width+col;
  distance[i]=Math.min(distance[i],distance[i+1]+2,distance[i+width]+.66,distance[i+width+1]+1.05);
 }
 for(let i=1;i<distance.length;i++)distance[i]=Math.min(distance[i],distance[i-1]+2);
 const mask={canvas,c,pixels,distance,cw,ch,width,height,frame:-1};
 flameMasks.set(k,mask);return mask;
}
function paintHeat(mask,frame){
 if(mask.frame===frame)return;
 mask.frame=frame;
 const {c,pixels,distance,width,height}=mask,buf=pixels.data;
 const t=frame*.29;
 for(let y=0;y<height;y++){
  const shift=1.3*Math.sin(y*.32+t)+.7*Math.sin(y*.58+t*1.87);
  for(let x=0;x<width;x++){
   const i=y*width+x,d=distance[i],j=i*4;
   if(d>20||!d){buf[j+3]=0;continue}
   const u=x+shift;
   const f=9+3.8*Math.sin(u*.62+t*.53)+2.7*Math.sin(u*.27-y*.11-t*.54)+
     1.9*Math.cos(u*1.53+y*.17+t*1.5)+1.8*Math.sin(y*.67+t*2);
   const heat=1-d/Math.max(4,f);
   if(heat<=0){buf[j+3]=0;continue}
   buf[j]=255;
   buf[j+1]=heat>.83?242:heat>.68?194:heat>.43?112:heat>.2?57:29;
   buf[j+2]=heat>.83?122:heat>.68?34:8;
   buf[j+3]=heat>.43?253:heat>.2?221:161;
  }
 }
 c.putImageData(pixels,0,0);
}
function drawAura(k,left,top,w,h,p){
 const mask=flameMask(k),f=Math.floor(tick*30),sx=w/mask.cw,sy=h/mask.ch;
 paintHeat(mask,f);
 ctx.save();
 const glow=ctx.createRadialGradient(0,top+h*.51,12,0,top+h*.51,h*.69);
 glow.addColorStop(0,'#ffcc4ba8');glow.addColorStop(.63,'#ff63114d');glow.addColorStop(1,'#f6250000');
 rect(-h*.75,top-h*.23,h*1.5,h*1.5,glow);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(mask.canvas,left-16*sx,top-30*sy,mask.width*sx,mask.height*sy);
 if(!p.y){
  for(let n=0;n<2;n++){
   ctx.beginPath();ctx.ellipse(0,ground-4,147+6*n,18+4*n,0,0,Math.PI*2);
   ctx.lineWidth=3;ctx.strokeStyle=n?'#ff512384':'#ffcd57df';ctx.stroke();
  }
 }
 for(let j=0;j<33;j++){
  const a=(tick*(.72+j%4*.1)+j*.127)%1;
  const px=(j%2?1:-1)*(100+44*Math.cos(j*5)+13*Math.sin(a*12+j))+a*28*Math.sin(j*29);
  const py=top+h-(h+86)*a;
  ctx.globalAlpha=Math.min(1,(1-a)*4);
  rect(px,py,3+j%4,5+(j*7)%11,['#ff410b','#ff9d15','#ffe974'][j%3]);
 }
 ctx.restore();
}

// 位置是相对脚底中心的手套或鞋尖。火焰最远端跟随同一招式的实际攻击判定。
const anchors={punch:[182,293,8,-10],kick:[235,274,23,-28],hook:[67,360,79,40],air:[211,166,-13,25]};
const fireCurve=(u,arc,turn)=>u*turn+4*u*(1-u)*arc;
function flameContact(p,m,dist){
 const [x,h,arc,turn]=anchors[m];
 const f=clamp((dist-x)/(reachFor(p,m)-30-x),0,1);
 return h-fireCurve(f,arc,turn);
}
function drawEnchant(p,k,floor){
 if(k!==3&&k!==4&&k!==13&&k!==15)return;
 const a=moves[p.action],t=Math.floor(tick*40)*.37;
 const fade=clamp(1-(p.age-a.end)/.060,0,1);
 if(!fade)return;
 const [x,h,arc,turn]=anchors[p.action],y=floor-h;
 const reach=reachFor(p,p.action)-30;
 const length=(reach-x)*clamp(1+(p.age-a.wind)/.036,.18,1)*fade;
 const size=k===4||k===15?41:34;
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=fade;
 const halo=ctx.createRadialGradient(0,0,2,0,0,98);
 halo.addColorStop(0,'#fffaaaed');halo.addColorStop(.46,'#ff6e108c');halo.addColorStop(1,'#ff2a0000');
 rect(-98,-98,196,196,halo);
 const curve=u=>fireCurve(u,arc,turn);
 const pixel=n=>Math.round(n/3)*3;
 for(let layer=0;layer<4;layer++){
  const s=[1,.8,.52,.27][layer],col=['#e93607','#ff760d','#ffcd24','#fffcd1'][layer];
  const pts=[];
  for(let side of [1,-1]){
   for(let j=0;j<=32;j++){
    const u=side===1?j/32:1-j/32;
    const noise=.17*Math.sin(28*u-2*t+side)+.1*Math.cos(67*u-t+side);
    const radius=size*(1-u)**.64*s*(1+noise);
    pts.push(pixel(length*u),pixel(curve(u)+side*radius));
   }
   if(side===-1){
    pts.push(-22*s,-30*s,-71*s,-42*s,-45*s,-19*s,-92*s,-6*s,-38*s,5*s,-65*s,23*s,-25*s,19*s);
   }
  }
  poly(pts,col);
 }
 for(let j=0;j<14;j++){
  const f=(j*.37+t*.119)%1,sy=j%2?1:-1;
  const px=length*f,py=curve(f)+sy*(size*(1-f)+10+j%4*5);
  rect(px,py,7+j%5*3,3+j%4,j%3?'#ffe45b':'#ff4e08');
 }
 ctx.restore();
}
function rageStatus(p){
 const x=p.i?W-502:45,y=155;
 cut(x-4,y-4,465,60,7,ink);
 cut(x,y,457,52,5,grad(y,52,'#7d261e','#321428'));
 rect(x+4,y+45,Math.ceil(449*p.rage/RAGE.duration),4,'#ffa021');
 poly([x+22,y+37,x+11,y+26,x+18,y+13,x+20,y+20,x+27,y+4,x+37,y+25,x+32,y+35],'#ff6d16');
 poly([x+18,y+31,x+23,y+23,x+25,y+28,x+30,y+19,x+32,y+32,x+26,y+38],'#ffe654');
 text('狂暴',x+47,y+21,25,gold,2,'left',1);
 text('伤害 +25%   距离 +50%',x+112,y+21,22,paper,2,'left');
 text((Math.ceil(p.rage*step*10)/10).toFixed(1)+' 秒',x+440,y+21,24,gold,2,'right',1);
}

// 战斗按 120 Hz 固定步长推进。演出、暂停和双方共用的命中停顿不消耗变身时间。
// 动作裁框按战斗图、移动图的顺序排列。第五项是水平重心，第六项为场上显示高度。
const luFrames=[
 [
  [30,62,365,332,.406,324],[477,9,283,386,.475,381],[858,31,358,365,.26,360],
  [82,479,233,324,.48,299],[474,437,288,366,.54,345],[861,420,355,298,.36,279],
  [12,1058,396,141,.5,142],[494,842,256,400,.50,397],[875,867,336,374,.49,358],
  [33,16,349,392,.48,338],[502,15,202,393,.40,351],[857,15,353,382,.47,336],
  [109,425,199,347,.49,290],[447,455,335,370,.46,336],[915,424,212,404,.40,361],
  [60,942,298,305,.50,267],[485,836,251,411,.48,386],[865,858,333,389,.49,356]
 ],[
  [25,43,391,355,.394,365],[456,8,318,390,.48,411],[840,24,390,380,.261,392],
  [56,471,290,341,.49,343],[433,449,356,364,.53,374],[847,425,380,315,.35,311],
  [7,1063,406,149,.5,167],[465,847,302,395,.5,421],[853,846,360,396,.49,408],
  [24,14,360,371,.48,374],[492,14,256,371,.40,385],[869,14,369,361,.47,370],
  [69,420,268,356,.50,325],[452,446,342,361,.47,374],[890,420,287,397,.40,397],
  [20,938,345,306,.5,299],[473,838,290,409,.5,418],[873,844,351,401,.49,394]
 ]
];
function luPose(p){
 if(phase==='ko'||phase==='result'){
  if(win===-1)return 17;
  if(phase==='ko'&&counter>=2.12)return win===p.i?17:4;
  return win===p.i?7:6;
 }
 if(p.cast||p.bear>LU.duration-24&&!p.action&&!p.stun&&!p.guard&&Math.abs(p.speed)<64&&!p.y)return 8;
 if(phase==='intro'&&counter>.62)return 16;
 if(p.stun)return 4;
 if(p.guard)return 3;
 const a=p.age;
 switch(p.action){
  case 'punch':return a<.075?13:a<.232?0:17;
  case 'hook':return a<.092?13:a<.30?1:17;
  case 'kick':return a<.14?14:a<.39?2:14;
  case 'air':return a<.068?12:a<.35?5:12;
 }
 if(p.y>0)return 12;
 if(p.land)return 15;
 if(Math.abs(p.speed)>64)return [9,10,11,10][Math.floor(p.walk*6)%4];
 return 17;
}
function drawLu(p){
 const b=Number(p.bear>0),k=luPose(p);
 let [x,y,w,h,c,height]=luFrames[b][k];
 let img=sprites[9+2*b+Number(k>=9)];
 if(phase==='home'&&k===17){
  img=sprites[8];
  [x,y,w,h,c,height]=b?[947,20,701,859,.49,394]:[117,90,627,786,.49,356];
 }
 const width=Math.round(height*w/h);
 const bounce=k===17?Math.round(3*Math.sin(tick*5.6)):0;
 const floor=Math.round(ground-p.y),top=floor-height+bounce-(k===5?34:0);
 const left=-Math.round(width*c);
 ctx.save();ctx.translate(Math.round(p.x),0);ctx.scale(p.face,1);
 if(b){
  for(let i=0;i<17;i++){
   const u=(tick*.68+i*.217)%1;
   const px=(i%2?1:-1)*(96+Math.sin(i*17+tick*3)*38+u*49);
   ctx.globalAlpha=.86*Math.sin(u*Math.PI);
   rect(px,floor-u*height,3+i%4,5+i%8,i%3?'#ff9814':'#fff48e');
  }
  ctx.globalAlpha=1;
 }
 if(p.flash>.04&&phase==='play')ctx.filter='brightness(1.52) saturate(.75)';
 ctx.imageSmoothingEnabled=true;
 ctx.drawImage(img,x,y,w,h,left,top,width,height);
 ctx.restore();
 if(p.action&&phase==='play'&&(k===0||k===2||k===5)&&p.age<moves[p.action].end){
  const px=p.x+p.face*(k===0?182:229),py=top+height*(k===0?.31:k===2?.32:.7);
  for(let j=0;j<4;j++)rect(px-p.face*(100+j*20),py+j*12,p.face*(85+j*9),j%2?3:5,j%2?'#fff6d5af':b?'#ff9822bd':'#39dfffb0');
 }
 if(phase==='home'||phase==='intro'){
  const ax=p.x-p.face*91,ay=top-29+Math.round(4*Math.sin(tick*3));
  text(playerTag(p.i),ax,ay,36,colors[p.i],8,'center',2);
  poly([ax-10,ay+24,ax+10,ay+24,ax,ay+34],colors[p.i],6);
 }
 if(p.noteT>0&&phase==='play')text(p.note,p.x,Math.max(182,top-35),26,gold,6);
}
function luStatus(p){
 const x=p.i?W-453:48,y=156;
 cut(x-4,y-4,413,57,7,ink);cut(x,y,405,49,5,'#39213b');
 rect(x+5,y+43,Math.ceil(395*p.bear/LU.duration),4,'#ffc32a');
 rect(x+17,y+17,23,17,gold);rect(x+21,y+8,15,11,gold);
 rect(x+25,y+12,7,5,ink);rect(x+27,y+22,4,8,ink);
 text('最低 1 血',x+52,y+20,22,'#ffe078',2,'left',1);
 text('攻速 +30%',x+166,y+20,22,paper,2,'left');
 text((Math.ceil(p.bear*step*10)/10).toFixed(1)+' 秒',x+383,y+20,25,gold,2,'right',1);
}
function domeStatus(p){
 const x=p.i?W-453:48,y=156;
 cut(x-4,y-4,413,57,7,ink);cut(x,y,405,49,5,'#123a33');
 rect(x+5,y+43,Math.ceil(395*Math.max(0,p.dome)/DOME.duration),4,'#7bffcd');
 rect(x+15,y+17,29,17,'#7bffcd');rect(x+19,y+9,21,29,'#7bffcd');
 rect(x+24,y+16,11,15,'#123a33');rect(x+21,y+12,5,4,'#eafff6');
 text('攻速+20%',x+52,y+20,22,'#c8ffe8',2,'left',1);
 text('范围+30%',x+172,y+20,22,paper,2,'left');
 text((Math.ceil(p.dome*step*10)/10).toFixed(1)+' 秒',x+383,y+20,25,gold,2,'right',1);
}
function yaruStatus(p){
 const frozen=p.freeze>0,left=frozen?p.freeze:p.slow,total=frozen?YARU.freeze:YARU.slow;
 const x=p.i?W-453:48,y=156;
 cut(x-4,y-4,413,57,7,ink);cut(x,y,405,49,5,'#3d2c11');
 rect(x+5,y+43,Math.ceil(395*Math.max(0,left)/total),4,'#ffd75a');
 // 金环图标
 rect(x+15,y+17,29,17,'#ffd75a');rect(x+19,y+9,21,29,'#ffd75a');
 rect(x+24,y+16,11,15,'#3d2c11');rect(x+21,y+12,5,4,'#fff8d0');
 text(frozen?'硬控3秒':'儒雅减速',x+52,y+20,22,'#ffe078',2,'left',1);
 text('攻速 -30%',x+166,y+20,22,paper,2,'left');
 text((Math.ceil(Math.max(0,left)*10-1e-8)/10).toFixed(1)+' 秒',x+383,y+20,25,gold,2,'right',1);
}
function drawLuBanner(p){
 const t=(LU.cut-p.cast)*step;
 const q=clamp(Math.min(t/.085,p.cast*step/.095),0,1);
 ctx.save();rect(0,0,W,H,'rgba(12,6,27,'+(.67*q)+')');
 ctx.translate(W/2,402);ctx.transform(1,-.047,0,1,0,0);
 ctx.scale(1,Math.max(.001,q));ctx.translate(-W/2,0);
 rect(-10,-204,W+20,408,ink);rect(-10,-197,W+20,394,'#ffb231');
 rect(-10,-190,W+20,380,grad(-190,380,'#60213d','#231236','#140c29','#621b20'));
 ctx.save();ctx.beginPath();ctx.rect(0,-190,W,380);ctx.clip();
 for(let i=0;i<72;i++){
  const x=610+(i*121+t*1300)%1100,y=-190+i*67%380;
  rect(x,y,45+i*41%277,2+i%6,i%4?'#fc4b251e':'#ffad3f69');
 }
 ctx.save();ctx.beginPath();ctx.moveTo(0,-190);ctx.lineTo(814,-190);
 ctx.lineTo(742,190);ctx.lineTo(0,190);ctx.closePath();ctx.clip();
 const width=825+Math.floor(t*9);
 ctx.drawImage(sprites[13],-10,-width*.248,width,width/2);
 ctx.restore();
 poly([813,-190,835,-190,763,190,741,190],'#ff961b');
 poly([815,-190,824,-190,752,190,743,190],'#fff6ab');
 ctx.translate(1114,0);ctx.transform(1,0,-.14,1,0,0);
 const who=players.every(q=>q.lu&&q.cast>0)?'双方':playerTag(p.i);
 text(who+'  鹿鸽   /   必杀',0,-116,34,'#fff1bb',8,'center',2);
 const pop=1+.18*Math.exp(-12*t);
 ctx.scale(pop,pop);
 text('拜糗拜糗',0,-12,119,grad(-78,130,'#fffef2','#ffe64b','#ff7215'),18,'center',5);
 cut(-236,78,472,60,9,'#170e26');
 text('6 秒内最低 1 血   攻速 +30%',0,106,29,'#ffdb68',2,'center',1);
 ctx.restore();ctx.restore();
}


// 演出与骑乘计时沿用原作的 120 Hz 战斗时钟。暂停、演出、命中停顿不耗时。
// 每组为裁框 x、y、宽、高、水平支点占比、游戏中显示高度。
// 图集先战斗后移动。支点随攻击重心变化，保证扎地的脚和骑乘时的臀部稳定。
const fanFrames=[
 [
  [37,31,354,384,.414,354],[464,5,309,409,.48,386],[873,30,368,386,.25,363],
  [48,474,276,347,.48,303],[471,436,299,385,.51,350],[863,430,370,319,.35,287],
  [13,1054,410,160,.5,149],[485,834,264,413,.51,392],[831,857,388,390,.5,366],
  [39,21,379,388,.512,338],[449,17,300,396,.57,348],[845,20,389,375,.50,333],
  [34,430,302,357,.57,300],[442,437,358,392,.5,349],[844,427,316,403,.54,368],
  [50,908,320,342,.52,281],[445,834,310,415,.57,385],[857,840,349,410,.54,364]
 ],[
  [23,9,432,329,.52,316],[532,14,470,323,.48,310],[1052,7,442,329,.52,316],
  [17,354,382,315,.59,309],[500,358,508,310,.39,301],[1047,349,476,320,.38,309],
  [24,710,451,304,.53,287],[526,691,467,323,.54,314],[1038,682,469,338,.53,325],
  [37,9,449,341,.532,322],[538,4,447,344,.532,325],[1038,22,455,325,.532,307],
  [26,362,468,277,.50,266],[524,369,475,263,.50,253],[1023,367,478,259,.50,249],
  [42,651,456,363,.53,333],[512,692,462,289,.48,278],[1016,668,497,334,.49,313]
 ]
];
function fanPose(p){
 if(phase==='ko'||phase==='result'){
  if(win===-1)return 17;
  if(phase==='ko'&&counter>=2.12)return win===p.i?17:4;
  return win===p.i?7:6;
 }
 const a=p.age;
 if(p.ride){
  if(p.stun)return 7;
  if(p.guard)return 6;
  if(p.action==='bolt')return a<.078?0:a<.224?1:2;
  if(p.action==='sweep')return a<.162?3:a<.294?4:a<.446?5:17;
  if(p.y>0)return p.vy>0?15:16;
  if(p.land||p.speed*p.face < -100)return 17;
  if(Math.abs(p.speed)>64)return [12,13,14,13][Math.floor(p.walk*4)%4];
  return [9,10,9,11][Math.floor(tick*4)%4];
 }
 if(p.cast)return 8;
 if(phase==='intro'&&counter>.62)return 16;
 if(p.stun)return 4;
 if(p.guard)return 3;
 switch(p.action){
  case 'punch':return a<.075?13:a<.232?0:17;
  case 'hook':return a<.092?13:a<.30?1:17;
  case 'kick':return a<.14?14:a<.39?2:14;
  case 'air':return a<.068?12:a<.35?5:12;
 }
 if(p.y>0)return 12;
 if(p.land)return 15;
 if(Math.abs(p.speed)>64)return [9,10,11,10][Math.floor(p.walk*6)%4];
 return 17;
}
function star(x,y,size,color){
 const r=size*.29;
 poly([x,y-size,x+r,y-r,x+size,y,x+r,y+r,x,y+size,x-r,y+r,x-size,y,x-r,y-r],color);
}
function drawFan(p){
 const flying=p.ride>0,k=fanPose(p);
 let [x,y,w,h,c,height]=fanFrames[+flying][k];
 let img=sprites[15+2*(+flying)+(k>=9?1:0)];
 if(phase==='home'&&!flying&&!p.cast){
  img=sprites[14];[x,y,w,h,c,height]=[48,4,617,874,.514,368];
 }else if(flying&&p.ride>FAN.duration-27&&!p.action&&!p.stun&&!p.guard&&!p.y&&Math.abs(p.speed)<64){
  img=sprites[14];[x,y,w,h,c,height]=[668,28,1106,731,.54,305];
 }
 const width=Math.round(height*w/h);
 const lift=flying?Math.round(39+6*Math.sin(5.45*tick))+(k===4?18:0):k===5?34:0;
 const floor=Math.round(ground-p.y-lift);
 const top=floor-height+(!flying&&k===17?Math.round(3*Math.sin(tick*5.6)):0);
 ctx.save();ctx.translate(Math.round(p.x),0);ctx.scale(p.face,1);
 if(flying){
  for(let j=0;j<13;j++){
   const f=(tick*1.2+j*.271)%1;
   const sx=-137-f*132,sy=floor-60+Math.sin(3*j+tick*4)*24+42*f;
   star(sx,sy,Math.sin(f*Math.PI)*(3+j%6),j%3?'#83ffcb':'#ffe581');
  }
  if(k===4||k===5){
   ctx.save();ctx.translate(0,floor-86);ctx.lineCap='round';
   for(let j=0;j<3;j++){
    ctx.beginPath();ctx.ellipse(0,0,298+j*11,158+j*12,-.2,k===4?-.23:-1.1,k===4?1.72:.48);
    ctx.strokeStyle=['#59ffb8b8','#fff7af','#ffbf49cc'][j];ctx.lineWidth=12-j*4;ctx.stroke();
   }
   ctx.restore();
  }
 }
 if(p.flash>.04&&phase==='play')ctx.filter='brightness(1.5) saturate(.76)';
 ctx.imageSmoothingEnabled=true;
 ctx.drawImage(img,x,y,w,h,-Math.round(width*c),top,width,height);
 ctx.restore();
 if(!flying&&p.action&&phase==='play'&&(k===0||k===2||k===5)&&p.age<moves[p.action].end){
  const px=p.x+p.face*(k===0?188:236),py=top+height*(k===0?.30:k===2?.36:.67);
  for(let j=0;j<4;j++)rect(px-p.face*(100+j*20),py+j*11,p.face*(85+j*9),j%2?3:5,j%2?'#fff7debc':'#64ffcaba');
 }
 if(phase==='home'||phase==='intro'){
  const ax=p.x-p.face*91,ay=top-30+Math.round(4*Math.sin(tick*3));
  text(playerTag(p.i),ax,ay,36,colors[p.i],8,'center',2);
  poly([ax-10,ay+24,ax+10,ay+24,ax,ay+34],colors[p.i],6);
 }
 if(p.noteT>0&&phase==='play')text(p.note,p.x,Math.max(180,top-34),26,gold,6);
}
function drawSpellTimer(p){
 ctx.save();if(p.i)ctx.translate(W-516,0);
 const seconds=(Math.ceil(p.ride*step*10)/10).toFixed(1);
 const col=p.ride<=240?gold:FAN.mint;
 cut(42,151,432,60,7,ink);cut(46,155,424,52,5,'#082738');
 star(70,176,12,col);
 text((p.i?'1':'J')+' 魔法弹',92,176,23,paper,2,'left',1);
 text((p.i?'2':'K')+' 扫帚摆尾',208,176,23,paper,2,'left',1);
 text(seconds+' 秒',450,176,24,col,2,'right',1);
 rect(51,199,Math.ceil(414*p.ride/FAN.duration),5,col);
 ctx.restore();
}
function drawBolt(s){
 ctx.save();ctx.translate(s.x,s.y);ctx.scale(s.d,1);
 const g=ctx.createRadialGradient(0,0,3,0,0,62);
 g.addColorStop(0,'#efffff');g.addColorStop(.44,'#19ff92af');g.addColorStop(1,'#23ffa000');
 rect(-62,-62,124,124,g);
 for(let i=-3;i<4;i++){
  const d=79+Math.sin(i*5+30*tick)*32;
  rect(-d,i*6,d,4,i%2?'#50f899be':'#fff9c292');
 }
 for(let j=0;j<3;j++){
  const v=[];
  for(let i=0;i<24;i++){
   const angle=i*Math.PI/12+tick*7,r=30+(i%2?0:5)-j*7;
   v.push(Math.round(Math.cos(angle)*r),Math.round(Math.sin(angle)*r));
  }
  poly(v,['#063740','#23f68c','#effff5'][j]);
 }
 star(1,0,34,'#ffffc1');star(-48,-17,7,'#fffabc');star(-62,12,6,'#c8fff2');
 ctx.restore();
}
function drawSpellBanner(p){
 const age=(FAN.cut-p.cast)*step;
 const reveal=clamp(Math.min(age/.08,p.cast*step/.11),0,1);
 ctx.save();
 rect(0,0,W,H,'rgba(4,7,24,'+(.69*reveal)+')');
 ctx.translate(0,438);ctx.transform(1,-.05,0,1,0,0);
 ctx.scale(1,Math.max(.001,reveal));
 rect(-8,-218,W+16,436,ink);rect(-8,-211,W+16,422,FAN.mint);
 rect(-8,-204,W+16,408,grad(-204,408,'#055346','#041d29','#0a1027','#064c3f'));
 for(let i=0;i<63;i++){
  const x=700+(i*111+age*1150)%890,y=-193+(i*53)%376;
  rect(x,y,32+i*32%235,2+i%5,i%3?'#47ff9f29':'#def89952');
 }
 ctx.save();ctx.beginPath();
 ctx.moveTo(0,-204);ctx.lineTo(850,-204);ctx.lineTo(774,204);ctx.lineTo(0,204);
 ctx.closePath();ctx.clip();
 const w=862+Math.round(24*age);
 ctx.drawImage(sprites[19],-8,-w/4,w,w/2);ctx.restore();
 poly([849,-204,873,-204,797,204,773,204],'#12d483');
 poly([850,-204,860,-204,784,204,774,204],'#faffd9');
 ctx.translate(1110,0);ctx.transform(1,0,-.14,1,0,0);
 const who=players.every(q=>q.fan&&q.cast>0)?'双方':playerTag(p.i);
 text(who+'  汤姆·凡德尔   /   必杀',0,-121,31,'#d4fff0',8,'center',2);
 const pop=1+.15*Math.exp(-age*10);
 ctx.scale(pop,pop);
 text('啃大瓜',0,-12,139,grad(-90,156,'#fffdeb','#b4ffd4','#15efa0'),18,'center',5);
 star(-235,-45,16,gold);star(235,23,13,gold);
 cut(-216,83,432,60,9,'#051423');
 text('魔法扫帚   10 秒',0,111,32,'#ffe775',2,'center',1);
 ctx.restore();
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
function sparks(x,y,color,n,style='hit',d=1){
 fx.push({x,y,color,type:style,t:0,ttl:style==='ring'?.33:.22,d});
 for(let i=0;i<n;i++){
  let a=Math.random()*Math.PI*2,v=110+Math.random()*470;
  fx.push({x,y,color:i%3?color:'#fffadc',type:'spark',t:0,ttl:.14+Math.random()*.28,vx:Math.cos(a)*v+d*95,vy:Math.sin(a)*v-80,size:3+Math.random()*6})
 }
}
function dust(p){for(let j=0;j<8;j++)fx.push({x:p.x+(Math.random()-.5)*140,y:ground-4,type:'dust',t:0,ttl:.2+Math.random()*.2,vx:(Math.random()-.5)*400,vy:-Math.random()*106,size:5+Math.random()*15})}
