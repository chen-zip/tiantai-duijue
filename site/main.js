'use strict';
let loaded=false,last=0,acc=0,oldPhase='';
function previewSpecial(i){
 if(paused||phase!=='home')return;
 const cancel=demo?.side===i;
 setup(true);
 if(!cancel){
  const p=players[i],o=players[1-i];
  demo={side:i,time:0};
  if(p.claude)o.x=p.x+410*p.face;
  if(p.yaru)o.hp=o.trail=155;
  if(p.fish)p.hp=p.trail=88;
  startSpecial(p);
 }
 sync();
}
function previewStep(){
 if(!demo)return;
 const p=players[demo.side],o=players[1-demo.side];
 const t=demo.time+=step;
 if(p.fish||p.claude)return duoPreview(p,o,t);
 if(p.yaru){previewForms(p,o,t);return}
 if(p.bao){
  if(p.action==='wave'){
   p.age+=step;emitPulse(p);
   if(p.age>=moves.wave.total)p.action=null
  }
  for(const s of shots)s.x+=s.d*940*step;
  shots=shots.filter(s=>s.x>-100&&s.x<W+100);
  statusStep(p);
  if(!buffed(p)){setup(true);sync()}
  return
 }
 if(p.dash){motorMove(p,step);motorContact(p,o)}
 if(p.dragon)advance(p,o,step);
 if(p.fan&&t>=.5&&t-step<.5)fireBolt(p);
 if(p.pig&&t<2.55&&Math.floor(t*5)>Math.floor((t-step)*5))sewCharge(p);
 if(p.rocket)rocketTick(step);
 if(p.rage){
  p.action=t>=.45&&t<.79?'punch':t>=1.15&&t<1.71?'kick':null;
  p.age=p.action?t-(p.action==='kick'?1.15:.45):0
 }
 for(const shot of shots)shot.x+=shot.d*(shot.bolt?940:805)*step;
 shots=shots.filter(shot=>{
  if(Math.abs(o.x-shot.x)>95)return true;
  sparks(shot.x,shot.y,colors[p.i],20,'hit',p.face);sound('hit');return false
 });
 statusStep(p);
 if(t>(p.qin?4:p.dragon?1.55:p.pig?3.6:3.15)){setup(true);sync()}
}
function sync(){
 const home=phase==='home',end=phase==='result',sel=phase==='select';
 syncPractice();
 document.querySelector('main').classList.toggle('tower',!!tower);
 $('towerEntry').hidden=!home||paused||!!demo||!!window.NETROLE;
 document.querySelector('main').classList.toggle('adventure',phase==='adventure'||phase==='tower');
 document.querySelector('main').classList.toggle('inCase',!!Q);
 $('caseEntry').hidden=!home||paused||!!demo||remoteCase();
 $('arena').hidden=$('caseEntry').hidden;
 $('guideEntry').hidden=!home||paused||!!demo;
 if($('guideEntry').hidden&&$('guide').open)$('guide').close();
 $('arena').querySelector('span').textContent=arenas[arenaIndex()].name;
 if(phase!=='adventure')canvas.style.cursor='';
 document.querySelector('main').classList.toggle('waitingRoom',home);
 if($('modePicker').open)refreshOpponent();
 $('relay').hidden=!home||!!demo||paused||viewing()||window.NETROLE==='guest';
 $('undoPair').hidden=!sel||!teamDraft?.[0].length||window.NETROLE==='guest';
 document.querySelector('main').classList.toggle('relay',!!relay||!!teamDraft);
 document.querySelector('main').classList.toggle('finished',end&&!!report);
 $('selection').hidden=!sel;
 document.querySelector('main').classList.toggle('selecting',sel);

 $('choose').hidden=paused||!(home||end);
 $('choose').classList.toggle('result',end);
 $('choose').style.left=names[0].length>2?'25.3%':'23%';
 for(const p of players){
  const btn=$(p.i?'rightPeek':'peek');
  btn.hidden=!home||paused;
  btn.querySelector('span').textContent=demo?.side===p.i?'结束预览':'预览必杀';
 }
 $('leftName').textContent=names[0];$('rightName').textContent=names[1];
 for(const [i,key] of ['skills','details'].entries()){
  const r=roster[picks[i]];
  $(key).textContent=playerTag(i)+'　'+r.name+'「'+r.skill+'」　'+r.desc;
 }
 $('start').querySelector('span').textContent='ENTER';
 $('start').hidden=!!demo||paused||!(home||end||sel);$('start').querySelector('b').textContent=end?(randomMatch?'再随机':'再来一局'):home?'对战模式':'开始对战';
 if(sel)syncSelect();
 $('mode').hidden=!!demo||paused||!(home||end)||viewing()||localSide()===1||(home&&localSide()===0);
 $('mode').textContent=end?'返回首页':bot?'电脑陪练':'双人对战';
 $('mode').title=end?'返回首页 (C)':'切换对手 (C)';
 $('info').style.display=home||end?'':'none';$('pause').style.display=home||end?'none':'';
 $('cover').hidden=!paused;$('help').title=home||end?'操作说明 (Esc)':'暂停 (Esc)';
 $('title').textContent=home||end?'操作说明':'对战暂停';$('resume').textContent=home||end?'返回':'继续对战';
 if(end&&report){
  $('title').textContent='称号条件';
  $('help').title='查看称号条件 (Esc)';
  $('titleGuide').innerHTML=titleRules.map(([name,,rule])=>'<div><em>'+name+'</em>'+rule+'</div>').join('');
 }
 $('reset').textContent=training?'重新训练':'重新对战';
 if(training&&!end){$('title').textContent='训练暂停';$('resume').textContent='继续训练'}
 $('back').hidden=home;$('reset').hidden=home||end;
 $('repick').hidden=home;
 $('credits').hidden=!picks.some(n=>n===0||n===1||n===7);
 $('waves').style.display=mute?'none':'';$('mute').style.display=mute?'':'none';
 document.querySelector('nav').inert=paused;
 oldPhase=phase
}
function pause(){clearKeys();paused=!paused;syncVoice();sync()}
function toggleSound(){mute=!mute;if(bus)bus.gain.value=mute?0:.46;sync();if(!mute)sound('ui')}
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{$('full').title='请按 F11 进入全屏'}
}
function start(){if(paused)pause();else if(phase==='home')openModes();else if(phase==='select')acceptSelection();else if(phase==='result'){if(randomMatch)randomDuel(!!relay);else launchMatch()}}
function mode(){
 if(paused||viewing()||localSide()===1||(localSide()===0&&phase!=='result')||(training&&phase==='select'))return;
 if(phase==='result'){setup(true);sync()}
 else if(phase==='home'||phase==='select'){bot=!bot;ready.fill(false);sound('ui');sync()}
}
initCaseUI();
initTower();
$('arena').onclick=switchArena;
initModes();
initPractice();
initSelect();
for(let [id,fn] of Object.entries({start,mode,relay:()=>openModes(true),undoPair,choose:enterSelect,peek:()=>previewSpecial(0),rightPeek:()=>previewSpecial(1),exitSelect,changeMode:mode,repick:enterSelect,audio:toggleSound,help:pause,resume:pause,back:()=>{setup(true);sync()},reset:()=>{setup();sync()},full})){
 $(id).onclick=()=>{if(!loaded)return;unlock();$(id).blur();fn()}
}
const valid=keys.flat(),aliases={Numpad1:'Digit1',Numpad2:'Digit2',Numpad3:'Digit3',NumpadEnter:'Enter'};
function syncShake(){
 $('shake').textContent='震屏 '+(shakeOn?'开':'关')+'  Z';
}
function toggleShake(){
 shakeOn=!shakeOn;
 try{localStorage.setItem('duelShake',shakeOn?'on':'off')}catch{}
 syncShake();
}
$('shake').onclick=toggleShake;syncShake();
window.addEventListener('keydown',e=>{
 if($('guide').open||e.target.closest?.('#guide'))return;
 if(e.target.tagName==='INPUT'||e.target.closest?.('#modePicker')||$('modePicker').open)return;
 if(e.target.closest?.('#netpanel,#netbtn')&&['Space','Enter'].includes(e.code))return;
 if(e.code==='KeyH'&&phase==='home'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){openGuide();return}
 if(viewing()&&!['KeyM','KeyV','KeyZ'].includes(e.code))return;
 if(!loaded||e.altKey||e.ctrlKey||e.metaKey)return;
 let k=aliases[e.code]||e.code;
 if(k==='KeyE'&&phase==='home'){if(!e.repeat)openTower();return}
 if(phase==='tower'&&!['KeyM','KeyV'].includes(k)){e.preventDefault();if(!e.repeat)towerKey(k);return}
 if(tower&&k==='KeyQ')return;
 if(tower&&!paused&&players[0].choosing){
  if(e.repeat)return;
  const p=players[0],form={KeyJ:'light',KeyK:'dark',KeyL:'human'}[k];
  if(form||k==='Escape'){p.choosing=false;p.choice=form;clearKeys();if(form)requestSpecial(p)}
  return;
 }
 if(k==='KeyZ'){e.preventDefault();if(!e.repeat)toggleShake();return}
 if(k==='KeyX'&&phase==='home'){if(!e.repeat)switchArena();return}
 if(k==='KeyG'&&phase==='home'&&!remoteCase()){if(!e.repeat)openCase();return}
 if(phase==='adventure'&&!['KeyV','KeyM'].includes(k)){if(!e.repeat)caseKey(k);return}
 if(Q&&k==='KeyQ')return;
 if(Q&&caseShortcuts[k]){if(!e.repeat)caseSkill(caseShortcuts[k]);return}
 if(k==='KeyF'&&phase==='home'){if(!e.repeat){unlock();openModes(true)}return}
 if(practiceKey(e,k))return;
 if(k==='KeyR'&&phase==='home'||k==='Backspace'&&teamDraft){
  e.preventDefault();if(!e.repeat){unlock();if(k==='KeyR')openRelay();else undoPair()}return;
 }
 if((k==='Enter'||k==='Space')&&document.activeElement.tagName==='BUTTON')return;
 if(phase==='select'&&!e.repeat&&baoKey(k,true)){e.preventDefault();unlock();return}
 if(!valid.includes(k)&&!['Enter','Space','Escape','KeyP','KeyM','KeyV','KeyC','KeyQ'].includes(k))return;
 e.preventDefault();if(e.repeat)return;unlock();
 if(k==='KeyM')toggleSound();
 else if(k==='KeyV')full();
 else if(k==='KeyC')mode();
 else if(phase==='select')selectInput(k);
 else if(k==='Escape'||k==='KeyP')pause();
 else if(k==='KeyQ'&&(phase==='home'||phase==='result'||paused))enterSelect();
 else if((k==='KeyL'||k==='Digit3')&&phase==='home')previewSpecial(Number(k==='Digit3'));
 else if(k==='Enter'||k==='Space')start();
 else if(!paused&&(phase==='intro'||phase==='play')){
  held.add(k);if(phase==='play'){pressKey(k);if(training)recordKey(k)}
 }
});
window.addEventListener('keyup',e=>{baoKey(e.code,false);held.delete(aliases[e.code]||e.code)});
function blurGame(){clearBaoKeys();clearKeys();if(localSide()===1||viewing())return;if(!paused&&(phase==='play'||phase==='intro'))pause();else if(phase==='select')stopVoice()}
window.addEventListener('blur',blurGame);
window.addEventListener('wheel',e=>{
 if(phase!=='select'||!loaded)return;
 e.preventDefault();
 const side=e.clientX>innerWidth/2?1:0;
 if(!ownsSide(side))return;
 const index=(draft[side]+(e.deltaY>0?1:-1)+roster.length)%roster.length;
 if(localSide()===1)window.netChoose?.('pick',index);else pick(side,index);
},{passive:false});
document.addEventListener('visibilitychange',()=>{if(document.hidden)blurGame()});
function frame(now){
 if(!last)last=now;
 acc+=Math.min(.09,(now-last)/1000)*(training&&phase!=='select'?practice.speed:1);last=now;
 while(acc>=step){update(step);acc-=step}
 if(phase!==oldPhase)sync();
 syncVoice();ultTick();harryBgmTick();music();draw();
 if(remotePause&&(localSide()===1||viewing())&&phase!=='select'){
  rect(0,0,W,H,'#0c081eb0');text('房主已暂停',720,400,57,gold,10,'center',2)
 }
 requestAnimationFrame(frame)
}
Promise.all([document.fonts.load('24px Pixel'),...sprites.filter(Boolean).map(img=>img.decode())]).then(()=>{
  loaded=true;setup(true);sync();$('loading').hidden=true;requestAnimationFrame(frame)
}).catch(e=>{$('loading').textContent='加载失败，请使用最新版 Edge 或 Chrome 打开';console.error(e)})
