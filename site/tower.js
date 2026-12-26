'use strict';
// 只持久化楼层和已抽出的选项。运行中的计时器、按键与投射物留在战斗对象中。
let tower=null,towerHome=null,towerError=false;
const towerSlot='tiantai.tower.v1',towerBest='tiantai.tower.best';
const towerBosses=[0,1,10,6,3,11,9,7,4,8];
const towerTitles=['初出茅庐','校园恶霸','天中风云','全校公敌','天台传说','神仙打架','超越人类','校长都拦不住','教育局介入','天中之神'];
const towerSkills=[
 '狂暴 7 秒，伤害 +25%，攻击距离 +50%',
 '黑熊 5 秒，攻速 +30%，保留最后 1 点体力',
 '能量球 45 伤害，击飞对手',
 '骑扫帚 8 秒，可连续发射魔法弹',
 '领先 10% 变光，落后 10% 变暗，接近时变人，按体力比例计算',
 '护罩 6 秒，弹开对手并拦截远程攻击',
 '发射器持续 10 秒，随后被拘留 3 秒，期间减伤 50%',
 '冲撞 100 伤害，冲刺途中免控',
 '每 10 秒吸血，缝纫机持续 12 秒，最多束缚两次',
 '三发脉冲共 70 伤害，末发获得星盾',
 '立即回复 10%，8 秒内勾拳或腿命中最多再回三次 4%',
 '连招、变招、完美格挡或破防积攒 50 违规值，封禁 2 秒，首领 1 秒'
];
const towerSignature=[
 ['加时训练','狂暴延长 4 秒'],['熊掌','黑熊命中回血 4，每场最多 40'],
 ['双响炮','额外发射一枚小能量球'],['魔法精通','魔法弹命中低于 25% 体力的对手伤害翻倍'],
 ['三位一体','按 L 后暂停，按 J / K / L 自选光、暗、人'],
 ['余辉','护罩结束返还 35 能量'],['未成年保护法','免除拘留，追加一枚追踪导弹'],
 ['回马枪','冲撞结束后折返，返程伤害减半'],['招商引资','开大时君乐宝战队追加三次远程打击'],
 ['星链扩容','每次额外发射两枚脉冲'],['自助餐','每次干饭最多追加五口'],
 ['审核延长','解封后对手减速 2 秒']
];
// 名称、效果、叠加上限、品质。数值加成按基础值相加。
const towerCards={
 life:['体育课没白上','体力上限 +30，立即回复 30',5,0],
 atk:['认真听讲','基础伤害 +8%',5,0],
 speed:['下课冲食堂','移动速度 +6%',4,0],
 guard:['厚脸皮','防御槽上限 +15',5,0],
 lunch:['营养午餐','每场胜利额外回血 8',5,0],
 job:['勤工俭学','每场胜利额外获得 6 元',4,0],
 reach:['手长就是好','普通攻击距离 +10',3,1],
 charge:['早八战神','主动攻击回能 +15%，含违规值',3,1],
 heal:['医保报销','战斗中治疗量 +15%',3,1],
 bell:['下课铃响','必杀冷却缩短 12%',3,1],
 armor:['铜墙铁壁','受到伤害降低 6%',3,1],
 battery:['偷偷充电','每秒额外回复 0.5 能量',3,1],
 drain:['天中吸血鬼','普攻吸血 4%，每战最多回复 15% 体力',2,2],
 parry:['极限反应','完美格挡窗口 +25 毫秒',2,2],
 smash:['破防大师','对手防御槽消耗 +30%',2,2],
 refund:['能量回收','释放必杀后返还 15 能量',2,2],
 combo:['越战越勇','每次必杀伤害 +8%，本场最多 +40%',1,2],
 signature:['专属强化','',1,3],
 king:['天中之王','体力上限 +60，回复 60，伤害 +15%',1,3],
 revive:['逆天改命','濒死自动复活一次，恢复 50% 体力',1,3],
 rapid:['无限火力','能量消耗降低 25%，冷却缩短 20%',1,3],
 shield:['牢不可破','每场开战获得 50 点护盾',1,3],
 perpetual:['永动机','必杀持续期间回能不再衰减',1,3],
 power:['千锤百炼','基础伤害 +10%',Infinity,3]
};
const towerTraits={fast:'神速 · 移速增加',hard:'铁壁 · 防御槽加厚',rage:'狂暴 · 残血增伤',energy:'过载 · 加速回能',last:'不屈 · 濒死回一次血',vamp:'吸血 · 普攻回复体力'};
const towerRules=['镜像对决 · 遇到另一个自己','速战速决 · 限时 30 秒','拳脚切磋 · 双方禁用必杀','火力全开 · 双方回能加快','生死时速 · 双方伤害增加 35%'];
const towerEvents=[
 ['食堂阿姨手抖','阿姨又给你多打了一勺。','吃掉，回复 25% 体力','打包卖出，获得 35 元'],
 ['小勤的科研经费','“放心，这次绝对不会炸。”','投资 30 元，抽取强化','帮忙搬设备，获得 20 元'],
 ['自愿缴费','猪肠姜拿出了收款码。','交 25 元，体力上限 +20 并补足增量','拔腿就跑，回复 12% 体力'],
 ['神秘转学生','“我帮你上楼，你帮我值日？”','获得 40 护盾，限下一战','拒绝值日，获得一次免费刷新']
];
const towerPick=list=>list[Math.floor(Math.random()*list.length)];
const towerCount=id=>tower.cards[id]||0;
const towerLimit=f=>f<=10?1:f<=30?2:f<=50?3:Infinity;
function towerRead(key){
 try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function towerWrite(key,data){
 try{localStorage.setItem(key,JSON.stringify(data));towerError=false}catch{towerError=true}
}
function towerSave(){
 towerWrite(towerSlot,tower.page==='end'?null:tower);
}
function towerMenu(page){
 tower.page=page;towerFocus=0;towerButtons=[];phase='tower';paused=false;clearKeys();
 if(tower.hero!=null)towerSave();
}
function openTower(){
 if(!loaded||phase!=='home'||paused||demo||window.NETROLE)return;
 unlock();$('towerEntry').blur();
 towerHome={picks:picks.slice(),skins:baoSkin.slice(),bot};
 towerBag=false;tower={saved:towerRead(towerSlot)};
 towerMenu('cover');sync();
}
function closeTower(){
 picks=towerHome.picks;bot=towerHome.bot;baoSkin.splice(0,2,...towerHome.skins);
 tower=towerHome=null;
}
function towerStart(hero){
 tower={hero,floor:1,hp:350,max:350,energy:hero===CLAUDE?0:30,cash:30,cards:{},ice:false,
  used:false,shield:0,refresh:0,wins:0,ults:0,perfect:0,clean:0,combo:0,seconds:0,
  message:'放学铃响了，天台的门却被锁上了。“今天到底是谁叫了这么多人？”'};
 towerFloor();
}
function towerFloor(){
 const t=tower,f=t.floor,n=f%10,boss=n===0,elite=n===5||n===9,cycle=Math.floor((f-1)/10);
 const rule=n===8?Math.floor(Math.random()*towerRules.length):-1;
 const enemy=boss?towerBosses[cycle%10]:rule===0?t.hero:towerPick(roster.map((_,i)=>i).filter(i=>i!==t.hero&&i!==t.node?.enemy));
 const level=f<=10?0:f<=20?1:f<=30?(elite||boss?2:1):2;
 const pool=Object.keys(towerTraits),traits=[];
 const count=elite?Math.min(3,1+Math.floor(f/40)):boss&&f>100?2:f>50&&!boss?1:0;
 while(traits.length<count)traits.push(...pool.splice(Math.floor(Math.random()*pool.length),1));
 // 后段将更多难度留给招式和词缀，避免生命值增长远快于玩家输出。
 const hp=boss?[800,1080,1390,1700,2050,2380,2700,3050,3400,3700][cycle]??3700+(cycle-9)*250:
  elite?480+cycle*135:300+(f-1)*9;
 t.node={boss,elite,enemy,level,traits,rule,hp,event:Math.floor(Math.random()*towerEvents.length)};
 t.sudden=false;t.bought=[];t.options=[];
 if(f===100)t.message='猪肠姜：“天台挑战场地使用费，合计 8888 元。当然，完全自愿。”';
 towerMenu(n===4?'event':n===6?'shop':'ready');
}
function towerNext(message){
 tower.message=message;tower.floor++;towerFloor();
}
function towerOffer(legend=false){
 const t=tower;
 t.options=[];
 if(t.floor===100)t.message='达成「义务教育」 · 你拒绝了收费。天台的门开了，楼梯却还在向上延伸。';
 for(let i=0;i<3;i++){
  const roll=Math.random();
  const tier=legend?3:roll<.55?0:roll<.85?1:roll<.97?2:3;
  const eligible=Object.keys(towerCards).filter(id=>!t.options.includes(id)&&towerCount(id)<towerCards[id][2]&&
   !(t.hero===CLAUDE&&['battery','rapid','refund','perpetual'].includes(id)));
  const pool=eligible.filter(id=>towerCards[id][3]===tier);
  const id=legend&&!i&&!towerCount('signature')?'signature':towerPick(legend||pool.length?pool:eligible);
  if(id)t.options.push(id);
  else t.options.push(['recover','reserve'].find(key=>!t.options.includes(key)));
 }
 towerMenu('reward');
}
function towerCard(id){
 if(id==='recover')return ['课后加餐','立即回复 30% 体力',0,3];
 if(id==='reserve')return ['备用护甲','下一战护盾 +80',0,3];
 return id==='signature'?towerSignature[tower.hero]:towerCards[id];
}
function towerGain(id){
 if(id==='recover'){towerRest(.3);towerNext('课后加餐 · 回复 30% 体力');return}
 if(id==='reserve'){tower.shield+=80;towerNext('备用护甲 · 下一战护盾 +80');return}
 const t=tower,extra=id==='life'?30:id==='king'?60:0;
 t.cards[id]=towerCount(id)+1;t.max+=extra;t.hp+=extra;
 towerNext('获得「'+towerCard(id)[0]+'」');
}
function towerRest(rate){
 tower.hp=Math.min(tower.max,tower.hp+Math.ceil(tower.max*rate));
}
function towerEvent(choice){
 const t=tower,n=t.node.event,price=[0,30,25,0][n];
 if(!choice&&t.cash<price)return;
 if(!choice)t.cash-=price;
 if(n===0){if(choice)t.cash+=35;else towerRest(.25)}
 if(n===1){if(choice)t.cash+=20;else{t.message='小勤的科研成果';towerOffer();return}}
 if(n===2){if(choice)towerRest(.12);else{t.max+=20;t.hp+=20}}
 if(n===3){if(choice)t.refresh++;else t.shield+=40}
 towerNext(towerEvents[n][2+choice]);
}
const towerShop=[
 ['米饭',10,'回复 12% 体力',()=>towerRest(.12)],
 ['鸡排',25,'回复 35% 体力',()=>towerRest(.35)],
 ['豪华套餐',45,'回复 65% 体力',()=>towerRest(.65)],
 ['防弹衣',35,'下一场护盾 +60',()=>tower.shield+=60],
 ['刷新券',20,'可重抽一次强化',()=>tower.refresh++],
 ['冰红茶',80,'战败后可重试本层一次，40% 体力，限持一瓶',()=>tower.ice=true],
 ['神秘强化',60,'选一次强化后离店',()=>towerOffer()]
];
function towerCanBuy(i){
 return !tower.bought.includes(i)&&tower.cash>=towerShop[i][1]&&!(i===5&&tower.ice)&&!(i<3&&tower.hp>=tower.max);
}
function towerBuy(i){
 if(!towerCanBuy(i))return;
 tower.message='小卖部 · 神秘强化';tower.cash-=towerShop[i][1];tower.bought.push(i);towerShop[i][3]();towerSave();
}
function towerFight(){
 picks=[tower.hero,tower.node.enemy];bot=true;training=randomMatch=false;
 baoSkin.fill(0);clearBaoKeys();tower.sudden=false;setup();sync();
}
function towerRetry(){
 tower.ice=false;towerRest(.4);tower.energy=0;tower.message='冰红茶复活赛 · 再战本层';towerMenu('ready');
}
function towerSettle(){
 const t=tower,[a,b]=players,diff=a.hp/a.cap-b.hp/b.cap;
 if(a.hp&&b.hp&&Math.abs(diff)<1e-8){t.sudden=true;clock=1;return}
 win=diff>0?0:1;
 t.seconds+=Math.round(a.elapsed);t.ults+=a.casts;
 t.perfect+=a.parries;t.combo=Math.max(t.combo,a.best);
 t.shield=0;
 stopVoice();stopBgm();stopUlt();stopHarryBgm();zhuSeq=null;
 phase='ko';counter=2.4;shots=[];rockets=[];clearKeys();sound('ko');
 // 结算立即落盘，避免在 KO 动画期间刷新或退出丢失进度。
 if(win!==0){
  t.hp=0;t.page=t.ice?'retry':'end';
 }else{
  t.wins++;const {boss,elite}=t.node;
  const bonus=!a.hurt?10:0;
  if(bonus)t.clean++;
  const pay=(boss?60:elite?30:15)+bonus+Math.min(10,a.parries*2)+(a.best>=10?5:0)+6*towerCount('job');
  t.cash+=pay;t.hp=Math.ceil(a.hp);
  t.energy=Math.floor(Math.min(a.cost,a.power+(a.claude?0:10))*.4);
  towerRest((boss?.4:t.floor%10===9?.35:elite?.2:.12)+(bonus?.08:0));
  // 新手段保底，逐渐退坡，避免残血连续开局。
  const safety=Math.max(0,Math.min(.75,(35-t.floor)*.03));
  t.hp=Math.max(Math.ceil(t.max*safety),Math.min(t.max,t.hp+8*towerCount('lunch')));
  if(t.floor%5===0){t.max+=15;t.hp+=15}
  t.message=(bonus?'无伤！  ':'')+'第 '+t.floor+' 层胜利　+'+pay+' 元　恢复 '+(t.hp-Math.ceil(a.hp))+' 体力';
  t.page='won';
  const best=towerRead(towerBest)||{};
  best[t.hero]=Math.max(best[t.hero]||0,t.floor);towerWrite(towerBest,best);
 }
 towerSave();
}
function towerResult(){
 if(tower.page!=='won'){towerMenu(tower.page);return}
 if([3,7,9,0].includes(tower.floor%10))towerOffer(tower.node.boss);
 else towerNext(tower.message);
}
