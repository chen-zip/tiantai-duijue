'use strict';
// 随机只发生在整场开赛时，换人和小局重开沿用同一份阵容。
let randomMatch=false, randomTab=false;
const viewing=()=>window.NETROLE==='viewer';
const arenas=[{name:'天中校门',sprite:2},{name:'天中操场',sprite:53}];
const trackScenes=new Set(['rocket','court','drill','tutor']);
let localArena=0,roomArena=0;
try{if(localStorage.getItem('tiantai.arena')==='1')localArena=1}catch{}
function arenaIndex(){
 if(Q)return trackScenes.has(Q.node)?1:0;
 return remoteCase()?roomArena:localArena;
}
function arenaImage(){return sprites[arenas[arenaIndex()].sprite]}
function switchArena(){
 if(phase!=='home'||remoteCase()||paused||demo||!loaded)return;
 localArena=(localArena+1)%arenas.length;
 try{localStorage.setItem('tiantai.arena',String(localArena))}catch{}
 $('arena').blur();sync();window.netArena?.();
}
function drawTeam(size){
 const pool=roster.map((_,i)=>i);
 return Array.from({length:size},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
}
function randomDuel(team){
 if(viewing()||window.NETROLE==='guest'||!['home','result'].includes(phase))return;
 const sides=[drawTeam(team?teamSize:1),drawTeam(team?teamSize:1)];
 relay=team?{teams:sides}:null;
 picks=sides.map(side=>side[0]);
 randomMatch=true;teamDraft=null;training=false;
 clearBaoKeys();baoSkin.fill(0);beat=0;setup();sync();
}
function modeTab(random){
 randomTab=random;
 $('freePick').setAttribute('aria-pressed',String(!random));
 $('randomPick').setAttribute('aria-pressed',String(random));
 $('modePicker').classList.toggle('lottery',random);
 $('singleRule').textContent=random?'每人随机一名角色 · 先胜两局':'各选一名角色 · 先胜两局';
 $('relayRule').textContent=random?'每队随机三人 · 队内不重复':'按顺序各选三人 · 胜者留场';
 $('modeHint').textContent=random?'点击赛制立即开战，再来一局重新抽取':'点击赛制进入选角，双方可选相同角色';
}
function refreshOpponent(){
 const online=localSide()===0;
 $('pickOpponent').disabled=online;
 $('pickOpponent').textContent=online?'联机对战 · 房主选模式':bot?'电脑陪练  ⇄':'同机双人  ⇄';
 $('pickLevel').hidden=online||!bot||!!window.NETROLE;
 $('pickLevel').textContent='难度 · '+levels[difficulty];
}
function openModes(random=false){
 if(!loaded||phase!=='home'||demo||paused||viewing()||window.NETROLE==='guest')return;
 modeTab(random);refreshOpponent();sound('ui');
 $('modePicker').showModal();
 (random?$('randomPick'):$('freePick')).focus();
}
function chooseFormat(team){
 if(!$('modePicker').open)return;
 $('modePicker').close();
 if(randomTab)randomDuel(team);else enterSelect(team);
}
function initModes(){
 $('freePick').onclick=()=>modeTab(false);
 $('randomPick').onclick=()=>modeTab(true);
 $('pickOpponent').onclick=()=>{mode();refreshOpponent()};
 $('pickLevel').onclick=()=>{cycleDifficulty();refreshOpponent()};
 $('singleDuel').onclick=()=>chooseFormat(false);
 $('relayDuel').onclick=()=>chooseFormat(true);
 $('closeModes').onclick=()=>$('modePicker').close();
 $('modePicker').onclick=e=>{if(e.target===$('modePicker'))$('modePicker').close()};
 $('modePicker').onkeydown=e=>{
  if(e.repeat)return;
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
   e.preventDefault();modeTab(e.code==='ArrowRight');(randomTab?$('randomPick'):$('freePick')).focus();
  }else if(e.code==='Digit1'||e.code==='Digit3')chooseFormat(e.code==='Digit3');
  else if(e.code==='KeyC')$('pickOpponent').click();
  else if(e.code==='KeyN')$('pickLevel').click();
  else if(e.code==='Enter'&&['freePick','randomPick'].includes(e.target.id)){e.preventDefault();chooseFormat(false)}
 };
}
