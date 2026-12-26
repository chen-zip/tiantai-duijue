'use strict';
// 形态在实际发动时确定。计时用战斗帧，特写、暂停、命中停顿不消耗护盾周期。
const YARU={cut:Math.round(1.3/step),gap:20,reach:30,threshold:50,period:Math.round(8/step),shield:30};
const forms={
 light:{name:'光形态',title:'得寸进尺',subtitle:'得陇望蜀',color:'#ffe474',tone:830},
 dark:{name:'暗形态',title:'狗急跳墙',subtitle:'瓦碎',color:'#e093ff',tone:105},
 human:{name:'人形态',title:'中庸之道',subtitle:'',color:'#75f5dd',tone:440}
};
function chooseForm(p,o){
 if(p.tower){
  const gap=p.hp/p.cap-o.hp/o.cap;
  return p.choice||(gap>=.1?'light':gap<=-.1?'dark':'human');
 }
 const diff=p.hp-o.hp;
 return diff>=YARU.gap?'light':diff<=-YARU.gap?'dark':'human';
}
function castForm(p,o){
 p.form=chooseForm(p,o);
 p.cast=YARU.cut;p.cry=0;p.revive=p.form==='dark'&&!p.saved;p.choice=null;
 // 特写暂停战斗，斩杀只看发动这一刻；后续攻击不附带斩杀。
 if(p.tower&&p.form==='light'&&o.hp>0&&!o.bear){
  if(o.chief)takeDamage(o,35);
  else if(o.hp/o.cap<(o.elite?.06:.12))takeDamage(o,0,false,true);
 }else if(!p.tower&&p.form==='light'&&o.hp>0&&o.hp<YARU.threshold&&!o.bear)takeDamage(o,0,false,true);
 const hz=forms[p.form].tone;
 tone(hz,hz*1.5,.33,.15,'triangle');
}
function beginYaru(p){
 // 调查队三好东变身时保留道具盾，并立即获得护盾。
 if(p.tower){if(p.form==='human')p.shield=Math.max(p.shield,Math.ceil(p.cap*.12))}
 else if(Q?.fight&&!p.i){
  const bonus=p.form==='human'?YARU.shield:20;
  p.shield+=bonus;note(p,'变身护盾 +'+bonus,1);
 }else p.shield=0;
 p.shieldTicks=0;
 p.shieldClock=p.form==='human'?YARU.period:0;
 shake=10;dust(p);
 sparks(p.x,ground-168,forms[p.form].color,36,'ring',p.face);
 sound('boom');
}
function stepForm(p){
 if(p.form!=='human'||p.hp<=0||--p.shieldClock>0)return;
 p.shieldClock=YARU.period;
 if(Q?.fight&&!p.i&&p.shield>=YARU.shield)return;
 p.shield=p.tower?Math.max(p.shield,Math.ceil(p.cap*.08)):YARU.shield;
 sparks(p.x,ground-p.y-165,forms.human.color,15,'ring',p.face);
 note(p,'护盾 '+p.shield,.65);
}
function carryForm(p,old){
 if(!p.yaru||!old.form)return;
 p.form=old.form;p.revive=old.revive;p.shieldClock=old.shieldClock;p.shield=old.shield;
}
function formVisual(p,top,height){
 const mode=p.form;
 if(mode==='dark'){
  ctx.filter=(ctx.filter==='none'?'':ctx.filter+' ')+'brightness(50%)';
  ctx.shadowColor='#8733bf';ctx.shadowBlur=14;
 }else if(mode==='light'){
  const y=top+height*.48,r=height*.79;
  const aura=ctx.createRadialGradient(0,y,6,0,y,r);
  aura.addColorStop(0,'#fffce4ee');aura.addColorStop(.5,'#ffcf4880');aura.addColorStop(1,'#ffcf4800');
  ctx.fillStyle=aura;ctx.fillRect(-r,y-r,r*2,r*2);
  ctx.shadowColor='#ffe04b';ctx.shadowBlur=25+6*Math.sin(tick*7);
  for(let j=0;j<17;j++){
   const h=(tick*.58+j*.618)%1;
   const x=Math.sin(13*j+tick)*142,v=top+height*(1-h);
   rect(x,v,3,9*(1-h)+2,j%2?'#fffde3':'#ffe35a');
  }
 }else if(p.shield>0){
  ctx.beginPath();ctx.ellipse(0,top+height*.5,156,height*.6,0,0,Math.PI*2);
  ctx.fillStyle='#4ee9ca29';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='#79ffe6';ctx.stroke();
 }
}
function formMeter(p,x){
 const f=forms[p.form],light=p.form==='light',human=p.form==='human';
 const label=light?'攻击距离 +30':human&&p.cast?'每 8 秒 30 盾':human?'盾 '+Math.ceil(p.shield)+' · '+(Math.ceil(p.shieldClock*step*10)/10).toFixed(1)+'s':
   (p.revive?'留命 1 次':'留命已用')+' · 伤害 ×3';
 cut(x-146,113,292,30,5,ink);
 text(f.name,x-104,128,19,f.color,0,'center',1);
 text(label,x+39,128,18,paper);
 if(human)rect(x-140,140,280*(1-p.shieldClock/YARU.period),3,f.color);
}
function formBanner(p){
 const f=forms[p.form],t=p.cry;
 if(!p.cast)return;
 const dual=players.every(q=>q.yaru&&q.cast);
 const hint=p.tower?({light:'距离 +40　伤害 +20%　首领免斩杀',dark:'伤害 ×2　承伤 ×1.25　每战只留命一次',human:'立即获得 12% 护盾　每 8 秒补至 8%'}[p.form]):p.form==='light'?'距离 +30   /   发动时斩杀低于 50 血的对手':
  p.form==='dark'?'伤害 ×3    承伤 ×1.5    首次致命保留 1 血':'每 8 秒补至 30 点护盾';
 ctx.save();
 ctx.globalAlpha=clamp(Math.min(t/.12,p.cast*step/.15),0,1);
 ctx.translate(dual?(p.i?1080:360):720,391);
 if(dual)ctx.scale(.49,.74);
 ctx.transform(1,-.035,0,1,0,0);
 const c=f.color;
 rect(-720,-167,1440,334,ink);rect(-720,-161,1440,322,c);
 rect(-720,-155,1440,310,grad(-155,310,'#18132b','#0c0a16',c+'99'));
 for(let j=0;j<36;j++)rect((j*191+t*870)%1560-840,j*61%294-150,95,2,c+'33');
 ctx.save();ctx.beginPath();ctx.moveTo(-720,-155);ctx.lineTo(-97,-155);ctx.lineTo(-225,155);ctx.lineTo(-720,155);ctx.clip();
 if(p.form==='dark')ctx.filter='brightness(50%)';
 const size=668+t*26;
 ctx.drawImage(sprites[23],-780,-size*.435,size,size);ctx.restore();
 poly([-97,-155,-77,-155,-205,155,-225,155],c);
 text(playerTag(p.i)+'   /   三好东   ·   '+f.name,253,-112,27,c,3,'center',1);
 text(f.title,253,f.subtitle?-39:-6,81,paper,8,'center',3);
 if(f.subtitle)text(f.subtitle,253,43,54,c,6,'center',2);
 text(hint,253,111,25,paper,4,'center',1);
 ctx.restore();
}
function previewForms(p,o,t){
 // 预览压缩护盾的等待时间，实战始终以 10 秒为周期。
 if((t>=1.6&&t-step<1.6)||(t>=3.2&&t-step<3.2)){
  p.hp=p.trail=t<3?125:155;
  castForm(p,o);
 }
 if(p.form==='human'&&!p.cast){if(!p.shield&&p.shieldClock===YARU.period)p.shieldClock=42;stepForm(p)}
 if(t>=5.4){setup(true);sync()}
}
