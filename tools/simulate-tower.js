'use strict';
// Seeded sparring. Drive side 1 through its normal input buffers with a second CPU.
const context=require('./game-context');
context.initialSeed=Number(process.env.TOWER_SEED||43);
context.floors=process.argv.slice(2).map(Number);
function spar(){
 let seed=initialSeed;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 setup(true);loaded=true;openTower();
 function duel(level){
   towerFight();phase='play';
   const [a,b]=players;
   let cpu=brain,delay=0,inputs=[],frames=0;resetCpu();
   while(phase==='play'&&frames++<36000){
    if(a.choosing){a.choosing=false;a.choice="dark";requestSpecial(a)}
    if(!players.some(p=>p.cast)&&freeze<=0){
     const ai=[brain,aiTime,aiKeys,aiTap];players.reverse();
     brain=cpu;aiTime=delay;aiKeys=inputs;aiTap=[];
     planDuel(step,level);
     cpu=brain;delay=aiTime;inputs=aiKeys;
     held.clear();for(const i of inputs)held.add(keys[0][i]);
     for(const i of aiTap)pressed.add(keys[0][i]);
     players.reverse();[brain,aiTime,aiKeys,aiTap]=ai;
    }
    update(step);
   }

   assert.equal(phase,'ko');return [a,b];
 }
 if(floors[0]===0){
  for(const level of [1,2])for(const hero of [0,2,4,7,9,10]){
   towerStart(hero);
   while(tower.floor<=20&&tower.page!=='end'){
    switch(tower.page){
     case 'ready':duel(level);towerResult();break;
     case 'reward':towerGain(tower.options[0]);break;
     case 'event':towerEvent(1);break;
     case 'shop':for(const i of [1,0,3,5])towerBuy(i);towerNext('');break;
     case 'retry':towerRetry();break;
     default:throw Error(tower.page);
    }
   }
   console.log('level',level,roster[hero].name,'through',tower.floor-1);
  }
  return;
 }
 for(const f of floors.length?floors:[1,5,10,15,20,30,50,100]){
  const results=[];
  for(const hero of [0,2,4,7,9,10]){
   towerStart(hero);tower.floor=f;towerFloor();
   const tier=Math.floor(f/10);
   tower.cards={atk:Math.min(5,tier),life:Math.min(5,tier),king:+(tier>1),armor:Math.min(3,Math.floor(tier/2)),reach:Math.min(3,Math.floor(tier/3)),drain:+(tier>3)};
   tower.hp=tower.max=350+Math.floor((f-1)/5)*15+30*tower.cards.life+60*tower.cards.king;
   const [a,b]=duel(f<=10?1:2);
   results.push([win===0?1:0,Math.round(a.elapsed),a.casts,b.casts,Math.round(100*(1-b.hp/b.cap))]);
  }
  console.log('floor',f,'wins, seconds, ults, enemy ults, enemy HP lost %',results[0].map((_,i)=>results.reduce((s,row)=>s+row[i],0)/(i?results.length:1)).map(x=>+x.toFixed(1)));
 }
}
require('node:vm').runInContext('('+spar.toString()+')()',context);
