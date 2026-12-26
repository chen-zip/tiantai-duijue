'use strict';
const BAO=9, BAO_CUT=102, BAO_HEIGHT=334;
const baoSkin=[0,0], draftSkin=[0,0];
const baoPose=[0,1,2,3,4,5,6,7,8,1,0,1,0,9,6,10,2,11];
function baoFrame(p,k){
 const sheet=baoFrames[p.skin],frame=sheet[baoPose[k]];
 return {frame,scale:BAO_HEIGHT/sheet[0][3]};
}
function baoPortrait(skin,flip,x,y,size,target=ctx){
 target.save();target.translate(x+(flip?size:0),y);target.scale(flip?-1:1,1);
 target.fillStyle=grad(0,size,skin?'#18386c':'#811546',skin?'#69e5ff':'#ff9557');target.fillRect(0,0,size,size);
 target.drawImage(sprites[43+skin],skin?78:86,6,196,196,0,0,size,size);
 target.restore()
}

// 脉冲共用普通弹道的飞行、对消、护罩和格挡逻辑。前两发轻推，末发击飞。
function emitPulse(p){
 if(p.pulses>=3||p.age<moves.wave.wind+p.pulses*.165)return;
 const pulse=++p.pulses;
 shots.push({x:p.x+123*p.face,y:ground-[0,173,197,155][pulse],i:p.i,d:p.face,pulse});
 p.dx=-p.face*(pulse===3?210:55);
 sound('pulse'+pulse);
 if(pulse===3){
  if(p.signature)for(const offset of [20,90])shots.push({x:p.x-offset*p.face,y:ground-180,i:p.i,d:p.face,pulse:1});
  startStarShield(p)
 }
}
// 末发离手时启动，护盾耗尽不提前结束霸体。计时单位为 120 Hz 战斗帧。
const STAR_SHIELD={hp:24,duration:Math.round(5/step),armor:Math.round(1.2/step)};
function startStarShield(p){
 if(!p.tower||p.shield<STAR_SHIELD.hp){
  p.shield=STAR_SHIELD.hp;p.shieldTicks=STAR_SHIELD.duration;
 }
 p.armor=Math.max(p.armor,STAR_SHIELD.armor);
 sparks(p.x,ground-p.y-155,'#bc96ff',18,'ring',p.face);
 sound('starShield')
}
// 在格挡、狂暴等修正之后吸收伤害，破盾的剩余伤害照常扣血。
function absorbShield(p,amount){
 if(!p.shield||amount<=0)return amount;
 const absorbed=Math.min(p.shield,amount);
 p.shield-=absorbed;
 if(!p.shield){
  p.shieldTicks=0;
  sparks(p.x,ground-p.y-158,'#ebbfff',21,'ring',p.face);
  sound('starBreak')
 }
 return amount-absorbed
}
function drawStarShield(p){
 const ratio=p.shield/STAR_SHIELD.hp,armored=p.armor>0;
 const rim=armored?'#ffe388':'#cdbaff';
 ctx.save();ctx.translate(Math.round(p.x),ground-p.y-161);
 ctx.scale(1,1.18);
 const halo=ctx.createRadialGradient(0,0,85,0,0,160);
 halo.addColorStop(0,'#7e59ff00');halo.addColorStop(.84,'#7c58ff32');halo.addColorStop(1,'#caabff97');
 ctx.globalAlpha=.66+.34*ratio;
 ctx.beginPath();ctx.arc(0,0,155,0,Math.PI*2);ctx.fillStyle=halo;ctx.fill();
 ctx.lineWidth=3;ctx.strokeStyle='#9861ff';ctx.stroke();
 ctx.rotate(tick*.55);
 for(let j=0;j<6;j++){
  ctx.rotate(Math.PI/3);
  ctx.beginPath();ctx.arc(0,0,149,.065,Math.PI/3-.065);
  ctx.lineWidth=4;ctx.strokeStyle=rim;ctx.stroke();
  const r=149,b=9+2*Math.cos(tick*7+j);
  poly([r-b,0,r-3,-3,r,-b*1.4,r+3,-3,r+b,0,r+3,3,r,b*1.4,r-3,3],'#fffcea',3,rim)
 }
 ctx.restore()
}
function shieldMeter(p,x){
 const ratio=p.shield/STAR_SHIELD.hp,time=(Math.ceil(p.shieldTicks*step*10)/10).toFixed(1);
 cut(x-146,114,292,32,5,ink);
 rect(x-141,119,282,22,'#372559');
 rect(x-141,119,Math.round(282*ratio),22,'#8851de');
 rect(x-141,119,Math.round(282*ratio),3,'#ecceff');
 text('星盾 '+Math.ceil(p.shield),x-125,130,20,paper,3,'left',1);
 text(time+'s',x+123,130,20,paper,3,'right',1)
}

function drawPulse(s){
 const r=s.pulse===3?46:32;
 ctx.save();ctx.translate(s.x,s.y);ctx.scale(s.d,1);
 const halo=ctx.createRadialGradient(0,0,0,0,0,r*2);
 halo.addColorStop(0,'#ffffff');halo.addColorStop(.43,'#b38bff');halo.addColorStop(1,'#771eff00');
 rect(-r*2,-r*2,4*r,4*r,halo);
 for(let n=-2;n<=2;n++){
  const w=r*(2.7+.45*Math.cos(tick*26+n));
  rect(-w,n*10,w,4,n%2?'#a86aff':'#ffeaff')
 }
 ctx.rotate(tick*5);
 poly([0,-r,r*.27,-r*.27,r,0,r*.27,r*.27,0,r,-r*.27,r*.27,-r,0,-r*.27,-r*.27],'white',7,'#7739d7');
 ctx.restore()
}
function baoBanner(p){
 const t=1-p.cast/BAO_CUT;
 ctx.save();ctx.translate(720,393);ctx.transform(1,-.045,0,1,0,0);
 ctx.scale(1,clamp(Math.min(t*14,(1-t)*14),.02,1));
 rect(-730,-140,1460,280,ink);rect(-730,-132,1460,264,'#ffd2ff');
 rect(-730,-126,1460,252,grad(-126,252,'#6827a3','#221340','#5428ac'));
 for(let j=0;j<32;j++)rect((t*1300+j*355)%1580-842,(j*79)%242-121,100+j%6*36,3,'#fffaff44');
 // 选用出招帧做横幅，保留角色周围的透明背景。
 ctx.save();ctx.beginPath();ctx.rect(-730,-126,1460,252);ctx.clip();
 poly([-730,-126,-140,-126,-265,126,-730,126],p.skin?'#204998':'#921e60');
 poly([-158,-126,-147,-126,-272,126,-283,126],'#ffd7fe');
 const [x,y,w,h]=baoFrames[p.skin][5],scale=1.45+.08*t;
 ctx.drawImage(sprites[43+p.skin],x,y,w,h,-595,-121,w*scale,h*scale);
 ctx.restore();
 text((players.every(q=>q.bao&&q.cast)?'双方':playerTag(p.i))+'   豆包',132,-72,34,'#ffcaff',7);
 text('星链脉冲',132,26,104,grad(-30,110,'white','#fee9ff','#bc94ff'),13,'center',3);
 ctx.restore()
}

// D 本身是 1P 的切换键。仅在豆包选中时等到松键再决定是否需要换人。
let baoFocus=0,baoD=false,baoB=false,baoChord=false;
function clearBaoKeys(){baoD=baoB=baoChord=false}
function toggleBao(side){
 if(phase!=='select'||draft[side]!==BAO)return;
 draftSkin[side]^=1;ready[side]=false;lastPick[side]=tick;sound('full');syncSelect()
}
function baoKey(code,down){
 if(phase!=='select'||(code!=='KeyD'&&code!=='KeyB'))return false;
 const guest=window.NETROLE==='guest';
 if(!down){
  if(code==='KeyD'){
   if(baoD&&!baoChord&&!guest)selectInput(code);
   baoD=false
  }else baoB=false;
  if(!baoD&&!baoB)baoChord=false;
  return true
 }
 const side=guest?1:window.NETPEER?0:draft[baoFocus]===BAO?baoFocus:1-baoFocus;
 if(draft[side]!==BAO)return false;
 if(code==='KeyD')baoD=true;else baoB=true;
 if(baoB&&baoD&&!baoChord){
  baoChord=true;
  if(guest)window.NETC.send({t:'baoSkin'});else toggleBao(side)
 }
 return true
}

const baoFrames=[
 [[65,4,241,352,120],[412,4,238,352,113],[769,45,246,308,137],[1124,14,295,342,123],
 [22,366,322,350,110],[378,380,363,334,133],[780,360,239,295,125],[1106,376,298,337,168],
 [5,917,356,161,178],[411,722,272,356,123],[723,724,344,278,106],[1140,725,236,352,115]],
 [[44,12,262,344,130],[414,5,238,351,115],[780,45,231,309,125],[1108,12,316,344,128],
 [33,366,322,349,92],[367,383,374,333,131],[753,360,280,305,141],[1105,381,311,336,169],
 [6,915,353,161,176],[399,721,312,357,129],[713,722,371,284,132],[1143,723,249,353,116]]
];
