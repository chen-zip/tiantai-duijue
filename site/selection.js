'use strict';
let draft=picks.slice(),ready=[false,false],lastPick=[0,0],beforeSelect;
// 只有在线房间限制选角归属。同机时仍可分别控制两栏。
const localSide=()=>window.NETROLE==='guest'?1:window.NETROLE==='host'&&window.NETPEER?0:-1;
const ownsSide=i=>window.NETROLE!=='viewer'&&!(i&&storyDraft&&!storyDraft.coop)&&(localSide()<0||localSide()===i);
const slotX=(side,index)=>8+side*874+(index%6)*92;
const slotY=index=>index<6?539:631;
const tips=[
 ['狂暴 8 秒，伤害提高 25%','攻击距离增加 50%'],
 ['变身黑熊 6 秒，攻速提高 30%','变身期间至少保留 1 点体力'],
 ['发射能量球，击飞对手','能量再次充满后可重复释放'],
 ['骑扫帚 10 秒，拳键发射魔法弹','腿键摆尾，击退效果翻倍'],
 ['光 领先≥20 距离+30 · 开大斩杀血量<50','暗 落后≥20 攻×3 受×1.5 · 人 10秒30盾'],
 ['护罩 7 秒，挡远程、推开近身对手','攻速提高 20%，攻击距离增加 30%'],
 ['召唤推进器，持续 10 秒','时间结束后将被逮捕'],
 ['骑上雅迪冠能，冲撞造成 78 点伤害','冲刺免疫控制，仍会受到伤害'],
 ['出拳或踢腿为缝纫机充能','蓄满 67 点束缚对手 5 秒，每秒扣 10 点'],
 ['三发星弹共 52 伤害，末发击飞','末发给 5 秒星盾和 1.2 秒霸体'],
 ['立即回 40 血，8 秒内再吃 3 口','勾拳或踢击命中回 20，间隔 1 秒'],
 ['连击、变招、完美格挡和破防积累违规值','满 50 可封禁附近对手 2 秒']
];
function portrait(role,side,x,y,size,bear=false,owner=side){
 if(role===FISH||role===CLAUDE)return duoPortrait(role,side,x,y,size);
 if(role===BAO)return baoPortrait((phase==='select'?draftSkin:baoSkin)[owner],side,x,y,size);
 const image=sprites[role===8?40:role===7?37:role===6?32:role===5?28:role===4?24:([3,13,6,19][role]??22)];
 const length=role===1?875:role===3?(bear?547:805):Math.min(image.width,image.height);
 const sx=role===7?0:role===1?(bear?899:0):role===3?(bear?1050:28):(image.width-length)/2;
 const flip=role===2?!side:side;
 ctx.save();ctx.translate(x+(flip?size:0),y);ctx.scale(flip?-1:1,1);
 ctx.drawImage(image,sx,role===3?(bear?20:0):(image.height-length)/2,length,length,0,0,size,size);
 ctx.restore();
}
function enterSelect(team=!!relay){
 if(phase==='select'||story)return;
 if(phase==='home'&&!paused)setup(true);
 teamDraft=team&&window.NETROLE!=='guest'?[[],[]]:null;
 beforeSelect={bot,phase,paused,tick,line,training};
 draftSkin.splice(0,2,...baoSkin);clearBaoKeys();baoFocus=0;
 draft=picks.slice();ready=[false,false];lastPick=[tick,tick];
 clearKeys();stopVoice();paused=false;phase='select';sound('ui');sync();
}
function exitSelect(){
 storyDraft=null;
 teamDraft=null;
 stopVoice();({bot,phase,paused,tick,line,training}=beforeSelect);sync();
}
function launchMatch(){
 if(storyDraft){launchStory();return}
 if(teamDraft){confirmPair();return}
 if(phase==='select'){randomMatch=false;picks=draft.slice();baoSkin.splice(0,2,...draftSkin);clearBaoKeys()}
 beat=0;setup();sync();
}
function pick(side,index){
 if(side&&storyDraft&&!storyDraft.coop)return;
 if(phase!=='select')return;
 stopVoice();
 baoFocus=side;
 draft[side]=teamDraft?nextAvailable(side,index,(index-draft[side]+roster.length)%roster.length===roster.length-1?-1:1):(index+roster.length)%roster.length;
 lastPick[side]=tick;ready[side]=false;
 sound('ui');syncSelect();
}
function confirmPick(side){
 if(side&&storyDraft&&!storyDraft.coop)return;
 if(phase!=='select')return;
 if(bot&&!side&&!storyDraft?.coop){launchMatch();return}
 ready[side]=!ready[side];sound(ready[side]?'full':'ui');
 if(ready.every(Boolean))launchMatch();else syncSelect();
}
function audition(side){
 if(mute)return;
 const role=draft[side];
 stopVoice();
 if(role===FISH||role===CLAUDE)return duoSound(role===FISH);
 if(role===BAO)sound('pulse3');
 else if(role===2)sound('wave');
 else if(role===6)tone(262,523,.7,.18,'square');
 else if(role===4)tone(440,660,.33,.15,'triangle');
 else say(['wang','special',null,'fan',null,'harry',null,'rider','zhu3'][role]);
}
function acceptSelection(){
 const side=localSide();
 if(side===-1)launchMatch();
 else if(side===0)confirmPick(0);
 else window.netChoose?.('ready');
}
function selectInput(k){
 if(k==='Escape'||k==='KeyQ')exitSelect();
 else if(k==='Enter'||k==='Space')acceptSelection();
 else if(k==='KeyA'||k==='KeyD')pick(0,draft[0]+(k==='KeyA'?-1:1));
 else if(k==='ArrowLeft'||k==='ArrowRight')pick(1,draft[1]+(k==='ArrowLeft'?-1:1));
 else if(k==='KeyJ'||k==='Digit1')confirmPick(Number(k==='Digit1'));
 else if(k==='KeyL'||k==='Digit3')audition(Number(k==='Digit3'));
}
function initSelect(){
 for(let side=0;side<2;side++){
  for(let k=0;k<roster.length;k++){
   const btn=document.createElement('button');
   btn.id='slot'+side+k;
   btn.style.left=(slotX(side,k)/W*100)+'%';
   btn.style.top=slotY(k)/H*100+'%';
   btn.onclick=()=>{
    if(!ownsSide(side))return;
    unlock();btn.blur();
    if(localSide()===1)window.netChoose?.('pick',k);else pick(side,k)
   };
   $('choices').append(btn);
  }
  const hints=document.createElement('div');
  hints.className='hints';
  hints.innerHTML='<span><kbd>'+(side?'←':'A')+'</kbd><kbd>'+(side?'→':'D')+'</kbd>切换</span>'+
   '<button><kbd>'+(side?'1':'J')+'</kbd><span id="lock'+side+'">确认</span></button>'+
   '<button><kbd>'+(side?'3':'L')+'</kbd><span id="listen'+side+'">试听</span></button>';
  hints.querySelectorAll('button').forEach((btn,j)=>btn.onclick=()=>{
   if(!ownsSide(side))return;
   unlock();btn.blur();if(j)audition(side);else if(localSide()===1)window.netChoose?.('ready');else confirmPick(side);
  });
  $('instructions').append(hints);
 }
}
function syncSelect(){
 const side=localSide();
 $('undoPair').hidden=!teamDraft?.[0].length||window.NETROLE==='guest';
 $('changeMode').hidden=side>=0||training||!!storyDraft;
 $('exitSelect').hidden=side===1;
 $('start').querySelector('b').textContent=storyDraft&&side<0?'进入剧情':teamDraft&&side<0?(teamDraft[0].length===2?'开战':'确认顺序'):training?'开始训练':side<0?'开始对战':ready[side]?'取消准备':'确认角色';
 $('start').querySelector('span').textContent=side===1?'1':'ENTER';
 document.querySelectorAll('#instructions .hints').forEach((row,i)=>{
  for(const btn of row.querySelectorAll('button'))btn.disabled=!ownsSide(i)
 });
 $('exitSelect').lastChild.textContent=beforeSelect.paused?'返回暂停':beforeSelect.phase==='result'?'返回结算':'返回首页';
 $('changeMode').querySelector('span').textContent=bot?'电脑陪练':'双人对战';
 for(let i=0;i<2;i++){
  $('lock'+i).textContent=bot&&!i&&!teamDraft?'开战':ready[i]?'取消':'确认';
  $('listen'+i).textContent=mute?'已静音':'试听';
  for(let k=0;k<roster.length;k++){
   const btn=$('slot'+i+k);
   if(!btn)continue;
   btn.disabled=!ownsSide(i)||!!teamDraft?.[i].includes(k);
   const idx=k,role=roster[k];
   btn.setAttribute('aria-label',playerTag(i)+' 选择'+(role?role.name:''));
   btn.setAttribute('aria-pressed',String(idx===draft[i]));
  }
 }
}
function drawStandee(side,role){
 const ease=Math.max(0,1-(tick-lastPick[side])/.18);
 const x=428-22*ease*ease,base=438;
 const duo=role===FISH||role===CLAUDE;
 const [sx,sy,sw,sh]=duo?[0,0,1254,1254]:role===BAO?baoFrames[draftSkin[side]][0]:role===1?[117,90,627,786]:role===3?[48,4,617,874]:(frames[role===8?6:role===7?5:role===6?4:role===5?3:role===2?1:(role===4?2:0)]||frames[0])[0];
 const height=(duo?320:306)+Math.round(Math.sin(tick*4+side)*3);
 const width=Math.round(sw*height/sh);
 const img=duo?duoPortraitSheet(role):role===BAO?sprites[43+draftSkin[side]]:sprites[[0,8,1,14,20,26,30,34,38][role]??20];
 ctx.save();
 ctx.beginPath();ctx.ellipse(x,base-3,155,18,0,0,Math.PI*2);
 ctx.fillStyle='#090621ad';ctx.fill();
 ctx.strokeStyle=colors[side];ctx.lineWidth=3;ctx.stroke();
 ctx.shadowColor=colors[side];ctx.shadowBlur=14;
 ctx.drawImage(img,sx,sy,sw,sh,x-width/2,base-height,width,height);
 ctx.restore();
}
function drawSide(i){
 const role=draft[i],r=roster[role],c=colors[i],a=i?'right':'left',at=x=>i?W-x:x;
 ctx.save();ctx.translate(at(0),0);ctx.scale(i?-1:1,1);
 ctx.save();
 ctx.beginPath();ctx.moveTo(0,100);ctx.lineTo(657,100);ctx.lineTo(554,510);ctx.lineTo(0,510);ctx.closePath();ctx.clip();
 rect(0,100,670,410,grad(100,410,...(i?['#83302b','#ad3b22','#391835']:['#073276','#1149b5','#121d51'])));
 ctx.save();ctx.globalAlpha=.39;
 portrait(role,0,-152,-55,815,false,i);
 ctx.restore();
 const shade=ctx.createLinearGradient(0,0,660,0);
 shade.addColorStop(0,'#090521ae');shade.addColorStop(.52,'#0d0a2c69');shade.addColorStop(1,dark[i]+'55');
 rect(0,100,669,410,shade);
 for(let k=0;k<27;k++){
  const y=105+(k*83)%395,x=(k*379+tick*55)%920-250;
  poly([x,y,x+166,y-18,x+184,y-17,x+19,y+2],c+'30');
 }
 ctx.restore();
 poly([650,101,659,101,556,507,547,507],c);
 poly([666,101,669,101,566,507,563,507],paper);
 drawStandee(i,role);
 poly([44,228,174,228,161,271,44,271],c,7);
 for(let n=0;n<3;n++)poly([184+n*17,228,195+n*17,228,182+n*17,271,171+n*17,271],c);
 ctx.restore();
 text(playerTag(i),at(105),248,34,ink,0,'center',2);
 text(r.name,at(44),313,r.name.length>4?41:60,paper,10,a,2);
 if(teamDraft)drawLineup(teamDraft[i],i,teamDraft[i].length,true);
 else if(ready[i])text('已就绪',at(53),375,30,gold,8,a,1.5);
}
function drawRoster(i){
 const c=colors[i],idx=draft[i],cx=i?1164:276;
 const r=roster[idx],tip=tips[idx];
 ctx.save();
 text(r.skill,cx,456,30,gold,6,'center',1.2);
 for(let row=0;row<2;row++)text(tip[row],cx,488+row*26,21,row? '#cdc8ef':paper,3);
 for(let k=0;k<roster.length;k++){
  const x=slotX(i,k),y=slotY(k),on=idx===k;
  const label=roster[k].name;
  if(on){ctx.shadowColor=c;ctx.shadowBlur=12}
  cut(x-2,y-2,94,86,6,on?c:'#524565');ctx.shadowBlur=0;
  rect(x+2,y+2,86,78,ink);
  ctx.save();ctx.beginPath();ctx.rect(x+3,y+3,84,57);ctx.clip();
  portrait(k,i,x+3,y-7,84);ctx.restore();
  if(!on)rect(x+3,y+3,84,57,'#10092351');
  rect(x+2,y+59,86,21,on?c:'#211a37');
  ctx.save();ctx.translate(x+45,y+69);
  ctx.font='18px Pixel, "Microsoft YaHei", sans-serif';
  ctx.scale(Math.min(1,81/ctx.measureText(label).width),1);
  text(label,0,0,18,on?ink:paper,0,'center',.7);ctx.restore();
  if(teamDraft?.[i].includes(k)){
   rect(x+2,y+2,86,78,'#0e0b20bf');
   text('第 '+(teamDraft[i].indexOf(k)+1)+' 位',x+45,y+41,20,c);
  }
  if(on){
   poly([x,y,x+32,y,x,y+28],c);
   poly([x+90,y+82,x+77,y+82,x+90,y+69],paper);
   rect(x+2,y+1,86,2,paper)
  }
 }
 ctx.restore()
}
function drawSelect(){
 ctx.save();
 ctx.drawImage(sprites[2],0,-95,1440,810);rect(0,0,W,H,'#120f32a1');
 rect(0,100,W,415,grad(100,415,'#150920ff','#0f092729','#08041caa'));
 rect(0,445,W,365,grad(445,365,'#221b40','#100b25','#140e2a'));
 ctx.save();ctx.beginPath();ctx.rect(0,100,W,345);ctx.clip();
 for(let i=0;i<2;i++)drawSide(i);
 ctx.restore();
 if(storyDraft?.coop)text('接力',720,278,58,gold,10,'center',3);
 else{ctx.save();ctx.translate(720,275);ctx.scale(1.12,1.12);ctx.translate(-720,-459);vs();ctx.restore()}
 rect(0,0,W,100,grad(0,100,'#31244a','#1a1230','#0e0a22'));
 rect(0,97,W,6,ink);rect(0,97,720,3,colors[0]);rect(720,97,720,3,colors[1]);
 poly([440,0,1000,0,920,114,520,114],'#140e2a',5);
 for(let s of [-1,1]){
  ctx.save();ctx.translate(720,57);ctx.scale(s,1);
  for(let j=0;j<3;j++){
   const x=163+j*24;
   poly([x,0,x+13,-19,x+27,-19,x+14,0,x+27,19,x+13,19],['#ffdf51','#f69930','#ba5d29'][j]);
  }
  ctx.restore();
 }
 text(storyDraft?(storyDraft.coop?'双人接力':'选择主角'):teamDraft?'3V3 车轮战':'角色选择',720,52,teamDraft||storyDraft?45:61,grad(20,64,'#ffffff','#fff8ce','#ffd65a'),9,'center',2);
 rect(0,443,W,4,'#070520');rect(0,443,532,3,colors[0]);rect(908,443,532,3,colors[1]);
 for(let i=0;i<2;i++){
  const cx=i?1164:276;
  cut(cx-137,434,274,44,9,'#211a3d');drawRoster(i)
 }
 const me=localSide();
 const status=window.NETROLE==='viewer'?'观战 · 等待双方选角':me>=0?(ready[me]?'等待对手确认':ready[1-me]?'对手已就绪':'选择你的角色'):
  training?'选择角色和陪练':bot?'电脑 · '+levels[difficulty]:ready[0]?'等待 2P 确认':ready[1]?'等待 1P 确认':'双方选择角色';
 text(storyDraft?(storyDraft.coop?'两位主角轮流出战':'右侧为本关对手'):teamDraft?'第 '+(teamDraft[0].length+1)+' 位出场':status,720,505,26,paper,5,'center',1);
 for(const i of [0,1]){
  const x=i?793:647,on=ready[i];
  cut(x-63,534,126,36,5,on?colors[i]:'#302543');
  text(playerTag(i)+(on?' 就绪':bot&&i?storyDraft?' 守关':' 陪练':' 选角'),x,552,20,on?ink:colors[i],0,'center',.7);
 }
 if(!teamDraft?.[0].length)text(storyDraft?'第 '+(storyDraft.index+1)+' 关 · '+chapters[storyDraft.index].title:teamDraft?'按出场顺序选满三人':training?'训练中按 T 设置陪练':bot&&me<0?'N 切换难度':'奶龙、Claude 可多次必杀',720,689,20,'#c5bce0',3);
 rect(0,728,W,82,'#0c081e');rect(0,728,W,3,'#453759');
 ctx.restore();
}
