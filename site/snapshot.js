'use strict';
// ── 联机：状态快照与还原（房主算，客机收）──
let remotePause=false,remoteVoice=null;
function netSnap(){
 return {t:Math.round(tick*1000),ph:phase,ck:Math.round(clock*1000),ct:Math.round(counter*1000),
  report:phase==='result'?report:undefined,
  sc:score,rd:round,wn:win,paused,voice:line?[line.id,Math.round(line.start*1000)]:null,bgm:bgmId,ult:ultId,hb:hbId,rv:round>0,sk:Math.round(shake*100),
  p:players.map(q=>({hp:q.hp,pw:q.power,x:Math.round(q.x*10),y:Math.round(q.y*10),f:q.face,
   cast:q.cast,cry:Math.round(q.cry*1000),armor:q.armor,spent:q.specialSpent,combo:q.combo,link:q.link,
   form:q.form||undefined,revive:q.revive||undefined,scd:q.shieldClock||undefined,base:q.rocket,arr:q.arr,sh:q.shield,stt:q.shieldTicks,
   ban:q.ban,stamp:q.stamp,lock:q.reviewLock,meal:q.feast,bowls:q.bowls,pop:q.healPop,hv:q.healValue,
   a:q.action,ag:Math.round(q.age*1000),st:Math.round(q.stun*100),fz:Math.round(q.freeze*100),
   sl:Math.round(q.slow*100),be:Math.round(q.bear),ra:Math.round(q.rage),ri:Math.round(q.ride),
   do:Math.round(q.dome),pi:Math.round(q.pin*100),cu:q.cuffed?1:0,tr:Math.round(q.trail),
   sc:q.sew?Math.round(q.sew.chg):0,sx:q.sew?Math.round(q.sew.x):0,
   gd:q.guard?1:0,gh:Math.ceil(q.guardHP),gb:q.broken,sp:Math.round(q.speed),wk:Math.round(q.walk*100),ln:Math.round(q.land*100),
   fl:Math.round(q.flash*100),dh:q.dash?[q.dash.d,Math.round(q.dash.t*1000)]:0,
   nt:q.note||"",nt2:Math.round(q.noteT*100)})),
  s:shots.map(s=>({x:Math.round(s.x),y:Math.round(s.y),i:s.i,d:s.d,bolt:!!s.bolt,pulse:s.pulse})),
  r:rockets.map(r=>({x:Math.round(r.x),y:Math.round(r.y),b:r.big?1:0,vx:Math.round(r.vx),vy:Math.round(r.vy)}))};
}
function netApply(o,dt){
 if(!o||!o.p)return false;
 phase=o.ph;if(phase==='result')report=o.report||null;
 clock=o.ck/1000;counter=o.ct/1000;
 if(o.sc)score=o.sc.slice();if(o.rd)round=o.rd;if(o.wn!==undefined)win=o.wn;
 if(o.sk!==undefined)shake=o.sk/100;
 remotePause=!!o.paused;
 // 每条配音按房主开始时间去重，丢帧后从对应进度继续。
 const cue=o.voice?o.voice.join('/'):null;
 if(remoteVoice!==cue){
  remoteVoice=cue;
  if(o.voice&&Object.hasOwn(voiceFiles,o.voice[0])){
   say(o.voice[0]);
   line.start=tick-Math.max(0,(o.t-o.voice[1])/1000);
  }else stopVoice();
 }
 if(o.bgm&&o.bgm!==bgmId&&Object.hasOwn(voiceFiles,o.bgm))startBgm(o.bgm);
 if(!o.bgm&&bgmId)stopBgm();
 // 大招音乐同样走快照：房主一停（回合结束把 ultId 清空），客机下一帧跟着停。
 if(o.ult&&o.ult!==ultId&&Object.hasOwn(voiceFiles,o.ult))startUlt(o.ult);
 if(!o.ult&&ultId)stopUlt();
 if(o.hb==='harryBgm'&&!hbId)startHarryBgm(o.hb);
 if(!o.hb&&hbId)stopHarryBgm();
 if(!remotePause)bgmTick();
 // 客机位置在相邻快照之间平滑过渡。
 const k=dt?Math.min(1,dt*40):1;
 for(let i=0;i<players.length&&i<o.p.length;i++){
  const d=o.p[i],p=players[i];
  if(d.hp<p.hp&&d.fl>0)sparks(p.x,ground-p.y-155,colors[1-i],12,'hit',-p.face);
  p.cast=d.cast||0;p.cry=(d.cry??-1000)/1000;p.armor=d.armor||0;p.specialSpent=!!d.spent;
  p.combo=d.combo||0;p.link=d.link||0;p.form=d.form||null;p.revive=!!d.revive;p.shieldClock=d.scd||0;
  p.ban=d.ban||0;p.stamp=d.stamp||0;p.reviewLock=d.lock||0;p.feast=d.meal||0;
  p.bowls=d.bowls||0;p.healPop=d.pop||0;p.healValue=d.hv||0;
  p.rocket=d.base||null;p.arr=d.arr||null;p.shield=d.sh||0;p.shieldTicks=d.stt||0;
  p.hp=d.hp;p.power=d.pw;p.guardHP=d.gh??GUARD.max;p.broken=d.gb||0;
  if(k>=1){p.x=d.x/10;p.y=d.y/10}
  else{p.x+=(d.x/10-p.x)*k;p.y+=(d.y/10-p.y)*k}
  p.face=d.f;p.action=d.a;p.age=d.ag/1000;
  p.stun=d.st/100;p.freeze=d.fz/100;p.slow=d.sl/100;p.bear=d.be;p.rage=d.ra;p.ride=d.ri;
  p.dome=d.do;p.pin=d.pi/100;p.cuffed=!!d.cu;p.trail=d.tr;
  p.guard=!!d.gd;p.speed=d.sp||0;p.walk=(d.wk||0)/100;p.land=(d.ln||0)/100;p.flash=(d.fl||0)/100;
  p.note=d.nt||"";p.noteT=(d.nt2||0)/100;
  if(d.dh){p.dash={d:d.dh[0],from:p.x,prev:p.x,end:d.dh[0]>0?W-116:116,hit:false,t:d.dh[1]/1000}}
  else if(p.dash)p.dash=null;
  if(d.sc>0||d.sx){p.sew=p.sew||{x:d.sx||p.x,chg:0,t:0};p.sew.chg=d.sc;if(d.sx)p.sew.x=d.sx}
  else p.sew=null;
 }
 shots=(o.s||[]).map(s=>({x:s.x,y:s.y,i:s.i,d:s.d,bolt:!!s.bolt,pulse:s.pulse}));
 rockets=(o.r||[]).map(r=>({x:r.x,y:r.y,big:!!r.b,vx:r.vx,vy:r.vy,t:0,ttl:3,owner:0,kind:r.b?'missile':'rocket'}));
 return true;
}
