'use strict';
// 选角草稿与进行中的队伍分离，Esc 能返回原来的结算或暂停画面。
let relay=null,teamDraft=null;
const teamSize=3;
function openRelay(){
 if(!loaded||paused||demo||phase!=='home')return;
 // 客机不主动开房间模式，车轮战由房主带进选角。
 if(window.NETROLE&&window.NETROLE!=='host')return;
 enterSelect(true);
}
function nextAvailable(i,index,dir=1){
 const used=teamDraft[i];
 let k=(index+roster.length)%roster.length;
 while(used.includes(k))k=(k+dir+roster.length)%roster.length;
 return k;
}
function confirmPair(){
 for(let i=0;i<2;i++)teamDraft[i].push(draft[i]);
 if(teamDraft[0].length===teamSize){
  randomMatch=false;relay={teams:teamDraft};
  teamDraft=null;
  baoSkin.splice(0,2,...draftSkin);
  clearBaoKeys();beat=0;setup();sync();return;
 }
 for(let i=0;i<2;i++)draft[i]=nextAvailable(i,draft[i]+1);
 ready.fill(false);sound('full');syncSelect();
}
function undoPair(){
 if(!teamDraft||phase!=='select'||window.NETROLE==='guest')return;
 if(teamDraft[0].length)draft=teamDraft.map(team=>team.pop());
 ready.fill(false);sound('ui');syncSelect();
}
function prepareRelay(home,next){
 if(home||training){relay=null;teamDraft=null}
 // 客机的队伍和出场顺序都随房主下发的开局数据走，自己不推算。
 if(!relay||window.NETROLE==='guest'||window.NETROLE==='viewer')return;
 // 对方累计淘汰的人数即本队下一位出场序号。
 picks=relay.teams.map((team,i)=>team[next?score[1-i]:0]);
}
function closeDuel(){
 if(story){
  if(win!==-1)score[win]++;
  saveStage();return true;
 }
 if(!relay){
  if(win!==-1)score[win]++;
  return score.includes(2);
 }
 // 双倒或同血超时，双方都消耗一个出场位。
 if(win<0){score[0]++;score[1]++}
 else score[win]++;
 relay.survivor=win<0?null:players[win];
 if(!score.includes(teamSize))return false;
 win=score[0]===score[1]?-1:score[0]>score[1]?0:1;
 return true;
}
function restoreSurvivor(){
 const old=relay?.survivor;
 if(!old)return;
 const p=players[old.i];
 p.hp=p.trail=old.hp;
 p.power=old.power;p.specialSpent=old.specialSpent;p.reviewLock=old.reviewLock;
 carryForm(p,old);
 relay.survivor=null;
}
function drawLineup(team,i,active,selecting){
 const c=colors[i],size=selecting?58:42;
 for(let k=0;k<teamSize;k++){
  const x=(i?W-1:0)+(i?-1:1)*((selecting?45:52)+k*(size+12))-(i?size:0);
  const y=selecting?365:180;
  const role=team[k]??(k===active?draft[i]:undefined);
  cut(x-4,y-4,size+8,size+8,5,k===active?gold:'#342745');
  rect(x,y,size,size,ink);
  if(role!==undefined)portrait(role,i,x,y,size);
  else text(String(k+1),x+size/2,y+size/2,24,'#84759b');
  if(!selecting&&k<active){
   rect(x,y,size,size,'#100922bf');text('×',x+size/2,y+size/2,32,'#ff7864',3);
  }
 }
}
