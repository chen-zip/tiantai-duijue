'use strict';
// 累计整场数据。单回合的连伤、干饭量和逆转条件随上场角色重置。
let report=null;
function newRecord(){
 return {damage:0,hits:0,attempts:0,landed:0,maxCombo:0,maxChain:0,blocks:0,perfect:0,
  breaks:0,specials:0,healed:0,bans:0,comeback:false,roundWins:0,fullMeal:false,antiCorruption:false,infighting:false};
}
function resetReport(home,next){
 if(!next)report=home||training?null:[newRecord(),newRecord()];
}
const basicMoves=new Set(['punch','hook','kick','air','sweep','bolt']);
function recordStrike(p,o,m,guard,perfect,damage){
 if(!report)return;
 const a=report[p.i],b=report[o.i];
 if(guard){
  b.blocks++;
  if(perfect)b.perfect++;
  if(o.broken)a.breaks++;
  return;
 }
 if(basicMoves.has(m))a.landed++;
 if(!damage)return;
 a.hits++;
 p.chainDamage=(p.combo>1?p.chainDamage||0:0)+damage;
 a.maxCombo=Math.max(a.maxCombo,p.combo);
 a.maxChain=Math.max(a.maxChain,p.chainDamage);
}
function recordHeal(p,gain){
 if(!report)return;
 const r=report[p.i];
 r.healed+=gain;
 if(p.fish){
  p.riceTotal=(p.riceTotal||0)+gain;
  if(p.riceTotal>=100)r.fullMeal=true;
 }
}
function trackComeback(){
 if(!report)return;
 for(const p of players){
  if(p.hp>0&&p.hp<=20&&players[1-p.i].hp>=60)p.behind=true;
 }
}
function finishRecord(winner){
 // 双倒可能让仍有替补的一方赢下整场，但并未单独击败对方。
 if(!report||winner<0)return;
 const r=report[winner];
 r.roundWins++;
 if(players[winner].behind)r.comeback=true;
 if(!relay&&!matchOver)return;
 const team=relay?relay.teams[winner]:[players[winner].role];
 const opponent=players[1-winner];
 const hasPig=team.includes(8),hasLu=team.includes(1);
 if(opponent.pig&&!hasPig)r.antiCorruption=true;
 if((opponent.pig||opponent.lu)&&(hasPig||hasLu))r.infighting=true;
}
// 新增称号只需提供显示名和判定函数。并列时不颁发比较型称号。
const titleRules=[
 ['假牙',(r,o,i)=>win===1-i&&r.roundWins===0&&r.damage<200,'整场落败、未胜一回合，总伤害低于 200'],
 ['天中拳王',(r,o,i)=>i===win,'赢得整场比赛'],
 ['龟壳战神',(r,o)=>r.blocks>=5&&r.blocks>o.blocks,'整场格挡至少 5 次，且多于对方'],
 ['连招大师',(r,o)=>r.maxCombo>=4&&r.maxCombo>o.maxCombo,'最高连击达到 4，且高于对方'],
 ['极限反杀',r=>r.comeback,'体力 ≤ 20、对方 ≥ 60 时逆转本回合'],
 ['封号管理员',r=>r.bans>=2,'Claude 整场成功封禁至少 2 次'],
 ['干饭之王',r=>r.fullMeal,'大肥鱼单回合实际回复 100 点体力'],
 ['反贪局长',r=>r.antiCorruption,'击败猪肠姜，己方队伍没有猪肠姜'],
 ['黑吃黑',r=>r.infighting,'击败猪肠姜或鹿鸽，己方也有其中一人']
];
function earnedTitles(i){
 return titleRules.filter(([,test])=>test(report[i],report[1-i],i)).map(([name])=>name);
}
const accuracy=r=>r.attempts?Math.round(100*r.landed/r.attempts)+'%':'—';
const reportRows=[
 ['造成伤害',r=>Math.round(r.damage)],['有效命中',r=>r.hits],
 ['普攻命中率',accuracy],['最高连击',r=>r.maxCombo],['最大连伤',r=>Math.round(r.maxChain)],
 ['格挡 / 完美',r=>r.blocks+' / '+r.perfect],['击破防御',r=>r.breaks],
 ['必杀次数',r=>r.specials],['有效回血',r=>Math.round(r.healed)],['成功封禁',r=>r.bans]
];
function drawReport(){
 ctx.save();
 ctx.drawImage(sprites[2],0,-95,W,810);
 rect(0,0,W,H,'#0d0924ed');
 text(story?stageLabel()+'  /  '+chapters[story.index].title:(relay?'3V3 车轮战':'对战结算')+'   /   '+round+' 回合',720,32,22,'#d2c5eb',0,'center',1);
 text(story?(win===0?'过关！':win<0?'平局':'挑战失败'):win<0?'平局':playerTag(win)+' 获胜',720,91,58,gold,6,'center',2);
 text(score.join('  :  '),720,149,31,paper,2,'center',1);
 for(const i of [0,1]){
  const x=i?1132:308,c=colors[i],left=x-260;
  cut(left,32,520,146,14,c);
  cut(left+3,35,514,140,12,i?'#401e30':'#10294a');
  if(relay){
   relay.teams[i].forEach((role,k)=>portrait(role,i,x-123+84*k,47,78));
   text(playerTag(i)+'   '+relay.teams[i].map(id=>roster[id].name).join('  /  '),x,148,21,c,0,'center',1);
  }else{
   portrait(picks[i],i,left+24,50,108);
   text(playerTag(i),x+48,76,25,c,0,'center',1);
   text(names[i],x+48,125,39,paper,3,'center',1);
  }
  const awards=earnedTitles(i);
  if(!awards.length)text('本场未获得称号',x,215,20,'#9d91bc');
  awards.forEach((label,k)=>{
   const split=awards.length>4,cols=split?Math.ceil(awards.length/2):awards.length;
   const row=Math.floor(k/cols),count=Math.min(cols,awards.length-row*cols);
   const w=Math.min(166,548/count),n=x+(k%cols-(count-1)/2)*w;
   const y=split?198+row*34:215,h=split?30:40;
   cut(n-w/2+3,y-h/2,w-6,h,7,'#4c352d');
   text(label,n,y,Math.min(22,(w-14)/label.length),gold,0,'center',1);
  });
 }
 reportRows.forEach(([label,get],j)=>{
  const y=268+j*34;
  rect(70,y-16,1300,32,j%2?'#241c3c':'#342a50');
  text(label,720,y,22,'#f5edff');
  for(const i of [0,1]){
   const value=get(report[i]),x=i?1132:308;
   text(String(value),x,y,24,colors[i],0,'center',1);
   if(typeof value==='number'){
    const ratio=value/Math.max(1,value,get(report[1-i]));
    const w=Math.round(172*ratio);
    rect(i?866:402,y-3,172,6,'#100e22');
    rect(i?866:574-w,y-3,w,6,colors[i]);
   }
  }
 });
 const tip=viewing()?'观战中 · 等待房主开始下一场':localSide()===1?'等待房主开始下一场':'按 Esc 查看称号条件';
 text('普攻命中率＝未被格挡的普攻命中 ÷ 普攻出招   ·   '+tip,720,619,18,'#c6b9dc');
 rect(0,729,W,81,'#0e0a20');
 ctx.restore();
}
