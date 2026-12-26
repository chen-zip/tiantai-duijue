'use strict';
// 地图和剧情由本机或房主推进。存档只写入可重建的节点，不记录半场战斗。
let Q=null,caseHome=null,caseCheckpoint=null,caseAuto=false,caseNext=0,caseWarning='';
const caseSlot='tiantai.fees.1';
const cloneCase=o=>JSON.parse(JSON.stringify(o));
const remoteCase=()=>['guest','viewer'].includes(window.NETROLE);
const sampleCase=a=>a[Math.floor(Math.random()*a.length)];
function shuffled(a){
 const pool=a.slice(),out=[];
 while(pool.length)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
 return out;
}
function caseSave(){
 try{
  const s=JSON.parse(localStorage.getItem(caseSlot));
  if(s?.version===1&&s.run?.team?.length&&s.checkpoint)return s;
 }catch{}
 return null;
}
function casePersist(){
 if(!Q||remoteCase()||['fight','cover','confirm'].includes(Q.page))return;
 try{localStorage.setItem(caseSlot,JSON.stringify({version:1,run:Q,checkpoint:caseCheckpoint}));caseWarning=''}
 catch{caseWarning='浏览器未开放本地存档，请勿刷新'}
}
function casePush(){
 Q.rev++;Q.vote=null;caseNext=tick+(Q.scene==='intro'?9:3.8);
 phase='adventure';paused=false;clearKeys();stopBgm();stopUlt();stopHarryBgm();
 casePersist();sync();window.netCase?.();
}
function closeCase(){
 if(caseHome){
  picks=caseHome.picks;bot=window.NETPEER?false:caseHome.bot;baoSkin.splice(0,2,...caseHome.skins);
 }
 Q=caseHome=caseCheckpoint=null;caseAuto=false;caseWarning='';
}
// 首版存档没有难度，双难度版本使用 hard 布尔值。
const caseTier=run=>run.tier??(run.hard?1:0);
const caseMode=tier=>['普通','困难','极限'][tier];
function newInvestigation(tier){
 if(!Q.saved)return beginCase(false,tier);
 Q.pendingTier=tier;Q.page='confirm';
}
function beginCase(resume=false,tier=0){
 if(remoteCase()||!['home','adventure'].includes(phase)||paused||demo||!loaded)return;
 const save=resume&&caseSave();
 if($('modePicker').open)$('modePicker').close();
 caseHome??={picks:picks.slice(),skins:baoSkin.slice(),bot};
 setupCaseBase();
 if(save){
  Q=save.run;caseCheckpoint=save.checkpoint;
  Q.tier=caseCheckpoint.tier=caseTier(Q);
 }else{
  Q={rev:0,tier,chapter:0,stage:0,team:[],money:20,bag:[0],relic:[],proof:[],boost:[],seen:[],log:[],
   medals:[],focus:4,actions:3,done:[],tutor:false,solo:true,wins:0,visits:[],usedLife:false};
  recruit(4);caseRoute();caseSpeak('intro','opening');
  caseCheckpoint=cloneCase(Q);
 }
 casePush();
}
function setupCaseBase(){
 bot=true;training=randomMatch=false;relay=teamDraft=null;baoSkin.fill(0);stopVoice();clearKeys();
}
function exitCase(){setup(true);sync()}
function caseRoute(){
 const c=Q.chapter;
 const side=()=>sampleCase(['event','lead','rest','store','pocket','rice']);
 const pair=(a,b)=>shuffled([a,a===b?'event':b]);
 Q.route=[
  [shuffled(['pocket','lead','court']),pair('rice','event'),['fish']],
  [pair('drill','event'),pair('rest','lead'),['bear']],
  [pair('ride','elite'),pair('clinic',side()),['wand']],
  [pair('rocket','drill'),pair('lead','perk'),['warehouse']],
  [pair('star','elite'),pair('store','clinic'),['ban']]
 ][c]||[];
 Q.path=[];Q.stage=0;
}
function caseChapter(){
 Q.chapter++;Q.node=null;Q.note='章节完成 · 体力保留，休息或使用食物可继续恢复';
 caseRoute();
 if(Q.chapter===5){Q.actions=hasMember(7)?4:3;caseSpeak('last','hub')}
 else Q.page='map';
 caseCheckpoint=cloneCase(Q);
}
const hasMember=id=>Q.team.some(m=>m.id===id);
const member=id=>Q.team.find(m=>m.id===id);
const living=()=>Q.team.filter(m=>m.hp>0);
const hasBoost=id=>Q.boost.includes(id);
const maxLife=()=>200+(hasBoost(0)?20:0)+(Q.tutor?20:0);
const hasRelic=id=>Q.relic.includes(id);
const hasProof=id=>Q.proof.includes(id);
function recruit(id){
 if(!hasMember(id))Q.team.push({id,hp:maxLife(),power:0,shield:0,extra:0});
}
function recover(m,n){if(m?.hp>0)m.hp=Math.min(maxLife(),m.hp+n)}
function collect(list,id){if(!list.includes(id))list.push(id)}
function giveFood(i){if(Q.bag.length<5)Q.bag.push(i);else Q.money+=foods[i][1]}
function eatCase(m,i){
 const n=[m.id===10?50:25,40,0,25,60,100][i];
 recover(m,Math.round(n*(hasBoost(6)?1.5:1)));
 if(i===1)m.shield=Math.max(m.shield,20);
 if(i===2)m.power=Math.min(m.id===11?50:100,m.power+30);
 if(i===3)m.extra=.05;
}
function newProof(){
 const id=[0,1,2,3,4,5].find(n=>!hasProof(n));
 if(id==null){Q.money+=15;return '账已对清，跑腿费 +15 元'}
 collect(Q.proof,id);return '获得证据 · '+evidence[id][0];
}
function caseSpeak(scene,next){
 Q.scene=scene;Q.line=0;Q.after=next;Q.page='talk';
}
function casePageEnd(){
 // 序章两幕共九句，旧存档从原句继续。
 return Q.scene==='intro'?(Q.line<5?5:caseLines.intro.length):Q.line+1;
}
function caseDialog(){
 const lines=caseLines[Q.scene];
 Q.log.push(...lines.slice(Q.line,Q.skip?undefined:casePageEnd()));
 Q.log=Q.log.slice(-100);
 if(!Q.skip){Q.line=casePageEnd();if(Q.line<lines.length)return}
 Q.skip=false;collect(Q.seen,Q.scene);
 try{localStorage.setItem(caseSlot+'.read.'+Q.scene,'1')}catch{}
 Q.page=Q.after;
 if(Q.page==='prep')casePrep();
}
function caseVisit(node){
 if(node==='ban')node='verify';
 Q.node=node;Q.note=Q.summary='';Q.focus=living()[0].id;
 if(caseLines[node]){
  const after={rice:'shop',store:'shop',ride:'ad',magic:'relicHelp',boss:'offer'}[node]||'prep';
  caseSpeak(node,after);return;
 }
 if(node==='drill'||node==='elite'||node==='court')return casePrep();
 if(node==='rest'){Q.team.forEach(m=>recover(m,50));return caseDone('睡到下课，全队存活队员恢复 50 血。')}
 if(node==='pocket'){Q.money+=20;return caseDone('帮老师搬完两摞资料，获得 20 元。')}
 if(node==='lead')return caseDone(newProof());
 if(node==='perk')return casePerks();
 if(node==='event'){
  if(!Q.events?.length)Q.events=shuffled(caseEvents.map((_,i)=>i));
  Q.event=Q.events.pop();
 }
 Q.page=node;
}
function caseDone(note){
 Q.note=note;Q.page='receipt';
}
function caseAdvance(){
 if(Q.chapter===5){
  Q.done.push(Q.node);
  if(Q.node==='ride'&&hasMember(7))Q.actions++;
  Q.actions--;Q.page='hub';return;
 }
 if(++Q.stage===Q.route.length)caseChapter();
 else Q.page='map';
}
function casePerks(){
 Q.roll=shuffled(traits.map((_,i)=>i).filter(i=>!hasBoost(i))).slice(0,3);
 Q.page='boost';
}
function casePrep(){
 Q.page='prep';Q.order=living().map(m=>m.id);Q.focus=Q.order[0];Q.note='';
}
function caseBoss(){
 Q.chapter=6;Q.node='boss';Q.route=[];Q.path=[];Q.stage=0;Q.note='';
 caseSpeak('boss','offer');caseCheckpoint=cloneCase(Q);
}
function endCase(id){
 Q.ending=id;Q.page='ending';Q.node=null;
 if(id!=='deal'&&id!=='failed'){
  if(Q.solo)collect(Q.medals,'一个人的正义');
  if([4,10,1,3,7,6,9,11,5].every(i=>member(i)?.hp>0))collect(Q.medals,'一个都不能少');
 }
 try{
  const list=caseAlbum();collect(list,id);
  localStorage.setItem(caseSlot+'.album',JSON.stringify(list));
 }catch{}
}
function caseAlbum(){try{return JSON.parse(localStorage.getItem(caseSlot+'.album'))||[]}catch{return []}}
function caseWin(){
 const k=Q.node,f=Q.fight,player=players[0];
 if(k!=='revive'){Q.wins++;Q.money+=k==='elite'?25:15}
 if(k!=='revive'&&k!=='boss'){
  const healed=[];
  for(const id of f.used){
   const m=member(id);
   if(m.hp<=0)continue;
   const before=m.hp;
   const bonus=id===player.role?((hasRelic(0)?10:0)+(f.noHit?10:0)):0;
   recover(m,18+(hasBoost(3)?10:0)+bonus);
   if(m.hp>before)healed.push(roster[id].name+' +'+Math.round(m.hp-before));
  }
  if(healed.length)Q.summary+=' · 恢复 '+healed.join('、');
 }
 Q.fight=null;
 if(k==='boss'){
  if(f.chicken)collect(Q.medals,'食堂的复仇');
  endCase(Q.proof.length===6&&Q.relic.length===4?'truth':Q.proof.length>=4?'justice':'ordinary');
  return;
 }
 if(k==='revive'){
  const m=member(Q.rescue);m.hp=70;Q.teaChapter=Q.chapter;Q.node=Q.previous;
  Q.page=Q.returnTo;Q.note=roster[m.id].name+' 复活赛获胜，恢复 70 血。本章冰红茶已救过人。';return;
 }
 if(k==='fish'){
  recruit(10);collect(Q.relic,0);giveFood(0);giveFood(0);
  return caseDone('大肥鱼入队！白米饭 ×2。饭盆底下竟然藏着金杯，承伤降低 15%。');
 }
 if(k==='bear'){
  recruit(1);collect(Q.proof,1);
  return caseDone('大肥鱼：已完成思考，鹿鸽可能是友方单位。鹿鸽加入，拿到了收费通知单。');
 }
 if(k==='wand'){
  recruit(3);collect(Q.relic,1);
  return caseDone('凡德尔加入。获得宝剑，全队增伤 15%。这把剑也能切开食堂的鸡排。');
 }
 if(k==='warehouse'){
  collect(Q.proof,3);
  if(f.device?.hp<=0){collect(Q.proof,5);collect(Q.relic,2)}
  if(clock>=30)Q.money+=30;
  Q.note=(hasRelic(2)?'碎纸机停了！获得冠冕、完整账本和校服合同。':'只抢下了校服合同。晚自习还能回仓库找冠冕。')+(clock>=30?' 速度奖 +30 元。':'');
  Q.page='reward';return;
 }
 if(k==='verify'){
  Q.node='ban';caseSpeak('ban','prep');return;
 }
 if(k==='ban'){Q.page='banChoice';return}
 if(k==='elite')return casePerks();
 if(k==='tutor'){
  Q.tutor=true;Q.team.forEach(m=>recover(m,20));return caseDone('激爆潜能！生命上限 +20，能量获取 +15%，决战初始能量 +20。');
 }
 if(k==='court'){giveFood(1);return caseDone('望前臣：激爆潜能！这块硬邦邦的鸡排归你了。奖金 15 元，背包满时鸡排折现。')}
 if(k==='drill')return caseDone('体育课合格，领到一张盖着红章的 15 元代金券。');
 recruit(caseFoes[k][0]);
 caseDone(({ride:'小4k 入队。晚自习多一次行动。',rocket:'小勤收起火箭，跟上了队伍。破坏装置的效率翻倍。',star:'豆包加入，可提前看到随机事件。',magic:'哈利加入。每战抵消一次金条投掷。'})[k]);
}
function caseDefeat(){
 const k=Q.node;Q.fight=null;
 if(k==='revive'){Object.assign(member(Q.rescue),{hp:0,power:0});Q.node=Q.previous;Q.page=Q.returnTo;Q.note='复活赛失利。瓶盖上写着：谢谢参与。';return}
 if(['rocket','tutor','ride','star','magic','court','drill','elite'].includes(k)&&living().length){
  return caseDone(k==='rocket'?'警笛响了，小勤被带走了。晚自习还有一次机会。':'挑战未通过。剩下的同学继续调查。');
 }
 if(k==='boss')return endCase('failed');
 Q.page='lost';
}
function caseEventOptions(add){
 const done=caseDone,m=member(Q.focus);
 switch(Q.event){
 case 0:
  add('趁热吃',hasRelic(1)?'用宝剑切开 · 恢复 50 血':'八成恢复 40 血，可能硌牙',()=>{
   const n=hasRelic(1)?50:Math.random()<.8?40:-5;
   m.hp=clamp(m.hp+n,1,maxLife());done(n>0?'这就是硬菜。恢复 '+n+' 血。':'牙磕了，最多损失 5 血。');
  });
  add('当暗器','收进背包，战斗中按 Y 投掷',()=>{giveFood(1);done('获得硬邦邦大鸡排。')});break;
 case 1:
  add('自愿购买','15 元 · 增伤 8%',()=>{Q.money-=15;collect(Q.boost,1);done('资料终于有用了。')},Q.money<15||hasBoost(1));
  add('去办公室说明','获取一条线索',()=>done(newProof()));
  if(hasMember(11))add('封禁群管理员','Claude 出手 · 全队恢复 20',()=>{Q.team.forEach(a=>recover(a,20));done('群主已被移出群聊。')});break;
 case 2:
  add('等它想完','获得线索',()=>done(newProof()));
  add('投喂白米饭','消耗 1 碗，获得强化',()=>{Q.bag.splice(Q.bag.indexOf(0),1);casePerks()},!Q.bag.includes(0));break;
 case 3:
  add('拿走收据','获取一条线索',()=>done(newProof()));
  add('拿走信封','获得 50 元',()=>{Q.money+=50;done('你把钱放进了调查经费里。')});break;
 case 4:
  add('听完广告','获得 20 元',()=>{Q.money+=20;done('现在只要 2499！')});
  add('换个频道','随机获得零食',()=>{giveFood(sampleCase([1,2,3]));done('从电视柜底下摸到了一袋零食。')});break;
 case 5:
  add('原地装睡','全队存活队员恢复 25',()=>{Q.team.forEach(a=>recover(a,25));done('没人叫醒你们。')});
  add('直接迎上去','去做一套模拟考，胜利得强化',()=>caseVisit('elite'));break;
 }
}

// 所有选项由本地状态生成。联机只接收建议的序号，房主执行实际变化。
function caseOptions(){
 const opts=[],add=(label,desc,action,off=false,food=-1)=>opts.push({label,desc,action,off,food});
 const go=page=>()=>{Q.page=page};
 const done=caseDone;
 const who=member(Q.focus);
 switch(Q.page){
 case 'cover':
  if(Q.saved)add('继续调查',Q.saved,()=>beginCase(true));
  add('普通 · 新调查','招募战较轻松，适合初次调查',()=>newInvestigation(0));
  add('困难 · 新调查','对手更强，首领更频繁反击',()=>newInvestigation(1));
  add('极限 · 新调查','主线天中之颠，解锁专属战斗机制',()=>newInvestigation(2));
  break;
 case 'confirm':
  add('保留存档','返回',go('cover'));add('重新开始 · '+caseMode(Q.pendingTier),'覆盖本机当前进度',()=>beginCase(false,Q.pendingTier));break;
 case 'talk':
  add('继续','Enter',caseDialog);
  add(caseAuto?'停止自动':'自动播放','',()=>{caseAuto=!caseAuto});
  if(Q.seen.includes(Q.scene)||caseRead(Q.scene))add('跳过已读','',()=>{Q.skip=true;caseDialog()});
  break;
 case 'opening':
  add('立即逃跑','绕到小卖部，捡到 15 元',()=>{Q.money+=15;doneIntro('逃跑是门技术，跑腿费 +15 元。')});
  add('悄悄录音','录下送礼对话，逃跑损失 15 血',()=>{member(4).hp-=15;collect(Q.proof,0);doneIntro('证据：送礼录音。翻窗时扭了脚，−15 血。')});
  add('敲门送作业','顺便记下桌上的采购单',()=>{collect(Q.proof,2);doneIntro('桌上的采购单，比群里报价少了一个零。')});
  break;
 case 'map':
  for(const node of Q.route[Q.stage]){
   const [title,d]=caseNodes[node];
   add(title,node==='event'&&hasMember(9)&&Q.events?.length?caseEvents[Q.events.at(-1)][0]:d,()=>{Q.path.push(node);caseVisit(node)});
  }
  break;
 case 'event':caseEventOptions(add);break;
 case 'ad':
  add('听完广告','原价小4000 · 接受试骑挑战',()=>{collect(Q.medals,'忠实听众');casePrep()});
  add('帮忙转发','不切磋，获得 20 元车费',()=>{Q.money+=20;done('朋友圈第一条评论：包邮吗？')});break;
 case 'relicHelp':
  add('接受挑战','招募哈利，挡下首枚金条',casePrep);
  add('寻找缺失圣物','找回冠冕或挂坠盒',()=>{const n=hasRelic(2)?3:2;collect(Q.relic,n);done('找到了'+relics[n][0])},Q.relic.length>=4);break;
 case 'offer':
  add('上天台对账','安排所有存活队员的出场顺序',casePrep);
  add('听听他的条件','一把钥匙换取沉默',go('deal'));break;
 case 'deal':
  add('交出钥匙','回到决战准备',casePrep);add('接下这笔生意','提前结束本次调查',()=>endCase('deal'));break;
 case 'shop':
  for(const id of Q.node==='rice'?[0,1,4,5]:[2,3,0,1]){
   const [label,price,desc]=foods[id],cost=Math.ceil(price*(Q.node==='rice'&&hasMember(10)?.7:1));
   add(label+' · ¥'+cost,desc,()=>{Q.money-=cost;Q.bag.push(id);Q.note=label+' 已放入背包'},Q.money<cost||Q.bag.length>=5,id);
  }
  add('离开','背包限 5 格，随时可在地图使用',caseAdvance);break;
 case 'clinic':
  for(const m of Q.team){
   const dead=m.hp<=0;
   add(roster[m.id].name+' · '+Math.ceil(m.hp)+' 血',dead?'复活至 80 血 · ¥30':'免费治疗 50 血',()=>{
    if(dead){Q.money-=30;m.hp=80}else recover(m,50);
    done('处理完毕。下次挂号请带学生证。');
   },dead?Q.money<30:m.hp>=maxLife());
  }
  add('不用治疗','继续调查',caseAdvance);break;
 case 'boost':
  for(const id of Q.roll)add(...traits[id],()=>{collect(Q.boost,id);if(!id)Q.team.forEach(m=>recover(m,20));done('获得强化 · '+traits[id][0])});
  break;
 case 'banChoice':
  add('邀请 Claude','招募管理员，获得挂坠盒',()=>{recruit(11);collect(Q.relic,3);done('账号已解封。Claude 把挂坠盒从隔离区放了出来。')});
  add('导出后台记录','获得异常转账和一份额外证据',()=>{collect(Q.proof,4);done(newProof())});
  add('全班解封','获得 60 元和全队 30 血',()=>{Q.money+=60;Q.team.forEach(m=>recover(m,30));done('同学们给你发来一个大红包。')});break;
 case 'reward':add('领取强化','三选一',casePerks);break;
 case 'receipt':add('继续调查',Q.chapter===5?'返回晚自习':'前往下一步',caseAdvance);break;
 case 'hub':{
  const list=['ride','rocket','star','tutor','magic','clinic','rest','rice','store','lead'];
  for(const node of list){
   if(hasMember(caseFoes[node]?.[0])||Q.done.includes(node)&&node!=='lead')continue;
   add(caseNodes[node][0],caseNodes[node][1],()=>caseVisit(node),!Q.actions||node==='magic'&&Q.relic.length<3);
  }
  if(Q.relic.length<4)add('追回圣物','补一件缺失圣物',()=>{
   collect(Q.relic,hasRelic(2)?3:2);Q.actions--;Q.note='找回了失落的圣物。';
  },!Q.actions);
  add('前往天台','结束准备，进入最终章',caseBoss);
  break;
 }
 case 'prep':{
  const boss=Q.node==='boss';
  add('开始战斗',boss?'存活队员依次接战，首领血量保留':'前 3 人出战，其余队员休息',startCaseFight);
  if(window.NETPEER||!window.NETROLE)add('出战控制 · '+(Q.turn?'2P':'1P'),'切换主控，同机也可接力',()=>{Q.turn=Q.turn?0:1});
  break;
 }
 case 'bag':
  Q.bag.forEach((id,i)=>{
   const dead=who.hp<=0,used=Q.teaChapter===Q.chapter;
   add(foods[id][0],dead&&id===2?(used?'本章已复活过队员':'70 血单挑 · 胜利复活至 70 血'):foods[id][2],()=>{
    Q.bag.splice(i,1);
    if(dead){Q.rescue=who.id;Q.previous=Q.node;Q.node='revive';Q.order=[who.id];startCaseFight()}
    else{eatCase(who,id);Q.note=roster[who.id].name+' 使用了'+foods[id][0]}
   },dead&&(used||id!==2||!['map','hub'].includes(Q.returnTo)),id);
  });
  add('返回','继续当前路线',go(Q.returnTo));break;
 case 'lost':case 'ending':
  if(Q.page==='lost'||Q.ending==='failed')add('重试本章','恢复本章开始时的队伍和物资',()=>{Q=cloneCase(caseCheckpoint)});
  else add('新一轮调查','重新选择难度和路线',()=>{setup(true);openCase()});
  add('返回首页','进度自动保存',exitCase);break;
 case 'file':case 'history':add('返回','',go(Q.returnTo));break;
 }
 return opts;
}
function caseRead(scene){try{return localStorage.getItem(caseSlot+'.read.'+scene)==='1'}catch{return false}}
function doneIntro(note){
 Q.note=note;Q.node='escape';Q.order=[4];startCaseFight();
}
function finishEscape(passed){
 // 序章只结算选择和奖励，保留录音时扭伤的代价。
 Object.assign(member(4),Q.fight.before);
 if(passed){Q.wins++;Q.money+=5}
 Q.note=(passed?'突围成功，捡到 5 元。':'下课铃响，趁人群溜走。')+Q.note;
 Q.node=null;Q.fight=null;Q.page='map';caseCheckpoint=cloneCase(Q);
}
function casePanel(page){
 if(['history','file','bag'].includes(Q.page))return;
 Q.returnTo=Q.page;Q.page=page;
 if(!member(Q.focus))Q.focus=Q.team[0].id;
}
function caseCommand(key,fromGuest=false){
 if(!Q||phase!=='adventure'||viewing())return;
 if(window.NETROLE==='guest'){window.netChoose?.('vote',key);return}
 const options=caseOptions();
 if(fromGuest){
  if(!Number.isInteger(key)||!options[key]||options[key].off)return;
  Q.vote=key;window.netCase?.();return;
 }
 if(key==='prev'||key==='next'){caseScroll+=key==='prev'?-1:1;return}
 if(key==='home'){exitCase();return}
 if(typeof key==='string'){
  if(key.startsWith('pick')){
   const id=Number(key.slice(4));if(!member(id))return;
   Q.focus=id;
   if(Q.page==='prep'&&Q.order.includes(id))Q.order=[id,...Q.order.filter(n=>n!==id)];
  }else if(key==='return')Q.page=Q.returnTo;
  else casePanel(key);
 }else{
  const choice=options[key];if(!choice||choice.off)return;
  choice.action();
 }
 if(Q&&phase==='adventure'){sound('ui');casePush()}
}
