'use strict';
let towerFocus=0,towerButtons=[],towerBag=false;
const towerPurple='#dda5ff';
function towerExit(){
 towerBag=false;setup(true);sync();
}
function towerActivate(i){
 const button=towerButtons[i];
 if(!button||button.disabled)return;
 unlock();sound('ui');towerButtons=[];button.action();
}
function towerKey(k){
 if(k==='Escape'){if(towerBag)towerBag=false;else towerExit();return}
 if(k==='KeyB'&&tower.hero!=null){towerBag=!towerBag;return}
 if(towerBag||!towerButtons.length)return;
 const cols=tower.page==='pick'?4:tower.page==='shop'?2:1;
 const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[k];
 if(d) towerFocus=(towerFocus+d+towerButtons.length)%towerButtons.length;
 if(['Space','Enter'].includes(k))towerActivate(towerFocus);
}
function initTower(){
 $('towerEntry').onclick=openTower;
 const point=e=>{
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
  return towerButtons.findIndex(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
 };
 canvas.addEventListener('pointermove',e=>{
  if(phase!=='tower')return;
  const i=point(e);if(i>=0)towerFocus=i;
  canvas.style.cursor=i>=0?'pointer':'default';
 });
 canvas.addEventListener('click',e=>{
  if(phase!=='tower')return;
  if(towerBag){towerBag=false;return}
  towerActivate(point(e));
 });
}
function towerButton(x,y,w,h,title,desc,action,color=qBlue,disabled=false,role=null){
 const focus=towerButtons.length===towerFocus;
 towerButtons.push({x,y,w,h,action,disabled});
 const c=disabled?'#837992':focus?gold:color;
 qFrame(x,y,w,h,focus?gold:'#6f6089',focus?'#403254':'#221d39');
 rect(x+3,y+8,5,h-16,c);
 if(role!=null){portrait(role,0,x+14,y+10,h-20);x+=h;w-=h}
 qFit(title,x+22,y+h*(desc?.34:.5),h>110?31:26,w-40,c,'left',1);
 if(desc)qFit(desc,x+22,y+h*.72,21,w-38,disabled?'#998da9':paper);
}
function towerHeading(s,y=159){
 qFit(s,720,y,47,1270,gold,'center',2);
}
function towerLine(s,y,c=paper){
 qFit(s,720,y,26,1260,c,'center');
}
function towerStats(){
 const t=tower;
 portrait(t.hero,0,48,18,68);
 qFit(roster[t.hero].name,137,51,29,195,paper,'left',1);
 qFit('体力 '+t.hp+' / '+t.max,346,51,26,276,qBlue);
 qFit((t.hero===CLAUDE?'违规 ':'能量 ')+t.energy,653,51,25,166,gold);
 qFit('￥ '+t.cash+(t.ice?'  ·  冰红茶':''),835,51,25,290,qPeach);
 qFit('第 '+t.floor+' 层',1385,51,32,250,towerPurple,'right',1);
}
function towerExport(){
 const link=document.createElement('a');
 link.download='天台之巅-'+roster[tower.hero].name+'-'+(tower.floor-1)+'层.png';
 link.href=canvas.toDataURL('image/png');link.click();
}
function drawTower(){
 const t=tower,n=t.node;
 towerButtons=[];
 ctx.drawImage(arenaImage(),0,0,W,H);
 rect(0,0,W,H,grad(0,H,'#100c24ed','#1c1635cf','#0b091eeb'));
 rect(0,0,W,102,'#120d26');rect(0,100,W,2,'#9362b9');
 if(t.hero!=null)towerStats();
 else{
  text('天台之巅',56,51,41,gold,0,'left',2);
  text('无尽模式   /   单人挑战',1380,51,26,towerPurple,0,'right');
 }
 const home=()=>towerButton(1140,744,245,51,'存档退出  Esc','',towerExit);
 if(towerBag){
  towerHeading('已获强化');
  const cards=Object.entries(t.cards);
  if(!cards.length)towerLine('还没有强化。第 3 层胜利后首次选择。',380);
  cards.forEach(([id,num],i)=>{
   const x=70+i%2*670,y=217+Math.floor(i/2)*40;
   qFit(towerCard(id)[0]+' ×'+num,x,y,21,190,gold);
   qFit(towerCard(id)[1],x+202,y,19,440,paper);
  });
  towerLine('点击画面或按 B 返回',764,qBlue);return;
 }
 if(t.page==='cover'){
  towerHeading('一人守天台，你能撑到第几层？',203);
  towerLine('每 10 层挑战首领，胜利回血，带着强化继续上楼。',287);
  towerLine('满能量可反复开大。敌人从第 11、31、51 层起，逐步解锁第二次、第三次和无限次必杀。',339,qBlue);
  const s=t.saved;
  if(s)towerButton(378,405,684,92,'继续挑战',roster[s.hero].name+'　/　第 '+s.floor+' 层',()=>{
   tower=s;if(s.page==='won')towerResult();else towerMenu(s.page);
  });
  towerButton(378,510,684,92,'新的挑战',s?'选定出战角色后覆盖旧存档':'从 12 名角色中选择一位',()=>towerMenu('pick'),towerPurple);
  towerButton(378,617,684,68,'返回首页','',towerExit);
 }else if(t.page==='pick'){
  towerHeading('选择挑战者');
  const best=towerRead(towerBest)||{};
  roster.forEach((r,i)=>towerButton(55+i%4*335,219+Math.floor(i/4)*132,320,116,r.name,
   '最高通过 '+(best[i]||0)+' 层',()=>{t.selected=i;towerMenu('confirm')},qBlue,false,i));
  towerLine(towerSkills[towerFocus]||'选择角色查看无尽专属技能',664,qBlue);
 }else if(t.page==='confirm'){
  portrait(t.selected,0,610,151,220);
  towerHeading(roster[t.selected].name+'  /  '+roster[t.selected].skill,428);
  towerLine(towerSkills[t.selected],492);
  towerButton(285,566,420,98,'开始挑战',t.saved?'将覆盖原有无尽存档':'体力 350　￥30',()=>towerStart(t.selected));
  towerButton(735,566,420,98,'重新选人','查看其他角色',()=>towerMenu('pick'),towerPurple);
 }else if(t.page==='ready'){
  const cycle=Math.floor((t.floor-1)/10),limit=towerLimit(t.floor);
  towerHeading((towerTitles[cycle]||'无尽轮回')+'   /   '+(n.boss?'首领挑战':n.elite?'精英挑战':n.rule>=0?'特殊对决':'天台对决'));
  towerLine(t.message,224,qBlue);
  for(let i=0;i<10;i++){
   const x=125+i*121,f=cycle*10+i+1;
   const c=f===t.floor?gold:f<t.floor?'#589a9c':'#665580';
   rect(x,268,104,5,c);text(['对战','对战','强化','事件','精英','商店','强化','特殊','精英','首领'][i],x+52,298,21,c);
  }
  qFrame(172,348,1096,206,'#8668ac');
  portrait(n.enemy,1,192,367,166);
  qFit(roster[n.enemy].name+'　/　'+roster[n.enemy].skill,392,394,33,830,qPeach,'left',1);
  qFit('体力 '+n.hp+'　　'+levels[n.level]+'　　必杀 '+(n.rule===2?'禁用':limit===Infinity?'不限':limit+' 次')+'　　'+(n.boss?'不限时':n.rule===1?'30 秒':'90 秒'),392,453,26,830,paper);
  qFit([n.boss?towerWarnings[cycle%10]:towerRules[n.rule],...n.traits.map(k=>towerTraits[k])].filter(Boolean).join('  /  ')||towerSkills[n.enemy],392,509,23,837,qBlue);
  towerButton(429,595,582,92,'迎战　Enter','A D 移动　W 跳跃　S 防御　J K 拳腿　L 必杀',towerFight);
 }else if(t.page==='event'){
  const e=towerEvents[n.event];
  towerHeading(e[0],227);towerLine(e[1],320);
  for(let i=0;i<2;i++)towerButton(312,416+i*116,816,94,e[i+2],'',()=>towerEvent(i),qBlue,!i&&t.cash<[0,30,25,0][n.event]);
 }else if(t.page==='shop'){
  towerHeading('课间小卖部');
  towerLine('每样限购一次，挑好补给再出发。',217,qBlue);
  towerShop.forEach(([name,price,desc],i)=>towerButton(98+i%2*631,265+Math.floor(i/2)*112,610,96,
   name+'    '+(t.bought.includes(i)?'已售出':'￥'+price),desc,()=>towerBuy(i),qBlue,!towerCanBuy(i)));
  towerButton(729,601,610,96,'离开商店','前往下一层',()=>towerNext('补给完毕，继续挑战。'),gold);
 }else if(t.page==='reward'){
  towerHeading(n.boss?'首领战利品  /  传说强化':'选择一项强化');
  towerLine(t.message,224,qBlue);
  t.options.forEach((id,i)=>{
   const [name,desc]=towerCard(id),tier=id==='signature'?3:towerCard(id)[3];
   towerButton(222,268+i*120,996,104,['普通','稀有','史诗','传说'][tier]+'   /   '+name,desc,()=>towerGain(id),[paper,qBlue,towerPurple,gold][tier]);
  });
  if(t.refresh)towerButton(475,640,490,62,'使用刷新券   ×'+t.refresh,'',()=>{t.refresh--;towerOffer(n.boss)});
 }else{
  const retry=t.page==='retry';
  towerHeading(retry?'冰红茶  /  复活赛':'挑战结束  /  通过 '+(t.floor-1)+' 层',206);
  towerLine('止步于第 '+t.floor+' 层  ·  '+roster[n.enemy].name+'　　胜利 '+t.wins+' 场　　无伤 '+t.clean+' 场',307);
  towerLine('必杀 '+t.ults+' 次　　完美格挡 '+t.perfect+' 次　　最高 '+t.combo+' 连击　　战斗 '+t.seconds+' 秒',365,qBlue);
  if(retry){
   towerButton(366,455,708,91,'喝下冰红茶','恢复 40% 体力，重新挑战本层',towerRetry);
   towerButton(366,566,708,80,'结束本次挑战','',()=>towerMenu('end'),qPeach);
  }else{
   const titles=[t.floor>100?'义务教育':'',t.clean?'毫发无伤':'',t.perfect>=20?'防反大师':'',t.ults>=50?'火力全开':''].filter(Boolean);
   towerLine(titles.join('   /   ')||'本局挑战结束',431,gold);
   towerButton(366,487,708,78,'再来一次','重新选择挑战者',()=>{tower={};towerMenu('pick')});
   towerButton(366,584,344,80,'保存战绩图片','',towerExport,towerPurple);
   towerButton(730,584,344,80,'返回首页','',towerExit);
  }
 }
 rect(0,729,W,81,'#100c23');
 qFit(towerError?'本机存档不可用，请勿退出':'方向键选择　/　Enter 确认　/　Esc 返回首页',50,769,21,700,towerError?qPeach:qMuted);
 if(t.hero!=null){
  towerButton(840,744,274,51,'强化一览  B','',()=>towerBag=true,towerPurple);
  if(t.page!=='end')home();
 }
}
function drawTowerHud(){
 const [a,b]=players;
 rect(0,730,W,80,'#100c23ed');
 for(const p of players){
  const x=p.i?1390:50,align=p.i?'right':'left';
  const state=p.specialSpent?'已用尽':towerActive(p)?'生效中':p.cd?'冷却 '+p.cd.toFixed(1)+'s':p.power>=p.cost?'就绪':'蓄能中';
  const extra=p.form?'　'+forms[p.form].name:'';
  qFit((p.i?'':'L  ')+'必杀 '+p.casts+' / '+(p.limit===Infinity?'不限':p.limit)+'　'+state+extra+(p.shield?'　盾 '+Math.ceil(p.shield):''),x,755,23,570,colors[p.i],align);
  qFit(p.i?[towerRules[tower.node.rule],...tower.node.traits.map(id=>towerTraits[id])].filter(Boolean).join('  ')||roster[p.role].skill:
   '课间休息 '+(p.rest?'回血中':p.rests+' 次')+'　完美格挡 '+p.parries+' 次',x,788,20,565,paper,align);
 }
 if(b.warning>0){
  if([0,11].includes(b.role))rect(b.zone-175,195,350,470,'#ff335540');
  cut(358,194,724,54,6,'#380e29ed');text(towerWarnings[Math.floor((tower.floor-1)/10)%10]+'  '+b.warning.toFixed(1),720,221,27,qPeach);
 }
 if(a.choosing){
  rect(0,0,W,H,'#100b24d9');towerHeading('三位一体',330);
  towerLine('J  光 · 增伤斩杀　　 K  暗 · 双倍伤害　　 L  人 · 周期护盾',431,qBlue);
  towerLine('Esc 取消',513);
 }
}
