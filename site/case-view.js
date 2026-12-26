'use strict';
// 画布使用与对战相同的 1440×810 逻辑坐标。按钮只保存动作编号。
let caseShownAt=0,caseButtons=[],caseHover=null,caseFocus=0,caseLast='',caseScroll=0;
const qBlue='#69e6ed',qPeach='#ff9775',qMuted='#b6b6d6',qPanel='#18152fec';
function openCase(){
 if(!loaded||phase!=='home'||remoteCase()||paused||demo)return;
 unlock();$('caseEntry').blur();
 caseHome={picks:picks.slice(),skins:baoSkin.slice(),bot};
 setupCaseBase();
 const saved=caseSave();
 Q={rev:0,page:'cover',saved:saved?caseMode(caseTier(saved.run))+' · '+caseTitles[saved.run.chapter]:'',album:caseAlbum(),team:[],log:[]};
 phase='adventure';sync();window.netCase?.();
}
function casePoint(e){
 const r=canvas.getBoundingClientRect();
 const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
 return caseButtons.find(z=>x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h);
}
function initCaseUI(){
 $('caseEntry').onclick=openCase;
 canvas.addEventListener('pointermove',e=>{
  if(phase!=='adventure')return;
  const z=casePoint(e);caseHover=z?.key??null;canvas.style.cursor=z?'pointer':'default';
 });
 canvas.addEventListener('click',e=>{
  if(phase!=='adventure'||viewing())return;
  const z=casePoint(e);
  if(z){unlock();caseCommand(z.key)}
  else if(Q.page==='talk')caseCommand(0);
 });
}
function caseKey(k){
 if(viewing())return;
 if(k==='Escape'){
  if(['file','history','bag'].includes(Q.page))caseCommand('return');
  else caseCommand('home');
  return;
 }
 const allowed=caseButtons.filter(z=>Number.isInteger(z.key));
 if(!allowed.length)return;
 if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(k)){
  const dir=['ArrowLeft','ArrowUp'].includes(k)?-1:1;
  caseFocus=(caseFocus+dir+allowed.length)%allowed.length;caseHover=allowed[caseFocus].key;
 }else if(['Space','Enter'].includes(k))caseCommand(allowed[caseFocus]?.key??allowed[0].key);
}
function qFit(label,x,y,size,width,color=paper,align='left',weight=0){
 ctx.save();ctx.translate(x,y);ctx.font=size+'px Pixel,"Microsoft YaHei",sans-serif';
 ctx.scale(Math.min(1,width/Math.max(1,ctx.measureText(label).width)),1);
 text(label,0,0,size,color,0,align,weight);ctx.restore();
}
function qFrame(x,y,w,h,c='#65597c',bg=qPanel){
 cut(x,y,w,h,8,c);cut(x+2,y+2,w-4,h-4,7,bg);
}
// 直接取已确认的原图区域，避开预览图的标题及文字。
const itemFrames=[
 [[116,21,449,594],[646,13,590,598],[20,656,627,557],[651,621,552,614]],
 [[154,324,326,281],[492,362,503,240],[1060,329,346,271],
  [21,662,482,268],[508,670,446,261],[961,665,546,267]]
];
function itemIcon(type,id,x,y,size,opacity=1){
 const [sx,sy,w,h]=itemFrames[type][id],scale=size/Math.max(w,h);
 ctx.save();ctx.globalAlpha*=opacity;ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='high';
 if(type===1)qFrame(x-size/2-4,y-size/2-4,size+8,size+8,'#50456e','#150f29');
 ctx.drawImage(sprites[51+type],sx,sy,w,h,x-w*scale/2,y-h*scale/2,w*scale,h*scale);
 ctx.restore();
}
function qButton(key,x,y,w,h,label,desc='',off=false,hot=false,food=-1){
 const vote=Q.vote===key,over=key===caseHover&&!off,accent=vote?qBlue:gold;
 const active=(hot||over)&&!off;
 qFrame(x,y,w,h,off?'#3e3a51':over?paper:hot||vote?accent:'#7f739e',active?accent:off?'#211d32':'#2a2346');
 if(!off&&!viewing())caseButtons.push({x,y,w,h,key});
 if(food>=0){
  const n=Math.min(72,h-20);
  itemIcon(1,food,x+h/2+4,y+h/2,n,off?.55:1);
  x+=h+4;w-=h+4;
 }
 const c=off?'#888199':active?ink:vote?qBlue:paper;
 qFit((vote?'2P 推荐 · ':'')+label,x+w/2,y+h*(desc?.345:.5),Math.min(29,h*.47),w-22,c,'center',1);
 if(desc)qFit(desc,x+w/2,y+h*.73,Math.min(21,h*.28),w-24,off?'#888199':active?'#4d301d':qMuted,'center');
}
function qPaper(x,y,w,h){
 rect(x+8,y+10,w,h,'#08051b88');rect(x,y,w,h,'#fff0cc');
 for(let j=60;j<h-15;j+=40)rect(x+16,y+j,w-32,1,'#baae9a66');
 rect(x+38,y,2,h,'#e78e8375');
}
function qBackdrop(){
 ctx.drawImage(arenaImage(),0,0,W,H);
 rect(0,0,W,H,grad(0,H,'#0d0a25f5','#161431dd','#100b25f8'));
 for(let x=0;x<W;x+=40)rect(x,0,1,H,'#aec8ff09');
 for(let y=0;y<H;y+=40)rect(0,y,W,1,'#aec8ff09');
}
function qCover(opts){
 ctx.save();ctx.translate(955,364);ctx.rotate(-.07);
 qPaper(-253,-261,506,565);
 text('天 中 收 费 通 知',12,-207,35,'#321d39',0,'center',2);
 const rows=[['资料费','680.00'],['校服费','????.00'],['第二次资料费','680.00'],['合计','以群通知为准']];
 rows.forEach(([a,b],j)=>{text(a,-184,-143+j*80,25,ink,0,'left');text(b,218,-143+j*80,23,'#5c4552',0,'right')});
 ctx.rotate(.24);ctx.strokeStyle='#c83e34';ctx.lineWidth=6;ctx.strokeRect(-99,136,276,82);
 text('完 全 自 愿',39,176,38,'#c83e34',0,'center',2);ctx.restore();
 ctx.save();ctx.translate(1175,526);ctx.rotate(.105);
 rect(-85,-83,191,221,'#ffedcf');portrait(8,1,-74,-72,169);
 text('签收人  ？',10,115,20,ink);ctx.restore();
 text('天 中 校 园  /  调 查 档 案     01',104,134,25,qBlue,0,'left',1);
 text('消失的学费',96,244,93,gold,12,'left',4);
 text('“上次交的资料费，资料呢？”',108,348,34,paper,4,'left');
 text('六章调查   ·   四件圣物   ·   全员天台车轮战',109,408,24,qMuted,0,'left');
 opts.forEach((o,i)=>qButton(i,110,Q.saved?441+i*69:450+i*80,468,Q.saved?61:68,o.label,o.desc,false,i===0));
 text('已收录结局  '+Q.album.length+' / 5',110,Q.saved?744:708,22,qBlue,0,'left');
 qButton('home',1196,38,190,48,'返回首页');
}
function qTalk(opts){
 const [id,line]=caseLines[Q.scene][Q.line];
 const other=Q.scene==='intro'?8:id===4?(caseLines[Q.scene].find(([n])=>n>=0&&n!==4)?.[0]??8):id;
 ctx.drawImage(arenaImage(),0,0,W,H);
 rect(0,0,W,H,grad(0,H,'#120d2edf','#2b12314d','#100b26ee'));
 for(const side of [0,1]){
  const role=side?other:4;
  if(role<0)continue;
  ctx.save();ctx.translate(side?1098:332,531);ctx.scale(side?-1.37:1.37,1.37);
  ctx.translate(-428,-438);ctx.globalAlpha=role===id?1:.55;drawStandee(side,role);ctx.restore();
 }
 if(Q.scene==='intro'){
  qFrame(64,380,1312,364,'#c09d79','#100d26f9');
  cut(100,351,392,60,7,gold);text(Q.line<5?'书记办公室  /  门外':'班级群  /  新消息',296,381,27,ink);
  caseLines.intro.slice(Q.line,casePageEnd()).forEach(([who,msg],i)=>{
   const y=449+44*i;
   text(who===-1?'旁白':who===-2?'小万':who===-3?'班级群':roster[who].name,115,y,24,who===-3?qPeach:who===4?qBlue:gold,0,'left');
   qFit(msg,252,y,27,1070,paper);
  });
  text(Q.line<5?'1 / 2':'2 / 2',115,694,22,qMuted,0,'left');
  opts.forEach((o,i)=>qButton(i,1120-i*200,665,182,57,o.label,'',false,!i));return;
 }
 qFrame(64,500,1312,243,'#c09d79','#100d26f9');
 const speaker=id>=0?roster[id].name:id===-2?'小万':id===-3?'班级群通知':'旁白';
 cut(100,470,300,62,7,gold);text(speaker,250,501,30,ink,0,'center',1);
 qFit(line,113,583,33,1190,paper);
 text((Q.line+1)+' / '+caseLines[Q.scene].length,125,683,23,qMuted,0,'left');
 opts.forEach((o,i)=>qButton(i,1120-i*200,654,182,57,o.label,'',false,!i));
}
function qTeam(){
 qFrame(43,116,326,604);
 text(Q.page==='prep'?'点击头像移至队首':Q.page==='bag'?'选择使用者':'调查小队',67,151,26,gold,0,'left',1);
 const order=Q.page==='prep'?Q.order.map(member):Q.team;
 const h=Math.min(78,520/order.length);
 order.forEach((m,i)=>{
  const x=58,y=185+i*h,n=Math.min(h-10,60);
  const can=Q.page==='bag'||Q.page==='prep',key='pick'+m.id;
  rect(x,y,296,h-4,can&&(caseHover===key||m.id===Q.focus)?'#484060':'#24203e');
  if(can)caseButtons.push({key,x,y,w:296,h:h-4});
  portrait(m.id,0,x+5,y+4,n);
  const status=Q.page==='prep'?(i===0?'首发':i<3||Q.node==='boss'?'替补':'休息'):m.hp>0?Math.ceil(m.hp)+' / '+maxLife():'倒下';
  qFit(roster[m.id].name,x+77,y+h*.31,21,124,paper);
  text(status,x+284,y+h*.31,18,m.hp>0?qBlue:qPeach,0,'right');
  rect(x+77,y+h*.65,205,7,'#100d21');rect(x+77,y+h*.65,205*m.hp/maxLife(),7,m.hp<60?qPeach:qBlue);
 });
}
function qRoute(opts){
 qFrame(396,116,688,604,'#625b80','#12162bef');
 text('校园路线',430,155,31,paper,0,'left',2);
 text('选定后不能回头',1047,155,21,qPeach,0,'right');
 const pos=(r,j)=>[Q.route[r].length===3?520+j*220:Q.route[r].length===1?740:584+j*312,593-r*164];
 ctx.save();ctx.lineWidth=4;
 Q.route.forEach((row,r)=>row.forEach((node,j)=>{
  const [x,y]=pos(r,j);
  if(r)Q.route[r-1].forEach((other,k)=>{
   const [a,b]=pos(r-1,k);
   const used=Q.path[r-1]===other&&Q.path[r]===node;
   ctx.strokeStyle=used?qBlue:'#605d82';ctx.setLineDash(used?[]:[7,8]);
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();
  });
 }));ctx.restore();
 Q.route.forEach((row,r)=>row.forEach((node,j)=>{
  const [x,y]=pos(r,j),[title,desc,kind]=caseNodes[node],now=r===Q.stage,visited=Q.path[r]===node;
  const w=row.length===3?204:264;
  if(now)qButton(j,x-w/2,y-44,w,88,title,opts[j].desc,false,true);
  else{
   qFrame(x-w/2,y-44,w,88,visited?qBlue:r<Q.stage?'#403756':'#776491',visited?'#164052':'#252141');
   text(title,x,y-12,26,r<Q.stage&&!visited?'#777490':paper);
   text(visited?'已到访':r<Q.stage?'错过':desc,x,y+19,20,qMuted);
  }
  cut(x-48,y-61,96,25,4,now?'#cd594c':'#4a416b');text(kind,x,y-49,17,paper);
 }));
 text('从下往上选择亮起的地点',740,684,21,qMuted);
 qFrame(1112,116,284,604);
 text('四院圣物',1135,155,26,gold,0,'left',1);
 relics.forEach(([n,desc],i)=>{
  const y=211+i*105,owned=hasRelic(i);
  itemIcon(0,i,1170,y,65,owned?1:.49);
  text(n,1218,y,24,owned?gold:paper,0,'left');
  text(owned?'已获得':'未获得',1367,y,15,owned?qBlue:qMuted,0,'right');
  qFit(desc,1134,y+45,18,245,qMuted);
 });
 text('证据  '+Q.proof.length+' / 6',1138,615,25,qBlue,0,'left');
 text('强化  '+Q.boost.length,1138,665,25,qBlue,0,'left');
}
function qChoices(opts,top=300){
 const cols=opts.length>4?2:1;
 const h=Math.min(90,Math.floor((704-top)/Math.ceil(opts.length/cols))-9);
 opts.forEach((o,i)=>qButton(i,432+i%cols*(928/cols),top+Math.floor(i/cols)*(h+9),928/cols-15,h,o.label,o.desc,o.off,opts.length===1||Q.page==='prep'&&!i||Q.page==='hub'&&i===opts.length-1,o.food));
}
function qDetails(opts){
 const p=Q.page;
 let title=caseNodes[Q.node]?.[0]||caseTitles[Q.chapter],sub=Q.note||'',extra='',top=305;
 if(p==='file'||p==='history'){
  qFrame(392,116,1004,604);
  const entries=p==='history'?Q.log.map(([id,line])=>(roster[id]?.name||({[-2]:'小万',[-3]:'班级群'})[id]||'旁白')+' · '+line):
   [...Q.relic.map(i=>relics[i].join('　')), ...Q.proof.map(i=>evidence[i].join('　')), ...Q.boost.map(i=>traits[i].join('　')),...Q.medals];
  text(p==='file'?'调查档案':'对话回顾',430,164,32,gold,0,'left',1);
  const pages=Math.max(1,Math.ceil(entries.length/11));caseScroll=clamp(caseScroll,0,pages-1);
  entries.slice(caseScroll*11,caseScroll*11+11).forEach((s,j)=>{
   const id=p==='file'?Q.relic[caseScroll*11+j]:undefined;
   if(id!=null)itemIcon(0,id,448,226+j*36,34);
   qFit(s,id==null?432:482,226+j*36,22,id==null?902:852,paper);
  });
  if(!entries.length)text('暂时没有记录',875,350,26,qMuted);
  qButton('prev',431,641,158,52,'上一页','',caseScroll===0);
  qButton('next',602,641,158,52,'下一页','',caseScroll===pages-1);
  qButton(0,990,641,278,52,'返回');return;
 }
 if(p==='opening'){
  title='门把手转动了';
  sub='奶龙正在走廊值日。它把门一堵，举起了“课间禁止奔跑”的牌子。';
  if(Q.tier===2){qFit('极限  /  '+expertRules[2],432,300,21,900,qPeach);top=335}
  extra='选完就开打  ·  击倒奶龙或坚持 15 秒  ·  战后恢复开打前状态';
 }
 if(p==='event'){[title,sub]=caseEvents[Q.event]}
 if(p==='boost'){title='临场发挥';sub='选择一项全队强化，持续到本次调查结束。'}
 if(p==='bag'){title='背包　'+Q.bag.length+' / 5';sub='先选左侧队员，再点物品。战斗中按 O 使用第一件。';extra='地图或晚自习可用冰红茶救人。每章限成功一次，无奖金，不计胜场。'}
 if(p==='receipt'||p==='reward'){
  const prize={fish:0,wand:1,warehouse:2,ban:3}[Q.node];
  if(prize!=null&&hasRelic(prize)){
   const t=clamp((tick-caseShownAt)/.35,0,1);
   itemIcon(0,prize,885,544+30*(1-t),202*(1-(1-t)**3));
  }
  else if(Q.node==='court'&&Q.note.includes('鸡排'))itemIcon(1,1,885,544,183);
 }
 if(p==='prep'){
  const [id,hp,level]=caseEncounter(),boss=Q.node==='boss';
  title=(boss?'最终决战':Q.node==='revive'?'复活赛':caseNodes[Q.node][0])+'   /   '+roster[id].name;
  sub=hp+' 生命   ·   AI 难度 '+levels[level]+'   ·   '+(boss?'不限时':Q.node==='tutor'?'30 秒':'60 秒');
  extra=({verify:'镜像也会切换三种形态。核验通过后，还得找管理员解封。',court:'望前臣举起一块鸡排：“下课前打赢我，今晚给你加餐！”',boss:Q.relic.length===4?'四院共鸣！强制收费已封印。':'圣物未集齐！每 10 秒扣血，首领回血。',tutor:'坚持 30 秒，完成 3 连击和 2 次完美格挡。',warehouse:'先攻击中场碎纸机，35 秒内打坏它再获胜，保住完整账本与冠冕。',rocket:'60 秒内击倒小勤，超时警察到场。',revive:'70 血单挑，胜利复活至 70 血，失败损失一瓶冰红茶。'})[Q.node]||'先选首发。替补自动接战，体力和一半剩余能量带到下一场。';
  if(Q.tier===2)qFit('极限  /  '+expertRules[id],432,308,22,900,qPeach);
  else if(boss)qFit('招商引资  /  君乐宝战队连续空降。横移躲开，或完美格挡反击。',432,308,22,900,qPeach);
  else if(Q.order[0]===4)qFit('三好东  /  变身时保留已有护盾，光、暗形态追加 20 盾，人形态追加 30 盾。',432,308,22,900,qPeach);
  portrait(id,1,1186,140,140);top=343;
 }
 if(p==='hub'){title='晚自习还剩 '+Q.actions+' 次行动';sub=Q.note||'前往天台将结束全部准备。';top=229}
 if(p==='offer'){title='抽屉的钥匙';sub='猪肠姜笑着推来一把钥匙。“要不要考虑一下接我的班？”'}
 if(p==='deal'){title='确定要做交易？';sub='这会直接进入另一种结局。'}
 if(p==='banChoice'){title='申诉成功';sub='后台只能批准一项申请，你要哪一个？'}
 if(p==='clinic')sub='每次来访限一人。倒下的队员不能通过普通休息复活。';
 if(p==='shop')sub=Q.note||'选择商品放入背包。背包满时可先使用物品。';
 if(p==='lost'){title='调查中断';sub='挑战失败。保留本章开始前的所有收获，重新选择这章的路线。'}
 if(p==='receipt'||p==='reward'||p==='lost')extra=Q.summary||'';
 if(p==='ending'){
  [title,sub]=caseEnds[Q.ending];extra=caseMode(Q.tier)+'   /   胜利 '+Q.wins+' 场   /   证据 '+Q.proof.length+'   /   圣物 '+Q.relic.length+'   /   '+Q.medals.join(' · ');
  if(!['failed','deal'].includes(Q.ending)){top=423;qFit('班级群通知：请于明天前缴纳毕业纪念册制作费，共计 888 元。',430,336,25,915,qPeach);text('三好东：“……谁有空再去一趟天台？”',430,384,25,paper,0,'left')}
 }
 qFit(title,430,166,41,735,gold,'left',2);
 qFit(sub,432,p==='hub'?206:223,p==='hub'?20:26,p==='prep'?730:913,paper);
 qFit(extra,432,267,22,920,qBlue);
 qChoices(opts,top);
 if(p==='prep'){
  text('U  队友援助      I  挂坠盒      O  吃道具      Y  投鸡排',435,563,24,qBlue,0,'left');
  qFit('H  交给搭档操作      '+(Q.node==='boss'?'车轮战按顺序自动换人':'B  主动换替补一次')+'      主角始终在左侧',435,616,23,896,qMuted);
 }
}
function drawCase(){
 ctx.save();qBackdrop();caseButtons=[];
 const token=Q.rev+'-'+Q.page;
 if(caseLast!==token){caseFocus=caseScroll=0;caseHover=null;caseLast=token;caseShownAt=tick}
 const opts=caseOptions(),p=Q.page;
 if(p==='cover'||p==='confirm'){qCover(opts);ctx.restore();return}
 if(p==='talk')qTalk(opts);
 else{qTeam();if(p==='map')qRoute(opts);else qDetails(opts)}
 rect(0,0,W,88,'#100c25f2');rect(0,87,W,2,'#bd8351');
 qFit(Q.scene==='intro'&&['opening','talk'].includes(p)?'序章  /  一点心意':'第 '+(Q.chapter+1)+' 章  /  '+caseTitles[Q.chapter],46,44,31,402,gold,'left',1);
 text(caseMode(Q.tier),500,44,24,Q.tier?qPeach:qBlue);
 text('¥ '+Q.money,666,44,30,paper,0,'right');
 if(!['file','bag','history'].includes(p)){
  if(['prep','map','hub','shop'].includes(p))qButton('bag',693,20,156,48,'背包 '+Q.bag.length+'/5');
  qButton('file',865,20,139,48,'档案');qButton('history',1020,20,154,48,'回顾');qButton('home',1190,20,204,48,'存档退出');
 }
 const hint=viewing()?'观战席 · 跟随调查':window.NETROLE==='guest'?'点选路线向房主建议 · 房主确认':caseWarning||((p==='map'&&Q.note)||'方向键选择   /   Enter 确认   /   Esc 返回首页');
 qFit(hint,49,774,21,1000,qMuted);
 ctx.restore();
}

function drawCaseCombat(){
 const f=Q.fight,d=f.device,s=f.cast;
 if(d&&d.hp>0){
  const x=d.x,y=ground-115;
  cut(x-55,y,110,113,7,'#141630');rect(x-46,y+10,92,95,'#656389');
  if(d.name==='缝纫机'){
   ctx.drawImage(sprites[42],x-61,y-25,122,130);
   rect(0,ground-50,W,5,d.pulse<.55?'#ff5935':'#664561');
  }else{
   rect(x-32,y+20,64,75,'#262344');rect(x-21,y+31,42,7,gold);
   if(d.name==='碎纸机')rect(x-18,y-8,36,41,paper);
  }
  cut(x-125,y-46,250,41,5,ink);text(d.name+' '+Math.ceil(d.hp)+' · '+Math.ceil(d.limit)+'s',x,y-25,22,gold);
 }
 if(f.burst)drawVerdictBurst(f.burst);
 if(s)drawVerdictCast(s);
 if(f.boss){
  const b=players[1];
  text((hasRelic(0)&&Q.relic.length===4?'吸血已封印':'收费 '+Math.max(0,Math.ceil(f.fee))+'s')+(b.shield?'   护盾 '+Math.ceil(b.shield):''),1378,185,23,gold,5,'right');
 }
 if(Q.node==='escape')text('走廊突围  ·  击倒奶龙或坚持 15 秒',720,200,29,gold,5);
 if(Q.node==='tutor'&&report)text('连击 '+report[0].maxCombo+'/3   完美格挡 '+report[0].perfect+'/2',720,188,24,gold,5);
 rect(0,729,W,81,'#110c26');
 const turn=caseTurn(),aid=f.line.find(n=>n!==picks[0]&&member(n).hp>0&&!f.assists.includes(n));
 qFit((turn?'2P  ← ↑ ↓ →  /  1 2 3':'1P  A W S D  /  J K L')+'    H 交接'+(f.boss||f.line.length<2?'':'    B 换人'),36,752,22,577,qBlue);
 if(Q.node==='revive'){
  text('冰红茶复活赛  ·  单挑禁用援助与道具',36,785,20,paper,0,'left');
  text('获胜恢复 70 血  ·  本章限成功一次',855,767,24,gold,0,'left');return;
 }
 if(Q.node==='escape'){
  text('战后恢复到开打前的状态',36,785,20,paper,0,'left');
  text('J 出拳    K 踢腿    S 防御    W 跳跃',855,767,24,gold,0,'left');return;
 }
 Q.relic.forEach((id,i)=>{
  qFrame(30+i*53,164,50,50,'#bc925b','#130f25ef');
  itemIcon(0,id,55+i*53,189,42);
 });
 if(f.usedFood!=null&&f.food>2.35){
  const target=players[f.thrown?1:0];
  itemIcon(1,f.usedFood,target.x,ground-target.y-310-(3-f.food)*85,56,clamp((f.food-2.35)*4,0,1));
 }
 if(Q.bag.length)itemIcon(1,Q.bag[0],874,755,36);
 qFit('U 援助 · '+(f.aid?Math.ceil(f.aid)+'s':aid==null?'无':roster[aid].name)+'     I 禁锢 · '+(!hasRelic(3)?'未解锁':f.lock?Math.ceil(f.lock)+'s':'就绪'),36,787,20,569,paper);
 qFit('O 使用 · '+(Q.bag.length?foods[Q.bag[0]][0]:'空')+'    Y 投鸡排 ×'+Q.bag.filter(n=>n===1).length,909,752,22,493,paper);
 qFit('替补  '+(f.line.filter(n=>n!==picks[0]&&member(n).hp>0).map(n=>roster[n].name).join(' / ')||'无'),854,787,20,550,qMuted);
}

const verdictHints={
 '一票否决':'走出红区 · 不可格挡','层层加码':'起跳躲避','自愿购买':'起跳躲避',
 '销毁账本':'攻击保险柜','缝纫机乐队':'摧毁机器','统一征订':'离开红区','一点心意':'起跳或完美格挡'
};
function drawSponsorTeam(s,t){
 const x=s.x,w=s.width,y=ground;
 ctx.save();
 rect(x-w,y-340,w*2,340,grad(y-340,340,'#ff552000','#ff552046','#ff452990'));
 for(const edge of [x-w,x+w])rect(edge-2,y-335,4,335,qPeach);
 rect(x-w,y-12,w*2,12,'#46182b');rect(x-w*t,y-10,w*t*2,8,gold);
 for(let i=-1;i<=1;i++){
  const cx=x+i*w*.62,cy=y-48-(1-t**4)*(300+Math.abs(i)*10);
  ctx.save();ctx.translate(cx,cy);ctx.scale(.88,.88);
  const trim=['#0b8e89','#1759b8','#0b8e89'][i+1];
  for(const dx of [-28,24])rect(dx,-83,4,36,'#b7f9ff99');
  for(const dx of [-29,12])rect(dx,35,17,12,ink);
  cut(-41,-49,82,92,7,ink);rect(-37,-44,74,82,paper);
  rect(-34,-54,68,12,trim);rect(-37,9,74,28,trim);
  for(const dx of [-20,10])rect(dx,-24,10,16,ink);
  rect(-12,-3,24,5,ink);text('君乐宝',0,22,19,paper);
  ctx.restore();
 }
 qFrame(413,168,614,82,gold,'#12132df5');
 text('招商引资  /  君乐宝战队    '+(s.total-s.left+1)+' / '+s.total,720,193,27,gold);
 text('横移出红区  ·  完美格挡反击',720,227,22,paper);
 ctx.restore();
}
function drawVerdictCast(s){
 const wave=s.kind==='层层加码',stamp=s.kind==='一票否决';
 const x=s.x,w=s.width,t=clamp(1-s.t/s.duration,0,1),y=ground;
 if(s.kind==='招商引资')return drawSponsorTeam(s,t);
 const color=wave?'#ffbc33':'#ff503e';
 ctx.save();
 if(s.kind!=='销毁账本'&&s.kind!=='缝纫机乐队'){
  const h=wave?75:stamp?295:110;
  rect(x-w,y-h,w*2,h,grad(y-h,h,color+'00',color+'35',color+'9a'));
  for(const edge of [x-w,x+w])rect(edge-2,y-h,4,h,color);
  rect(x-w,y-13,w*2,13,'#58142a');
  rect(x-w*t,y-11,w*t*2,9,color);
 }
 if(stamp){
  const cy=289+245*t**5;
  ctx.save();ctx.translate(x,cy);ctx.rotate(-.09*(1-t));
  ctx.shadowColor='#fa3514';ctx.shadowBlur=18;
  cut(-97,-42,194,84,10,'#ffd06a');cut(-93,-38,186,76,8,'#99132b');
  ctx.shadowBlur=0;ctx.strokeStyle='#ffae58';ctx.lineWidth=2;ctx.strokeRect(-85,-31,170,62);
  text('否  决',0,0,48,'#fff1bd',0,'center',2);
  ctx.restore();
  for(const side of [-1,1])for(let j=0;j<3;j++){
   const a=x+side*(w-22),b=cy+55+j*21;
   poly([a-13,b,a,b+7,a+13,b,a,b+16],'#ffdf77',3);
  }
 }else if(wave){
  for(let j=0;j<18;j++){
   const a=40+j*80,b=y-18;
   poly([a-31,b,a,b-10-50*t*t,a+31,b],'#fff0ad',3,'#e76214');
  }
 }else if(s.kind==='统一征订'||s.kind==='一点心意'){
  for(let j=-1;j<=1;j++){
   const a=x+j*100,b=y-55-360*(1-t*t)+Math.abs(j)*18;
   rect(a-23,b-80,46,80,grad(b-80,80,'#ffd34b00','#ff8b1a9e'));
   poly([a-32,b+13,a-21,b-12,a+21,b-12,a+32,b+13],'#ffb820',6);
   rect(a-19,b-11,38,5,'#fff4c1');
  }
 }
 const label=s.kind+(wave?'  '+(3-s.left)+'/2':'')+'  ·  '+verdictHints[s.kind];
 cut(453,174,534,66,8,color);cut(456,177,528,60,6,'#381125');
 text(label,720,203,28,paper);rect(460,229,520*t,5,color);
 ctx.restore();
}
function drawVerdictBurst(s){
 const k=clamp(s.t/.38,0,1),wave=s.kind==='层层加码';
 ctx.save();ctx.globalAlpha=k;
 if(s.kind==='招商引资'){
  rect(s.x-s.width,ground-18,s.width*2,18,paper);
  for(let j=-5;j<=5;j++)rect(s.x+j*s.width/6,ground-24-(1-k)*(100+55*Math.cos(j*3)),12,24,qBlue);
 }else if(wave){
  rect(0,ground-75,W,75,grad(ground-75,75,'#fc8c1500','#ff9f36','#fff6a9'));
  for(let i=0;i<38;i++){
   const x=i*39,y=ground-22-(1-k)*(80+(i*47)%145);
   poly([x,y,x+9,y-21,x+16,y,x+5,y+10],gold,2,'#a42612');
  }
 }else if(s.kind==='一票否决'){
  ctx.translate(s.x,ground-100);ctx.rotate(-.16);
  ctx.strokeStyle='#bc1023';ctx.lineWidth=9;
  ctx.strokeRect(-118,-52,236,104);text('否 决',0,0,65,'#cf142a',5,'center',3);
 }
 ctx.restore();
}
