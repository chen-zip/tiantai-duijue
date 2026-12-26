'use strict';
// 每页由标题、入口提示和若干组「小标题、正文」组成。
const modePages=[
 ['第一次上天台','从一场人机对战开始','首页  C  选对手　·　N  调难度　·　Q  选角色',[
  ['选对手','确认首页显示电脑陪练，按 C 可切换对手，按 N 选普通。选角时用 A、D 选自己，左右键选电脑。推荐先用望前臣，按 Enter 开战。'],
  ['1P 操作','A / D 移动，W 跳跃，S 防御。J 出拳，K 踢腿，满能量按 L 放必杀。'],
  ['2P 操作','← / → 移动，↑ 跳跃，↓ 防御。1 出拳，2 踢腿，3 放必杀。数字键和小键盘都能用。'],
  ['第一局','远处用腿试距离，贴近后出拳。没打中就先防守。想熟悉角色，切到「角色图鉴」选人试练。']]],
 ['自由对战','单角色对战','Q  自由选人　·　1 对 1　·　先胜两局',[
  ['胜负','每局各有 200 点体力，限时 60 秒。击倒对方或结束时体力领先即可得一分，同血平局不加分。'],
  ['必杀','大部分角色每局只能发动一次。奶龙和 Claude 可以再次蓄满发动。浮空时提前按必杀，落地后释放。'],
  ['陪练难度','普通适合熟悉招式。困难会预判距离、追击和反击。天中之颠反应最快，连续用同一招容易被抓住空隙。'],
  ['再战','结算按 Enter 再战，Q 重新选人，C 回首页。首页 X 切换校门和操场，Esc 查看操作。']]],
 ['无尽模式','天台之巅','E  单人爬塔　·　每十层一位首领　·　本机独立存档',[
  ['生存','选一人打到底。每场 90 秒，超时比较剩余体力百分比，同率先造成有效伤害者胜。首领不限时。'],
  ['必杀','能量满且冷却结束即可再次发动。敌方第 1、11、31、51 层起分别可放 1、2、3、无限次。首领的场地技能另算。'],
  ['回血','低于 70% 体力，连续 6 秒未受伤，接下来每秒回 2%，持续 4 秒，受伤中断。每场两次，首领战四次。完美格挡也能回血。前 10 层胜利后至少恢复至 75%，保底逐层降低，35 层起取消。'],
  ['成长','第 3、7、9 层胜利选强化，第 4 层遇事件，第 6 层可购物。击败首领选传说强化。暂停回首页可从本层重新开战。']]],
 ['车轮战','三人车轮战','R  组队　·　3 对 3　·　胜者留场',[
  ['排阵','双方每次各选一人，Enter 确认，退格撤销上一对。同队不能重复，双方可以同名。第三对确认后开战。'],
  ['交接','每轮 60 秒。败者退场，胜者保留体力、能量、必杀使用记录和封禁冷却。防御槽回满，三好东保留形态与保命进度。'],
  ['平局','同时倒下或超时同血，双方都换下一人。先淘汰对面三人就赢，两队同时无人可上则平局。'],
  ['阵容建议','首发用大肥鱼争取多打几轮，中间放鹿鸽扛住爆发，最后留小4k 用冲撞收尾。']]],
 ['随机对决','随机对决','F  进入随机选人　·　1 或 3 选择赛制',[
  ['单角色','每人抽一名角色，整场沿用，依然先胜两局。两人可能抽到同一角色。'],
  ['车轮战','每队抽三名不同角色，按抽取顺序接力。选择赛制后直接开打，不用逐个确认。'],
  ['联机抽签','由房主统一抽取，队友和观众跟随同一份结果。结算选择「再随机」重抽，返回首页可以改赛制。']]],
 ['训练模式','训练模式','T  进入训练　·　仅限本机　·　R  重置站位',[
  ['先练连招','在训练选角页指定自己和陪练，按 Enter。开战后按 T 设置「受击后防御」，观察对手在哪一拳开始挡住。'],
  ['再练防反','选「重复指定招式」，让对手反复踢腿。按 F3 降到半速或四分之一速，熟悉起脚动作后再回到正常速度。'],
  ['看判定','F1 显示攻击、受击和碰撞范围，F2 显示数据。试着退到腿刚好能踢中、拳却够不到的位置。'],
  ['反复试招','可开启无限生命、无限能量和不限必杀次数。R 重置双方状态，保留本次训练的最高连击和连伤。']]],
 ['连招与防反','连招与防反','按键按顺序输入　·　加号表示同时按住',[
  ['连招','直拳命中后接 J J J 重拳收尾，或 J K 快踢。J J K 挑飞后按 W 再按 K 追击。2P 对应 1 1 2 → ↑ → 2。'],
  ['防反','普通格挡减伤 50%。挡住后 0.32 秒内按住防御再出拳，1P 用 S + J，2P 用 ↓ + 1。'],
  ['完美格挡','普通攻击命中前 85 毫秒内举防，免伤、不耗防御槽，并反弹基础伤害的 20%。一直按住防御会错过时机。'],
  ['保护','防御槽耗尽后破防 0.65 秒。连击中第 4 次普攻命中起伤害八折，累计 45 点普攻伤害或追空一次后会弹开。']]],
 ['剧情模式','消失的学费','G  开始或继续调查　·　单人 / 双人接力',[
  ['目标','跟三好东一起查清收费去向。通过六章调查招募同学，收集六份证据、四件圣物，最后上天台对账。'],
  ['路线','每层只能走一条路。战后保留伤势，遇到医务室或休息点时先看队伍状态。选项用方向键和 Enter，也可以直接点击。'],
  ['接力','普通战派前三人，决战全员按顺序上场。联机时两位玩家控制同一支队伍，按 H 交接。'],
  ['查攻略','右上方「剧情手册」列出难度、物资和战斗操作。第一次游玩可先跳过最后的决战攻略。']]],
 ['联机与观战','联机与观战','首页右下角「联机 / 观战」　·　房主选择模式',[
  ['开房','房主创建房间，把房间码或加入链接发给搭档。搭档输入房间码加入，房主操作 1P，搭档操作 2P。'],
  ['对战','房主选赛制。自由选人时各自选角并确认，车轮战逐对确认，房主可撤回。随机对决由房主抽取。'],
  ['合作','房主按 G 进入剧情。搭档可以推荐路线，房主确认。非主控玩家也能使用援助和道具，存档保存在房主浏览器。'],
  ['观战','使用观战链接，或输入房间码选择观战。不占玩家席位，可以中途跟随战斗和调查，不能控制角色。']]],
 ['战报与称号','战报与称号','结算按 Esc 查看称号条件',[
  ['伤害','伤害统计实际扣除的体力，包含格挡扣血和持续伤害。车轮战按整队累计。训练和预览不计入战报。'],
  ['命中','有效命中要求直接攻击未被挡住且造成扣血。普攻命中率用有效普攻命中次数除以普攻出招次数。格挡总数包含完美格挡。'],
  ['称号','同一场能同时获得多个称号。想拿「反贪局长」，需要击败猪肠姜，自己队中也不能有他，替补同样算在内。']]]
];
const storyPages=[
 ['选择难度','这次调查选哪一档？','新调查时选择　·　续玩和重试保留当前档位',[
  ['普通','适合第一次看剧情。大肥鱼、鹿鸽和凡德尔的招募战各少 15 血。后期仍会遇到高难度对手。'],
  ['困难','对手 AI 提高一档，最高天中之颠。多数敌人加约 15% 体力，前三场主线招募不加。首领反击更快，第一阶段就能震地。'],
  ['极限','沿用困难血量，复活赛外全程天中之颠。每名敌人有专属机制，可在备战页和图鉴查看。入队后用常规能力。'],
  ['存档','本机或房主浏览器自动保存。战斗中刷新会退回开战前，重试本章恢复章初队伍和物资。新开调查会覆盖当前进度。']]],
 ['路线与招募','把队伍带上天台','地图选路　·　备战点头像调整首发',[
  ['前期','食堂二楼找大肥鱼，夜探教室遇见鹿鸽，器材室挑战凡德尔。打不过时先看对手机制，换一位适合应对的首发。'],
  ['支线','校门口、操场和广播站分别有小4k、小勤和豆包。校服仓库还要在 35 秒内打坏碎纸机，再赢下战斗。'],
  ['晚自习','通常有 3 次行动，已有小4k 时有 4 次。检查缺少的证据、圣物和存活人数，再决定补招队友还是恢复体力。'],
  ['出战','一般由前三人依次接战，天台决战所有存活队员上场。三好东变身保留原盾，光、暗形态加 20 盾，人形态加 30 盾。']]],
 ['战斗与援助','调查队的战斗操作','剧情专用　·　交接玩家和替换角色是两件事',[
  ['H / B','H 交给搭档操作当前角色。B 主动换替补，普通战每场一次，首领战按阵容顺序自动接替。'],
  ['U 援助','呼叫可用替补，每人每场援助一次，冷却 8 秒。大肥鱼回 35 血，三好东或哈利加 25 盾，鹿鸽提供短暂保护。'],
  ['I 禁锢','有挂坠盒后可禁锢对手 1.5 秒，冷却 30 秒。对手被封禁、已被冻结或仍处在控制抗性期时不能生效。'],
  ['O / Y','O 使用背包第一件物品。Y 直接扔出硬邦邦大鸡排，造成伤害并使对手硬直。走廊突围和复活赛禁用援助与道具。']]],
 ['恢复与复活','谁该吃饭，谁该休息？','战后保留体力　·　倒下的队员不能靠普通治疗起身',[
  ['战后','普通战获胜后，实际出场且存活者恢复 18 血。收尾队员有金杯或全场无伤各多回 10 血。替补席和章末不自动回血。'],
  ['补给','背包最多放 5 件。选中存活队员再用食物。白米饭一般回 25 血，大肥鱼回 50。趴桌睡觉为全队存活成员各回 50 血。'],
  ['医务室','每次治疗一人。活着的同学免费回 50 血，倒下的同学花 30 元复活到 80 血。'],
  ['冰红茶','活人喝茶加 30 能量。地图或晚自习选中倒下队员，用 70 血单挑 80 血普通奶龙。胜利复活到 70 血，每章限成功一次，无奖金和胜场。']]],
 ['四件圣物','四件圣物','集齐四件，封印最终战的强制收费',relics],
 ['六份证据','六份证据','每份证据对应一种首领能力',evidence],
 ['天台决战','天台决战','含首领机制　·　不限时　·　换人后首领体力保留',[
  ['强制收费','未集齐圣物时，每 10 秒扣血并给首领回血。首领开盾后集中攻击，打破护盾会让他硬直。'],
  ['躲避','「一票否决」横移出红区，「自愿购买」起跳躲冲撞。「层层加码」要连跳两次，极限第二阶段起还会接落印。'],
  ['招商引资','第二、三阶段各召来君乐宝战队。普通和困难空降两轮，极限三轮。每轮重新锁定位置，横移躲开或完美格挡反击。'],
  ['场上装置','缝纫机出现时攻击机器，脉冲来时跳起或防御。首领试图销毁账本时尽快拆保险柜，完整账本能阻止这次回血。']]]
];
// 顺序对应 roster，技能名称和极限档机制直接引用战斗数据。
const fighterPages=[
 ['近战压制','狂暴持续 8 秒，伤害提高 25%，攻击距离增加 50%。','等对方交完踢腿再开大。用距离更长的腿抢先手，贴近后出拳，命中再接快踢。','看到火焰后把安全距离再拉远。别一直举防，等他踢空再回身反打。'],
 ['残血反扑','变身黑熊 6 秒，攻速提高 30%。变身期间至少保留 1 点体力，结束后仍是剩余血量。','体力低时抓住对手靠近的时机变身。锁血期间用短拳抢节奏，结束前留出后退空间。','变熊后先防守和拉开距离。即使已经打到 1 血，也要等变身结束再补最后一击。'],
 ['远程牵制','发射能量球，基础伤害 24，命中击飞。能量再次充满就能再放。','先用踢腿把人推远，观察对方何时落地。对准落点发球，逼他格挡或再跳。','看见蓄力时留出起跳空间。越过球以后再接近，注意对手可以重复发动。'],
 ['空中控场','骑扫帚 10 秒。拳键发射魔法弹，腿键改为摆尾，正面命中且未被挡住时击退翻倍。','站在中距离先发弹。对手跳进来就摆尾，把他送回适合发弹的位置。','先挡魔法弹，再趁两发之间缩短距离。靠近后防一次摆尾，避免被重新推远。'],
 ['形态博弈','发动时领先至少 20 血进光形态，距离加 30，瞬间斩杀低于 50 血的对手。落后至少 20 血进暗形态，伤害三倍、承伤 1.5 倍，首次致命伤留 1 血。其余为人形态，每 8 秒补至 30 盾。','先看血差再按必杀，变身后形态固定。剧情己方变身保留原盾，光、暗加 20 盾，人形态加 30 盾。','暗形态别硬拼，骗他出招后反打。光形态只在变身瞬间斩杀，不能穿透鹿鸽的变身锁血。'],
 ['护罩反制','光罩持续 7 秒，挡下能量球、魔法弹和星链脉冲，推开近身对手。攻速加 20%，攻击距离加 30%。','对远程角色等弹道出现再开盾。趁护罩挡弹，用加长的踢腿压住对方退路。','停下连续发弹，拉开身位等光罩消失。对方踢腿比平时远，别站在原来的安全距离上。'],
 ['定时火力','架设 50 血的发射器，10 秒内依次打出 7 发火箭和一枚追踪导弹，随后警察到场逮捕小勤。','先把人击退再架设，守住发射器。趁对方忙着防弹补拳脚，争取在警察到场前结束战斗。','靠近后直接攻击发射器，摧毁它能阻止后续发射。已经飞出的导弹仍需躲避。'],
 ['突进爆发','骑车冲向场地另一端，基础伤害 78。冲刺中免控，仍然会受到伤害。','观察对手落地或踢腿收招的时机。对手在地面来不及跳时，冲撞更容易命中。','提前跳到足够高度让车从下方通过。来不及就正面格挡，别用控制技硬拦。'],
 ['持续控制','未开大时靠近可用金条击退。每 10 秒对鹿鸽、凡德尔、三好东、哈利、小勤、小4k 吸血，造成 20 点基础伤害，回复当前体力的 20%。','开大后拳腿不再直接扣血，每次出招给缝纫机充 6 点，满 67 束缚 5 秒，每秒扣 10 血。被束缚期间不能继续充能。','拉开金条范围，抓对方出招后的空隙。剧情首领另有收费、护盾和空降机制，详见剧情手册。'],
 ['连发护盾','连续三发脉冲，基础伤害依次为 14、14、24。末发击飞，离手即获得 24 点护盾，持续 5 秒，另有 1.2 秒霸体。','先用脉冲封路，末发出手后利用霸体向前抢位置。即使对手躲开，护盾也会生效。','挡完前两发别急着松手，最后一发最重。等霸体消失再用近战击退她。'],
 ['续航消耗','体力未满才能发动。先回 40 血，随后 8 秒内勾拳、踢击或空中攻击直接命中再回 20 血，间隔 1 秒，最多 3 次。','缺 100 血时最有机会吃满回复。用 J J 接勾拳，或踩着一秒间隔踢腿，普通直拳不能触发进食。','看见干饭提示后拉开距离，拖过 8 秒。普通对战挡住攻击就能阻止回血，极限剧情要完美格挡。'],
 ['违规封禁','二连加 10 违规值，拳腿变招加 30，变招三连再加 10。完美格挡加 30，破防加 20。满 50 可封禁附近对手 2 秒。','用 J J K 连续命中积满违规，保持近身再盖章。封禁结束后还要等 2 秒才能重新积累。','看到盖章预备动作立刻拉远，判定时距离超过 450 就能避开。小4k 冲刺期间也能免控。']
];
const characterPages=fighterPages.map(([style,skill,play,counter],i)=>{
 const {name,skill:move}=roster[i];
 return [name,name,style+'　 /　'+move,[
  ['必杀机制',skill],['上手打法',play],['对手如何应对',counter],['极限剧情 · 敌方专属',expertRules[i]]
 ]];
});
const guideSections=[modePages,characterPages,storyPages];
let guideTab=0;
const guideIndex=[0,0,0];
function guideNode(tag,label){
 const el=document.createElement(tag);
 if(label!=null)el.textContent=label;
 return el;
}
function guideFace(id){
 const face=guideNode('canvas');
 face.width=face.height=192;
 face.setAttribute('aria-hidden','true');
 portrait(id,0,0,0,192,false,0,face.getContext('2d'));
 return face;
}
function guideSelect(index){
 const list=$('guideList'),page=$('guidePage'),items=guideSections[guideTab];
 index=(index+items.length)%items.length;
 guideIndex[guideTab]=index;
 for(const button of list.children)button.setAttribute('aria-pressed',button===list.children[index]);
 const active=list.children[index];
 if(active.offsetTop<list.scrollTop||active.offsetTop+active.offsetHeight>list.scrollTop+list.clientHeight)
  list.scrollTop=active.offsetTop;
 const count=n=>String(n).padStart(2,'0');
 $('guideCount').textContent=count(index+1)+' / '+count(items.length);
 if(active.offsetLeft<list.scrollLeft||active.offsetLeft+active.offsetWidth>list.scrollLeft+list.clientWidth)list.scrollLeft=active.offsetLeft;
 const head=guideNode('div'),title=guideNode('div');
 head.className='guideTitle';
 const [,name,subtitle,rows]=items[index];
 if(guideTab===1){
  head.append(guideFace(index));
  if(!window.NETROLE){
   const tryIt=guideNode('button','去训练场 →');
   tryIt.onclick=()=>{
    if(window.NETROLE)return;
    $('guide').close();startTraining();
    if(phase==='select'&&training)pick(0,index);
   };
   head.append(tryIt);
  }
 }
 title.append(guideNode('h2',name),guideNode('small',subtitle));head.append(title);
 const facts=guideNode('dl');
 for(const [key,body] of rows)facts.append(guideNode('dt',key),guideNode('dd',body));
 page.replaceChildren(head,facts);page.scrollTop=0;
}
function guideSwitch(tab){
 guideTab=(tab+guideSections.length)%guideSections.length;
 const tabs=$('guideTabs').children,list=$('guideList');
 for(const button of tabs)button.setAttribute('aria-pressed',button===tabs[guideTab]);
 list.classList.toggle('faces',guideTab===1);
 const buttons=guideSections[guideTab].map(([label],i)=>{
  const b=guideNode('button');
  if(guideTab===1)b.append(guideFace(i),guideNode('span',label));
  else b.append(guideNode('b',String(i+1).padStart(2,'0')),guideNode('span',label));
  b.onclick=()=>guideSelect(i);return b;
 });
 list.replaceChildren(...buttons);guideSelect(guideIndex[guideTab]);
}
function openGuide(){
 if(!loaded||demo||paused||phase!=='home'||$('modePicker').open||$('guide').open)return;
 clearKeys();$('guide').showModal();guideSwitch(guideTab);
 $('guideTabs').children[guideTab].focus();
}
function initGuide(){
 const dialog=$('guide');
 $('guideEntry').onclick=openGuide;
 $('guideClose').onclick=()=>dialog.close();
 $('guidePrev').onclick=()=>guideSelect(guideIndex[guideTab]-1);
 $('guideNext').onclick=()=>guideSelect(guideIndex[guideTab]+1);
 Array.from(document.querySelectorAll('#guideTabs button')).forEach((b,i)=>b.onclick=()=>guideSwitch(i));
 dialog.onclose=()=>$('guideEntry').blur();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 dialog.onkeydown=e=>{
  e.stopPropagation();
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();guideSwitch(guideTab+(e.key==='ArrowLeft'?-1:1));
   $('guideTabs').children[guideTab].focus();
  }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
   e.preventDefault();guideSelect(guideIndex[guideTab]+(e.key==='ArrowUp'?-1:1));
   $('guideList').children[guideIndex[guideTab]].focus({preventScroll:true});
  }
 };
}
initGuide();
