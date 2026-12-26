
'use strict';
const files=[
 "assets/00.webp","assets/01.webp","assets/02.webp","assets/03.webp","assets/04.webp","assets/05.webp",
 "assets/06.webp","assets/07.webp","assets/08.webp","assets/09.webp","assets/10.webp","assets/11.webp",
 "assets/12.webp","assets/13.webp","assets/14.webp","assets/15.webp","assets/16.webp","assets/17.webp",
 "assets/18.webp","assets/19.webp","assets/20.webp","assets/21.webp","assets/22.webp","assets/23.webp",
 "assets/24.webp","assets/25.webp","assets/26.webp","assets/27.webp","assets/28.webp","assets/29.webp",
 "assets/30.webp","assets/31.webp","assets/32.webp","assets/33.webp","assets/34.webp","assets/35.webp",
 "assets/36.webp","assets/37.webp","assets/38.webp?v=2","assets/39.webp?v=2","assets/40.webp?v=2","assets/41.webp?v=2",
 "assets/42.webp","assets/43.webp","assets/44.webp","assets/45.png","assets/46.png","assets/47.png",
 "assets/48.png","assets/49.png","assets/50.png","assets/relics.png","assets/supplies.png","assets/track.png","assets/junlebao.png"
];
const voiceFiles={"zhu3":"audio/zhu3.mp3","zhu1":"audio/zhu1.mp3","zhu2":"audio/zhu2.mp3","zhu":"audio/zhu.mp3","rider":"audio/rider.mp3","riderUlt":"audio/rider-ult.m4a","harry":"audio/harry.mp3","harryBgm":"audio/harry-bgm.m4a","fan":"audio/fan.mp3","wang":"audio/wang.mp3","join":"audio/join.mp3","special":"audio/special.mp3","win":"audio/win.mp3"};
const W=1440,H=810,ground=663,step=1/120,shoutCue=1.325,shoutLength=3.12;
// 两套图集共用动作时序及判定。裁框最后一列是相对左边缘的支撑点。

const MAX_HP=200, ARMOR_TICKS=Math.round(.4/step);
const RAGE={duration:Math.round(8/step),cut:Math.round(shoutCue/step),damage:1.25,reach:1.5};
const roster=[
 {name:'望前臣',skill:'激爆潜能',desc:'狂暴 8 秒，伤害 +25%，距离 +50%'},
 {name:'鹿鸽',skill:'拜糗拜糗',desc:'黑熊 6 秒，最低 1 血，攻速 +30%'},
 {name:'奶龙',skill:'能量球',desc:'发射能量球，命中后击飞'},
 {name:'汤姆·凡德尔',skill:'啃大瓜',desc:'骑扫帚 10 秒，魔法弹与双倍击退摆尾'},
 {name:'三好东',skill:'光 · 暗 · 人',desc:'领先20 光 +30距离/斩杀，落后20 暗 三倍伤害，否则每8秒30盾'},
 {name:'哈利·波特',skill:'呼神护卫',desc:'护体光罩 7 秒：格挡远程、击退近身，攻速 +20%、范围 +30%'},
 {name:'小勤',skill:'火箭推进器',desc:'沙坑微型火箭：7 发火箭弹 + 巨型追踪导弹，10 秒后警察到场逮捕'},
 {name:'小4k',skill:'冠能冲撞',desc:'召唤雅迪冠能电动车冲撞，78 伤害，冲刺免控但不免伤'},
 {name:'猪肠姜',skill:'缝纫机乐队',desc:'金条击退 7 点；吸血每 10 秒 -20 并回 20%（仅对六名学生生效）；缝纫机充能 67 束缚 5 秒、每秒 -10'},
 {name:'豆包',skill:'星链脉冲',desc:'三发共 52 伤害，末发获 5 秒护盾和 1.2 秒霸体'},
 {name:'大肥鱼',skill:'干饭时间',desc:'立即回血 40，8 秒内勾拳或踢击命中再回 20，最多 3 口，间隔 1 秒'},
 {name:'Claude',skill:'永久封禁',desc:'二连 +10、拳腿变招 +30、变招三连再 +10、完美格挡 +30、破防 +20。满 50 封禁 2 秒'}
];
let picks=[0,2],names=[];
const colors=['#4ee9ff','#ff8545'],dark=['#105bd5','#da341f'];
const playerTag=i=>i&&bot?'CPU':(i?2:caseTurn()+1)+'P';
const keys=[['KeyA','KeyD','KeyW','KeyS','KeyJ','KeyK','KeyL'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Digit1','Digit2','Digit3']];
const held=new Set(),pressed=new Set();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), sign=Math.sign;
const ZHU_SEQ=['zhu1','zhu2'];let zhuSeq=null;
let players,round,clock,score,phase='home',counter,win,freeze,shake,fx,shots,rockets,paused=false,bot=true,aiTime=0,aiKeys=[],aiTap=[],tick=0;
const moves={
 pulse:{damage:14,push:110,stun:.12,level:173},
 pulseEnd:{damage:24,push:790,stun:.34,level:155},
 bar:{wind:0,end:9,total:.4,reach:0,damage:7,push:520,stun:.2,level:180},
 rocket:{wind:0,end:9,total:.4,reach:0,damage:7,push:300,stun:.18,level:180},
 missile:{wind:0,end:9,total:.4,reach:0,damage:24,push:700,stun:.45,level:180},
 punch:{wind:.085,end:.18,total:.345,reach:235,damage:7,push:345,stun:.24,level:251},
 hook:{wind:.11,end:.23,total:.43,reach:215,damage:10,push:560,stun:.32,level:240},
 kick:{wind:.185,end:.32,total:.565,reach:300,damage:13,push:715,stun:.35,level:219},
 air:{wind:.08,end:.34,total:.45,reach:252,damage:15,push:520,stun:.31,level:108},
 wave:{wind:.29,end:.44,total:.71,damage:24,push:1030,stun:.51,level:173}
};
// 路线沿用角色原有的拳、勾拳、踢腿动作。只有命中对手才开放取消。
const routes={
 JJ:{...moves.hook,reach:248,push:275},
 JJJ:{...moves.hook,reach:256,damage:9,push:800},
 JK:{...moves.kick,wind:.145,damage:12},
 JJK:{...moves.kick,wind:.145,damage:11,push:245,stun:.46},
 counter:{...moves.hook,wind:.095,reach:270,damage:12,push:650}
};
const moveFor=(p,m=p.action)=>p.action===m&&routes[p.route]||moves[m];
const isNormal=m=>['punch','hook','kick','air'].includes(m);
function endChain(p){
 p.combo=p.link=p.comboDamage=p.normalHits=p.normalDamage=0;
 p.confirm=false;
}
const reachFor=(p,m)=>moveFor(p,m).reach*(p.rage>0?RAGE.reach:1)*(p.dome>0?DOME.reach:1)+(p.form==='light'?(p.tower?40:YARU.reach):0)+(p.extraReach||0)+(!p.i&&Q&&hasRelic(2)?25:0);
const buffed=p=>(p.bao&&(p.action==='wave'||p.shield>0&&(!p.tower||p.shieldTicks>0)))||!!p.dash||p.rage>0||p.bear>0||p.ride>0||p.dome>0||p.feast>0||p.stamp>0||p.reviewLock>0;
const powerCap=p=>p.cost??(p.claude?REVIEW.full:100);
const GUARD={max:100,breakSeconds:.65,recoveryDelay:1.5,regen:22,perfectWindow:.085,reflect:.2,
 cost:{punch:12,hook:18,kick:25,air:22,wave:30,bolt:12,sweep:25,ram:60,
       pulse:12,pulseEnd:24,rocket:10,missile:30,bar:12}};
