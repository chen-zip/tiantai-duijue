'use strict';
// Local training settings survive position resets, never normal matches.
let training=false;
const defaults={
 mode:'idle',move:'punch',speed:1,level:0,life:true,energy:true,repeatSpecial:true,
 time:true,heal:true,boxes:false,history:true,stats:true
};
const practice={...defaults};
let stats,practiceOpen=false;
const flags={life:'无限生命',energy:'无限能量',repeatSpecial:'不限必杀次数',time:'无限时间',
 heal:'自动回血',boxes:'判定范围　F1',history:'按键记录',stats:'战斗数据　F2'};
const moveLabel={punch:'直拳',hook:'勾拳',kick:'踢腿',air:'飞踢',bolt:'魔法弹',sweep:'摆尾',
 wave:'能量球',bar:'金条',pulse:'星弹',pulseEnd:'星弹',ram:'冲撞',rocket:'小火箭',missile:'追踪弹'};

function resetPractice(keepBest=false){
 const best=keepBest?stats?.best:0,max=keepBest?stats?.max:0;
 stats={last:0,total:0,hits:0,best:best||0,max:max||0,keys:[],lastMove:'待机',quiet:0,
  recovery:false,drill:0};
 if(practice.energy)for(const p of players)p.power=powerCap(p);
}
function practiceDamage(target,damage,guarded){
 stats.quiet=0;
 if(target.i!==1)return;
 stats.last=damage;
 if(guarded||!damage)return;
 // A strike is recorded before the engine increments the attacker's combo.
 if(!players[0].link){stats.hits=0;stats.total=0}
 stats.hits++;stats.total+=damage;
 stats.max=Math.max(stats.max,stats.total);stats.best=Math.max(stats.best,stats.hits);
 stats.recovery=true;
}
function practiceStep(dt){
 stats.quiet+=dt;
 if(practice.energy)for(const p of players)p.power=powerCap(p);
 if(practice.heal&&stats.quiet>=1.5)for(const p of players)if(p.hp>0)p.hp=MAX_HP;
 if(practice.mode==='recover'&&stats.quiet>1.6)stats.recovery=false;
}
function recordKey(code){
 const i=keys[0].indexOf(code);
 if(i<0)return;
 stats.keys.push(['A','D','W','S','J','K','L'][i]);
 if(stats.keys.length>10)stats.keys.shift();
}
function resetPosition(){
 // Keep the current choices and training record. Rebuild fighters to clear every status.
 const previous=stats;
 setup();
 stats.best=previous.best;stats.max=previous.max;
 phase='play';counter=0;acc=0;sync();
}
function syncPractice(){
 const home=phase==='home'&&!paused&&!demo&&!window.NETROLE;
 $('level').hidden=!home||!bot;
 $('level').querySelector('b').textContent=levels[difficulty];
 $('train').hidden=!home;
 $('trainOptions').hidden=!training||paused||phase!=='play';
 document.querySelector('main').classList.toggle('training',training);
}
function startTraining(){
 if(!loaded||window.NETROLE||phase!=='home'||paused||demo)return;
 unlock();enterSelect();training=true;bot=true;practice.level=difficulty;sync();
}
function cycleDifficulty(){
 if(!loaded||window.NETROLE||training||paused||!bot||demo||!['home','select'].includes(phase))return;
 unlock();difficulty=(difficulty+1)%levels.length;sound('ui');sync();
}
function updatePanel(){
 $('dummyMode').value=practice.mode;
 $('drillMove').value=practice.move;
 $('drillMove').disabled=practice.mode!=='repeat';
 $('practiceLevel').selectedIndex=practice.level;
 $('practiceLevel').disabled=practice.mode!=='cpu';
 $('speed').value=practice.speed;
 for(const key in flags)$('opt-'+key).checked=practice[key];
 $('practiceTip').textContent={
  idle:'木桩不主动出招，角色被动仍生效。可用 R 清除状态并重置站位。',
  guard:'持续按住防御。防御槽耗尽后，陪练也会破防。',
  recover:'先接一招，能行动时立刻防御。用它检验连招是否有空隙。',
  attack:'主动靠近并连续出拳、踢腿。试着抓准时机完美格挡。',
  repeat:'陪练重复所选招式。练习必杀建议开启无限能量和不限次数。',
  cpu:'使用所选难度自由对战，难度只影响本次训练。'
 }[practice.mode];
}
function togglePanel(reset=false){
 if(!training||phase!=='play'||(paused&&!practiceOpen))return;
 practiceOpen=!practiceOpen;
 $('practicePanel').hidden=!practiceOpen;
 if(practiceOpen){
  updatePanel();$('dummyMode').focus();
 }else{
  document.activeElement?.blur();resetCpu();
  if(practice.energy)for(const p of players)p.power=powerCap(p);
  if(practice.repeatSpecial)for(const p of players){
   p.specialSpent=false;
   if(!p.arr)p.cuffed=false;
  }
 }
 clearKeys();paused=practiceOpen;syncVoice();
 if(reset)resetPosition();
 syncPractice();
 document.querySelector('nav').inert=practiceOpen;
}
function practiceKey(e,k){
 if(practiceOpen){
  if(['Escape','KeyT','KeyR'].includes(k)){
   e.preventDefault();if(!e.repeat)togglePanel(k==='KeyR');
  }else if(k==='Tab'){
   const focus=[...$('practicePanel').querySelectorAll('select:enabled,input,button')];
   const from=focus.indexOf(document.activeElement);
   e.preventDefault();focus[(from+(e.shiftKey?-1:1)+focus.length)%focus.length].focus();
  }
  return true;
 }
 let action;
 if(k==='KeyT'&&phase==='home')action=startTraining;
 else if(k==='KeyN'&&['home','select'].includes(phase))action=cycleDifficulty;
 else if(training&&phase==='play'&&!paused){
  action={KeyT:togglePanel,KeyR:resetPosition,F1:()=>practice.boxes=!practice.boxes,
   F2:()=>practice.stats=!practice.stats,F3:()=>practice.speed=practice.speed===1?.5:practice.speed===.5?.25:1}[k];
 }
 if(!action)return false;
 e.preventDefault();if(!e.repeat)action();return true;
}
function initPractice(){
 for(const [key,title] of Object.entries(flags)){
  const label=document.createElement('label'),box=document.createElement('input');
  box.type='checkbox';box.id='opt-'+key;box.onchange=()=>practice[key]=box.checked;
  label.append(title,box);$('practiceFlags').append(label);
 }
 $('dummyMode').onchange=e=>{practice.mode=e.target.value;stats.recovery=false;stats.drill=0;updatePanel()};
 $('drillMove').onchange=e=>{practice.move=e.target.value;stats.drill=0};
 $('practiceLevel').onchange=e=>practice.level=e.target.selectedIndex;
 $('speed').onchange=e=>practice.speed=Number(e.target.value);
 $('practiceDefaults').onclick=()=>{Object.assign(practice,defaults);updatePanel()};
 $('practiceReset').onclick=()=>togglePanel(true);
 $('practiceResume').onclick=$('trainOptions').onclick=()=>togglePanel();
 $('train').onclick=()=>{$('train').blur();startTraining()};
 $('level').onclick=()=>{$('level').blur();cycleDifficulty()};
}

function drawGuard(p,pos){
 const broken=p.broken>0,color=broken||p.guardHP<=25?'#ff685d':p.guard?'#fff5aa':'#58ebcc';
 const x=Math.min(pos(164),pos(620)),y=147;
 rect(x-3,y-3,462,15,ink);rect(x,y,456,9,'#42334b');
 const w=Math.round(456*p.guardHP/(p.guardLimit||GUARD.max));
 rect(p.i?x+456-w:x,y,w,9,color);
 if(p.guardHP<=25&&!broken){
  ctx.save();ctx.globalAlpha=.3+.25*Math.sin(tick*14);rect(x,y,456,9,'#ff4533');ctx.restore();
 }
 for(let j=1;j<4;j++)rect(x+114*j,y,2,9,ink);
 const value=broken?'破防 '+(Math.ceil(p.broken*10)/10).toFixed(1):'防 '+Math.ceil(p.guardHP);
 text(value,pos(610),148,17,broken?'#ffe94f':'#fff',4,p.i?'left':'right',1);
}
function drawTrainingBoxes(){
 ctx.save();ctx.lineWidth=3;
 const green='#53ff94',blue='#52bcff',red='#ff5046',yellow='#ffe457';
 function box(x,y,w,h,color){
  ctx.fillStyle=color+'25';ctx.strokeStyle=color;
  ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h)
 }
 const gap=150*clamp(1.25-Math.abs(players[0].y-players[1].y)/130,0,1);
 for(const p of players){
  const y=ground-p.y,o=players[1-p.i],height=o.action==='air'?370:340;
  // The engine tests the target's center line, not the opaque pixels of its sprite.
  box(p.x-6,y-height,12,height-15,green);
  if(gap&&!p.dash)box(p.x-gap/2,y-50,gap,50,blue);
  const a=moveFor(p);
  if(a&&a.reach&&p.action!=='bolt'&&p.age>=a.wind&&p.age<=a.end)
   box(p.x-18*p.face,y-a.level-4,p.face*(reachFor(p,p.action)+18),8,red);
  if(p.stamp)box(p.x-REVIEW.radius,ground-330,REVIEW.radius*2,330,yellow);
  if(p.dome)box(p.x-DOME.radius,y-360,DOME.radius*2,420,yellow);
  if(p.dash&&!p.dash.hit)box(p.dash.prev-p.dash.d*MOTOR.rear,ground-MOTOR.hitHeight,
   p.x-p.dash.prev+p.dash.d*(MOTOR.front+MOTOR.rear),MOTOR.hitHeight,yellow);
  if(p.pig&&!p.sew)box(p.x-SEW.barR,y-80,SEW.barR*2,80,yellow);
 }
 for(const s of shots){
  if(s.bolt||s.pulse)box(s.x-92,s.y-14,184,354,red);
  else box(s.x-105,ground-175,210,175,red);
 }
 for(const r of rockets){
  const w=r.big?88:56,h=r.big?120:95;
  box(r.x-w,r.y+150-h,2*w,2*h,red);
 }
 ctx.restore();
}
function drawPractice(){
 const [a,b]=players;
 const dim='#c4b6e3',cyan='#75f2de';
 const fmt=n=>String(Math.round(n*100)/100);
 const route=a.action&&({JJ:'勾拳',JK:'快踢',JJJ:'重拳',JJK:'挑飞',counter:'防反'})[a.route];
 const move=a.dash?'冲撞':a.cast||a.stamp||a.feast>RICE.duration-35&&!a.action?roster[a.role].skill:a.bao&&a.action==='wave'?'星链脉冲':route||moveLabel[a.action];
 if(move)stats.lastMove=move;
 const action=b.ban?'封禁':b.stamp?'审核中':b.broken?'破防':b.freeze?'硬控':b.pin?'束缚':b.stun?'受击':b.guard?'防御':b.action?'出招':b.y?'腾空':'自由';
 const timeLeft=Math.max(b.stun,b.block,b.freeze,b.pin,b.broken,b.ban*step);
 const mode=$('dummyMode').selectedOptions[0].textContent;
 rect(0,731,W,79,'#0c081ef7');rect(0,730,W,3,'#756089');
 if(practice.stats){
  const col=(x,title,v,c=paper)=>{text(title,x,753,16,dim);text(v,x,787,24,c,0,'center',1)};
  col(82,'当前 / 上一招',move||stats.lastMove,cyan);
  col(218,'单次伤害',fmt(stats.last));
  col(347,'连击伤害',fmt(stats.total),gold);
  col(500,'连击 / 最高',stats.hits+' / '+stats.best);
  col(942,'最高连伤',fmt(stats.max),gold);
  col(1077,'对手状态',action,cyan);
  col(1200,'硬直 / 受控',timeLeft.toFixed(2)+'s');
  col(1348,'陪练',practice.mode==='cpu'?levels[practice.level]:mode);
 }else{
  text('训练场　·　'+mode,300,771,26,cyan);
  text('F2　显示战斗数据',1125,771,24,paper);
 }
 rect(0,681,W,49,'#130d24ec');
 text('R 复位　T 设置　F1 判定　F2 数据　F3 速度',25,706,19,dim,0,'left');
 if(practice.history){
  text('输入',879,706,18,dim,0,'right');
  stats.keys.forEach((k,i)=>{const x=914+i*49;cut(x,690,38,31,4,'#3c3052');text(k,x+19,706,20,i===stats.keys.length-1?gold:paper)});
 }
 if(practice.boxes){
  const labels=['受击','攻击','碰撞','技能'];
  labels.forEach((s,i)=>text(s,537+i*74,706,19,['#53ff94','#ff7568','#52bcff','#ffe457'][i],0,'center',1));
 }
}
