'use strict';
let demo=null,matchOver=false;
function setup(home=false,next=false){
 if(home&&tower)closeTower();
 if(home&&Q)closeCase();
 if(home||window.NETROLE)training=false;
 if(home||training)randomMatch=false;
 matchOver=false;
 prepareRelay(home,next);
 resetReport(home,next);
 demo=null;remotePause=false;remoteVoice=null;
 stopVoice();stopBgm();stopUlt();stopHarryBgm();zhuSeq=null;names=picks.map(n=>roster[n].name);if(!next){round=1;score=[0,0]}
 players=[fighter(0),fighter(1)];clock=60;phase=home?'home':'intro';counter=1.65;paused=false;win=-1;
 if(tower)installTower();
 if(Q?.fight)installCaseFighters();
 if(next)restoreSurvivor();
 if(home)for(const p of players)if(p.lu)p.x=p.i?1066:374;
 freeze=shake=0;recentHits=[];remoteSeq=0;shots=[];rockets=[];fx=[];clearKeys();
 resetCpu();
 if(training)resetPractice(next);
 if(!home){sound('ready');if(!next&&players.some(p=>p.lu))say('join')}
}
// 同一网络包或命中停顿里可能收到多次点按，拳脚按顺序缓冲。
function pressKey(code){
 if((Q||tower)&&!fightKeys(0).includes(code))return;
 const p=players.find(q=>fightKeys(q.i)[4]===code||fightKeys(q.i)[5]===code);
 if(!p){pressed.add(code);return}
 if(p.inputs.length<3&&!p.cuffed&&!p.broken&&!p.dash&&!p.pin&&!players.some(q=>q.cast))
  p.inputs.push(fightKeys(p.i)[4]===code?'punch':'kick');
}
function clearKeys(){
 held.clear();pressed.clear();
 for(const p of players||[])p.inputs.length=0;
 if(typeof NETKEYS!=='undefined')for(const k of NETKEYS)held.add(k);
}

// 必杀独立于拳脚输入。命中停顿、特写和被挑空时都保留一次有效输入。

function botPlan(dt){
 aiTap=[];aiTime-=dt;if(aiTime>0)return;
 aiTime=.105+Math.random()*.135;aiKeys=[];
 const [o,p]=players,dist=Math.abs(o.x-p.x),forward=p.face===1?1:0,r=Math.random();
 const use=p.fish?p.hp<=(p.tower?p.cap*.6:120)||clock<6&&p.hp<MAX_HP:p.claude?dist<350&&!o.dash:
  p.stun||p.block||(p.dragon?dist>265:dist<500);
 if(!p.specialSpent&&!p.cd&&p.power>=powerCap(p)&&!buffed(p)&&use&&r<.68){requestSpecial(p);return}
 if(shots.some(s=>s.i===0&&Math.abs(s.x-p.x)<430)){if(r<.6)aiTap=[2];else aiKeys=[3];return}
 if(o.action&&dist<285&&r<.38){aiKeys=[3];return}
 if(p.ride&&dist>260&&r<.52){aiTap=[4];return}
 if(dist>reachFor(p,'punch')){aiKeys=[forward];if(r<.13)aiTap=[2];else if(dist<reachFor(p,'kick')+4&&r>.64)aiTap=[5]}
 else if(r<.18)aiKeys=[1-forward];
 else if(r<.34)aiKeys=[3];
 else { aiTap=[r<.68?4:5];if(dist>194)aiKeys=[forward] }
}

function advanceFx(dt){
 fx=fx.filter(s=>{s.t+=dt;if(s.vx!==undefined){s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.type==='spark'||s.type==='shard')s.vy+=900*dt}return s.t<s.ttl});
}
function update(dt){
 if(paused){
  try{if(bgmGain&&ac)bgmGain.gain.setTargetAtTime(0,ac.currentTime,.12)}catch(e){}
  return;
 }
 tick+=dt;
 if(tower&&players[0].choosing)return;
 if(phase==='adventure'){if(caseAuto&&!remoteCase()&&Q.page==='talk'&&tick>=caseNext)caseCommand(0);return}
 if(phase==='select'||phase==='tower')return;
 if(typeof NETROLE!=='undefined'&&(NETROLE==='guest'||NETROLE==='viewer')&&NETC&&NETC.open){
  if(NETLAST&&players&&players.length===2&&phase!=='home'&&phase!=='select')netApply(NETLAST,dt);
  if(remotePause){
   tick-=dt;
   if(bgmGain&&ac)bgmGain.gain.setTargetAtTime(0,ac.currentTime,.1)
  }else if(!NETLAST?.stop)advanceFx(dt);
  return;
 }
 for(const p of players){
  if(phase==='play'&&pressed.delete(fightKeys(p.i)[6])&&(!bot||!p.i))requestSpecial(p);
  if(p.cry>=0&&(p.cry+=dt)>=((p.yaru||p.harry||p.qin||p.pig)?1.9:shoutLength))p.cry=-1;
 }
 if(tower&&players[0].choosing)return;
 const casts=players.filter(p=>p.cast>0);
 if(casts.length){
  pressed.clear();
  casts.forEach(castStep);
  if(!casts.some(p=>p.cast)&&phase==='play'&&players.some(p=>p.hp<=0))checkDuelEnd();
  return;
 }
 if(freeze>0){freeze-=dt;return}
 shake*=Math.exp(-12*dt);
 advanceFx(dt);
 if(phase==='home'){previewStep();return}
 if(phase==='ko'||phase==='result'){stopBgm();stopUlt();stopHarryBgm()}
 if(phase==='result')return;
 bgmTick();
 if(zhuSeq&&line&&line.id===ZHU_SEQ[zhuSeq.i]){
  const d=voiceBuffers[line.id]?.duration??9;
  if(tick-line.start>=d-.05){
   zhuSeq.i++;
   if(zhuSeq.i<ZHU_SEQ.length)say(ZHU_SEQ[zhuSeq.i]);else zhuSeq=null;
  }
 }
 if(phase==='intro'){
  counter-=dt;if(counter<=0){phase='play';sound('go');counter=.54;
   if(players.some(p=>p.harry))startHarryBgm('harryBgm');
   if(players.some(p=>p.pig)){try{startBgm('zhu');zhuSeq={i:0};say(ZHU_SEQ[0])}catch(e){zhuSeq=null}}
  }return
 }
 if(phase==='ko'){
  if(counter>2.12)dt*=.55;
  counter-=dt;
  for(let p of players){
   p.y=Math.max(0,p.y-625*dt);
   p.trail=Math.max(p.hp,p.trail-MAX_HP*.46*dt);
   if(counter>2.12){p.x=clamp(p.x+p.dx*dt,155,W-155);p.dx*=Math.exp(-8*dt)}
   else {
    p.face=players[0].x<players[1].x?(p.i?-1:1):(p.i?1:-1);
    const target=720-p.face*(p.i===win?324:410);
    p.x+=(target-p.x)*dt*5;
   }
  }
  if(counter<=0){
   if(tower){towerResult();return}
   if(Q){caseResult();return}
   if(matchOver){phase='result';sound('win');if(players[win]?.lu)say('win')}
   else{round++;setup(false,true)}
  }return
 }
 if(tower){towerTick(dt);if(players.some(p=>!p.hp)){checkDuelEnd();return}}
 if(Q){
  caseTick(dt);
  if(players.some(p=>!p.hp)){checkDuelEnd();return}
 }
 if(Q?.fight?.cast){aiKeys=[];aiTap=[]}
 else if(bot)planOpponent(dt);
 // 两人同帧按键时同种特写一起演出，不同特写排队，技能都能生效。
 const waiting=players.filter(p=>p.pending&&!p.y&&p.vy<=0);
 const banner=(waiting.some(p=>p.yaru)?waiting.find(p=>p.lu):null)||waiting.find(p=>!p.dragon&&!p.fish&&!p.claude);
 // 镜像对战同帧发动，先准备暗形态的保命，再由光形态结算斩杀。
 if(waiting.length===2&&waiting.every(p=>p.yaru))waiting.sort((a,b)=>a.hp-b.hp);
 for(const p of waiting){
  if(banner&&p.role!==banner.role&&!p.dragon)continue;
  startSpecial(p);
 }
 if(banner){pressed.clear();for(const p of players)p.inputs.length=0;return}
 counter-=dt;
 for(let p of players)advance(p,players[1-p.i],dt);
 pressed.clear();
 for(let s of shots)s.x+=s.d*(s.bolt||s.pulse?940:805)*dt;
 rocketTick(dt);
 collision();
 for(const p of players)statusStep(p);
 duoStep();
 if(training)practiceStep(dt);
 if(!tower?.node.boss&&!tower?.sudden&&!Q?.fight?.boss&&(!training||!practice.time))clock=Math.max(0,clock-dt);
 checkDuelEnd();
}
function checkDuelEnd(){
 const [a,b]=players;
 trackComeback();
 if(!a.hp||!b.hp||!clock||tower?.sudden){
  if(tower){towerSettle();return}
  if(Q){caseSettle();return}
  win=a.hp===b.hp?-1:a.hp>b.hp?0:1;
  const duelWinner=win;
  matchOver=closeDuel();
  finishRecord(duelWinner);
  for(const p of players){if(!p.yaru)p.shield=p.shieldTicks=0;p.dash=null;p.armor=p.rage=p.ride=0;p.pending=false;p.cry=-1}
  if(line?.id!=='rider')stopVoice();stopBgm();stopUlt();stopHarryBgm();phase='ko';counter=2.4;shots=[];clearKeys();sound('ko')
 }
}
