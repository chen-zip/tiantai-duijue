'use strict';
// 只保存下一关的编号。阵容、临时状态和房间信息不写入本机存档。
const chapters=[
 {enemy:10,level:0,time:'16:40',place:'食堂',title:'一碗饭的时间',
  scene:['约好五点半拍毕业照，相机却不见了。','最后借走它的人，正把第三碗米饭扣进盘子里。'],
  line:'相机？放车筐里了。想知道谁的车，先陪我消消食！',
  tip:'趁他吃完饭还没打出追击，拉开距离，别让他继续回血。'},
 {enemy:7,level:0,time:'16:48',place:'车棚',title:'空空的车筐',
  scene:['车筐里只剩下两截肩带，车把上挂着张借条。','借用相机一台，拍摄火箭升空。落款是小勤。'],
  line:'车钥匙在我手里。你要搭便车，得先躲过这一趟！',
  tip:'看见车头冲过来，提前起跳。落地后再追击。'},
 {enemy:6,level:1,time:'16:56',place:'操场',title:'倒数三秒',
  scene:['火箭架上绑着的，正是班里那台老相机。','快门线和点火线缠在了一起。小勤已经开始倒数了。'],
  line:'三、二……哎，你别拔线！要停就把发射架打掉！',
  tip:'普攻能摧毁发射架。靠近它，别在远处硬接导弹。'},
 {enemy:11,level:1,time:'17:07',place:'机房',title:'账号异常',
  scene:['相机拿回来了，屏幕却只剩一行红字。','“一分钟内上传了三百张天空。相册已被冻结。”'],
  line:'申诉已收到。请完成一次真人验证，证明你是同学。',
  tip:'避免连续挨打。对手的违规值满了，提防近距离封禁。'},
 {enemy:1,level:1,time:'17:18',place:'楼梯口',title:'还差一个人',
  scene:['相册解锁了。三好东拍的每一张合影里都没有他自己。','鹿鸽抱着三脚架，拦在通往天台的最后一级台阶上。'],
  line:'他说只负责拍照。你赢了，我就偷偷把架子借给你。',
  tip:'黑熊形态下对手至少保留一血。守住距离，等变身结束。'},
 {enemy:4,level:2,time:'17:29',place:'天台',title:'镜头的另一边',
  scene:['快门调好了十秒倒计时。人群中间空着一个位置。','三好东还是不肯过去。他把相机交到你手里，笑了笑。'],
  line:'最后一场。你赢，我站中间。你输，明年还得回来拍。',
  tip:'开大时血差决定形态。他落后 20 血会进入暗形态，注意防反。'}
];
const storyKey='tiantai.duel.photo.v1';
let story=null,storyDraft=null,storyHome=null;
function unlockedStage(){
 try{const n=Number(localStorage.getItem(storyKey));return Number.isInteger(n)&&n>=0&&n<=chapters.length?n:0}catch{return 0}
}
function saveStage(){
 if(win!==0||!story||viewing()||window.NETROLE==='guest')return;
 try{localStorage.setItem(storyKey,String(Math.max(unlockedStage(),story.index+1)))}catch{}
}
function storyMenu(){
 const n=unlockedStage();
 $('photoNew').textContent=n?'从头开始':'开始闯关';
 $('photoResume').hidden=!n;
 $('photoResume').textContent=n===chapters.length?'重温终章':'继续第 '+(n+1)+' 关';
 $('photoTeam').textContent=bot&&!window.NETPEER?'单人 · 六关 · G 续关':'双人接力 · 六关 · G 续关';
}
function pickStory(resume=false){
 if(phase!=='home'||viewing()||window.NETROLE==='guest'||paused||demo)return;
 if($('modePicker').open)$('modePicker').close();
 const index=resume?Math.min(unlockedStage(),chapters.length-1):0;
 enterSelect(false);
 storyDraft={index,coop:!bot||!!window.NETPEER};
 if(!storyDraft.coop)draft[1]=chapters[index].enemy;
 sync();
}
function launchStory(){
 storyHome={picks:picks.slice(),skins:baoSkin.slice(),bot};
 story={...storyDraft,heroes:draft.slice(),skins:draftSkin.slice(),ending:false};
 storyDraft=null;relay=null;randomMatch=false;clearBaoKeys();
 stageStart();
}
function stageStart(){
 const turn=story.coop?story.index%2:0;
 picks=[story.heroes[turn],chapters[story.index].enemy];
 baoSkin.splice(0,2,story.skins[turn],0);
 bot=true;beat=0;setup();sync();
}
function leaveStory(){
 if(storyHome){
  picks=storyHome.picks;baoSkin.splice(0,2,...storyHome.skins);
  bot=window.NETPEER?false:storyHome.bot;
 }
 story=storyDraft=storyHome=null;
}
function stageAction(){
 if(viewing()||window.NETROLE==='guest')return;
 if(phase==='story'){
  if(story.ending){setup(true);sync();return}
  clearKeys();phase='intro';counter=1.65;sound('ready');sync();return;
 }
 if(phase!=='result')return;
 if(win===0){
  if(story.index===chapters.length-1)story.ending=true;
  else story.index++;
 }
 stageStart();
}
// 主角始终位于左侧。双人接力只切换输入来源，CPU 继续使用右侧角色。
function storyTurn(){
 if(story?.remoteTurn!=null)return story.remoteTurn;
 return story?.coop&&story.index%2&&!(window.NETROLE==='host'&&!window.NETPEER)?1:0;
}
function fightKeys(i){return keys[!i&&story?storyTurn():i]}
function stageLabel(){
 return story.ending?'毕业留影':'第 '+(story.index+1)+' 关';
}
function syncStory(){
 const card=phase==='story',end=phase==='result';
 document.querySelector('main').classList.toggle('campaign',!!story);
 if(!story)return;
 $('choose').hidden=$('repick').hidden=true;
 if(card){
  $('start').hidden=paused;
  $('mode').hidden=paused||story.ending;
  $('mode').textContent='返回首页';$('mode').title='返回首页 (C)';
  $('help').hidden=true;
 }
 if(end||card)$('start').querySelector('b').textContent=card?(story.ending?'返回首页':'开始挑战'):
  win!==0?'重试本关':story.index===chapters.length-1?'查看结局':'下一关';
}
function drawChapter(){
 const {index,ending}=story,part=chapters[index];
 ctx.save();
 ctx.drawImage(sprites[2],0,0,W,H);
 rect(0,0,W,H,grad(0,H,'#100b27e8','#271330aa','#090720ef'));
 text('最后一张毕业照',90,64,40,gold,6,'left',2);
 text(ending?'17:30  /  天台':part.time+'  /  '+part.place,1350,64,30,paper,4,'right');
 for(let j=0;j<chapters.length;j++){
  const x=90+j*212,done=ending||j<index,on=j===index&&!ending;
  cut(x,111,200,51,6,on?gold:done?'#226374':'#211b39');
  text((done?'✓ ':('0'+(j+1)+'  '))+chapters[j].place,x+100,137,23,on?ink:done?'#acffff':'#b9afce');
 }
 if(ending){
  ctx.save();ctx.translate(720,332);ctx.rotate(-.025);
  rect(-495,-126,990,252,'#fff1ce');
  ctx.drawImage(sprites[2],-480,-112,960,198);
  for(let i=0;i<roster.length;i++){
   const k=i%2?6-(i+1)/2:6+i/2;
   const role=i===0?4:i<=4?i-1:i;
   ctx.save();ctx.translate(-428+k*78,66+(k%2)*8);ctx.scale(k<6?.39:-.39,.39);ctx.translate(-428,-438);
   drawStandee(k<6?0:1,role);ctx.restore();
  }
  text('天中  ·  全班到齐',0,106,22,ink);ctx.restore();
  text('“三、二、一——明年还回来！”',720,515,39,gold,5);
  text('相册里的最后一张照片，终于也拍到了那个一直按快门的人。',720,567,27,paper,4);
 }else{
  cut(88,198,1264,388,14,'#100d25f2');
  ctx.save();ctx.beginPath();ctx.rect(96,205,362,374);ctx.clip();
  rect(96,205,362,374,grad(205,374,'#66264a','#291b48'));
  ctx.globalAlpha=.32;portrait(part.enemy,0,64,190,420);ctx.globalAlpha=1;
  ctx.translate(-157,92);drawStandee(1,part.enemy);ctx.restore();
  cut(112,520,330,49,5,'#150c26f2');text(names[1]+'  /  '+levels[part.level],277,545,23,'#ffb39a');
  text(stageLabel()+'   '+part.title,494,249,42,gold,2,'left',1.6);
  part.scene.forEach((s,i)=>text(s,495,319+i*42,26,paper,0,'left'));
  rect(495,400,4,42,'#ff816f');
  text('“'+part.line+'”',513,422,25,'#ffbaa8',0,'left');
  text('提示  '+part.tip,496,489,22,'#ccbfdf',0,'left');
  text(playerTag(0)+'  '+names[0]+' 出战    /    一局定胜负    /    60 秒',496,546,25,colors[0],0,'left');
 }
 if(viewing()||window.NETROLE==='guest')text('等待房主继续',720,655,28,gold,5);
 if(!ending){
  text(playerTag(0)+' 操作左侧主角',85,770,24,colors[0],4,'left');
  text(storyTurn()?'方向键移动   1 拳   2 腿   3 必杀':'A D 移动   J 拳   K 腿   L 必杀',1350,770,23,paper,4,'right');
 }
 ctx.restore();
}
