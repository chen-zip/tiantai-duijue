'use strict';
let ac,bus,noise,mute=false,beat=0,nextBeat=0;
const voiceBuffers={};
let line=null,voiceSource=null;
// 不同角色先后发动时，压低上一句尾音并让它自然播完。暂停时分别记录两句的进度。
let tailSource=null;
function releaseSource(){
 if(voiceSource){voiceSource.stop();voiceSource.disconnect();voiceSource=null}
 if(tailSource){tailSource.stop();tailSource.disconnect();tailSource=null}
}
function stopVoice(){releaseSource();line=null}
function say(id){
 if(line?.id===id&&line.start===tick)return;
 const previous=phase==='play'&&line&&line.id!==id&&line.id!=='join'?{id:line.id,start:line.start}:null;
 stopVoice();line={id,start:tick,previous};
}
let bgmSrc=null,bgmGain=null,bgmId=null,bgmTry=0;
function startBgm(id){
 bgmId=id;
 try{
  if(!ac||!bus||!voiceBuffers[id])return;
  stopBgmSrc();bgmId=id;
 bgmSrc=ac.createBufferSource();bgmSrc.buffer=voiceBuffers[id];bgmSrc.loop=true;
 bgmGain=ac.createGain();bgmGain.gain.value=0;
  bgmSrc.connect(bgmGain).connect(bus);bgmSrc.start();
 }catch(e){stopBgmSrc();bgmId=null}
}
function stopBgmSrc(){
 if(bgmSrc){try{bgmSrc.stop()}catch(e){}try{bgmSrc.disconnect()}catch(e){}bgmSrc=null}
 if(bgmGain){try{bgmGain.disconnect()}catch(e){}bgmGain=null}
}
function stopBgm(){
 if(!bgmId&&!bgmSrc)return;
 const s=bgmSrc,g=bgmGain;
 bgmId=null;bgmSrc=null;bgmGain=null;
 try{if(g&&ac)g.gain.setTargetAtTime(0,ac.currentTime,.2)}catch(e){}
 setTimeout(()=>{try{s&&s.stop()}catch(e){}try{g&&g.disconnect()}catch(e){}},700);
}
function bgmTick(){
 try{
  if(!bgmId||!ac||!voiceBuffers[bgmId])return;
  if(!bgmSrc){if(ac.state!=='running')return;startBgm(bgmId)}
  if(!bgmGain)return;
  const duck=line?0.3:1;
  const tau=duck<1?0.15:0.35;
  if(bgmGain.gain.setTargetAtTime)bgmGain.gain.setTargetAtTime(.55*duck,ac.currentTime,tau);
  else bgmGain.gain.value=.55*duck;
 }catch(e){bgmId=null;try{stopBgmSrc()}catch(_){}}
}
/* ── 小4k 大招音乐：独立声道。不走配音通道（line 存在时 tone() 会把全场合成音效压到 24%，
   20 秒的音乐会让整局音效发闷），也不走 BGM 通道（会和猪肠姜的缝纫机 BGM 互相顶掉）。
   联机走快照里的 ult 字段同步，与 bgm 同一套机制。回合结束即停。 ── */
let ultSrc=null,ultGain=null,ultId=null;
function startUlt(id){
 const buffer=voiceBuffers[id];
 if(!ac||!bus||!buffer)return;
 stopUlt();
 try{
  ultSrc=ac.createBufferSource();ultSrc.buffer=buffer;
  ultGain=ac.createGain();ultGain.gain.value=1;
  ultSrc.connect(ultGain).connect(bus);ultSrc.start();
  ultId=id;
 }catch(e){stopUlt()}
}
function stopUlt(){
 if(ultSrc){try{ultSrc.stop()}catch(e){}try{ultSrc.disconnect()}catch(e){}ultSrc=null}
 if(ultGain){try{ultGain.disconnect()}catch(e){}ultGain=null}
 ultId=null;
}
function ultTick(){
 if(!ultSrc||!ultGain||!ac)return;
 try{
  const v=paused?0:1;
  if(ultGain.gain.setTargetAtTime)ultGain.gain.setTargetAtTime(v,ac.currentTime,.12);
  else ultGain.gain.value=v;
 }catch(e){}
}
/* ── 哈利·波特背景音乐：独立声道。回合开始（登场）即响，循环播放到回合结束。
   不走 BGM 通道（会和猪肠姜的缝纫机 BGM 互相顶掉），也不走小4k 的大招声道。
   联机走快照里的 hb 字段同步，与 bgm / ult 同一套机制。 ── */
let hbSrc=null,hbGain=null,hbId=null;
function startHarryBgm(id){
 hbId=id;
 try{
  const buffer=voiceBuffers[id];
  if(!ac||!bus||!buffer)return;
  stopHarryBgmSrc();hbId=id;
  hbSrc=ac.createBufferSource();hbSrc.buffer=buffer;hbSrc.loop=true;
  hbGain=ac.createGain();hbGain.gain.value=0;
  hbSrc.connect(hbGain).connect(bus);hbSrc.start();
 }catch(e){stopHarryBgmSrc();hbId=null}
}
function stopHarryBgmSrc(){
 if(hbSrc){try{hbSrc.stop()}catch(e){}try{hbSrc.disconnect()}catch(e){}hbSrc=null}
 if(hbGain){try{hbGain.disconnect()}catch(e){}hbGain=null}
}
function stopHarryBgm(){
 if(!hbId&&!hbSrc)return;
 const s=hbSrc,g=hbGain;
 hbId=null;hbSrc=null;hbGain=null;
 try{if(g&&ac)g.gain.setTargetAtTime(0,ac.currentTime,.2)}catch(e){}
 setTimeout(()=>{try{s&&s.stop()}catch(e){}try{g&&g.disconnect()}catch(e){}},700);
}
function harryBgmTick(){
 try{
  if(!hbId||!ac||!voiceBuffers[hbId])return;
  if(!hbSrc){if(ac.state!=='running')return;startHarryBgm(hbId)}
  if(!hbGain)return;
  const v=paused||remotePause?0:.5*(line?0.3:1);
  if(hbGain.gain.setTargetAtTime)hbGain.gain.setTargetAtTime(v,ac.currentTime,.12);
  else hbGain.gain.value=v;
 }catch(e){hbId=null;try{stopHarryBgmSrc()}catch(_){}}
}

function playVoice(cue,volume){
 const buffer=voiceBuffers[cue.id];
 if(!buffer)return null;
 const loop=cue.id==='zhu';
 const offset=loop?(tick-cue.start)%buffer.duration:(tick-cue.start);
 if(!loop&&offset>=buffer.duration)return null;
 const src=ac.createBufferSource(),gain=ac.createGain();
 src.buffer=buffer;gain.gain.value=(cue.id==='wang'?1.57:1.36)*volume;
 if(loop)src.loop=true;
 src.connect(gain).connect(bus);
 src.start(0,Math.max(0,offset));return src;
}
function syncVoice(){
 if(!line)return;
 const done=c=>!c||((c.id==='zhu')?false:tick-c.start>=(voiceBuffers[c.id]?.duration??3.3));
 if(done(line)&&done(line.previous)){stopVoice();return}
 if(paused||remotePause||mute){releaseSource();return}
 if(ac?.state!=='running')return;
 if(!voiceSource&&!done(line))voiceSource=playVoice(line,1);
 if(!tailSource&&!done(line.previous))tailSource=playVoice(line.previous,.35);
}
function unlock(){
 try{
  if(!ac){
   ac=new AudioContext();bus=ac.createGain();bus.gain.value=mute?0:.46;bus.connect(ac.destination);
   for(const [id,url] of Object.entries(voiceFiles))
    fetch(url).then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b))
      .then(b=>voiceBuffers[id]=b).catch(e=>console.warn('配音解码失败',id,e));
   noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
   let data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{})
 }catch{}
}
function tone(from,to,dur,vol,type='triangle',delay=0){
 if(!ac||!bus||mute)return;
 const _j=1+(Math.random()-.5)*.06,_v=1+(Math.random()-.5)*.2;
 from*= _j;to*= _j;vol*=_v;
 if(line)vol*=.24;
 let t=ac.currentTime+delay,g=ac.createGain(),src;
 if(type==='noise'){
  src=ac.createBufferSource();src.buffer=noise;
  const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+dur);
  src.connect(f).connect(g)
 }else{
  src=ac.createOscillator();src.type=type;src.frequency.setValueAtTime(from,t);src.frequency.exponentialRampToValueAtTime(to,t+dur);src.connect(g)
 }
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 g.connect(bus);src.start(t);src.stop(t+dur+.012)
}
function sound(id){
 switch(id){
  case 'tapHit':tone(260,76,.105,.66);tone(3500,850,.08,.5,'noise');break;
  case 'kickHit':tone(172,45,.19,.83);tone(4400,410,.145,.62,'noise');break;
  case 'hookHit':tone(144,32,.27,.93);tone(6300,210,.19,.71,'noise');break;
  case 'airHit':tone(380,55,.28,.65,'triangle');tone(150,32,.23,.85);tone(4800,240,.23,.6,'noise');break;
  case 'parry':tone(1020,1750,.16,.27,'triangle');tone(2040,2360,.28,.18,'triangle',.045);break;
  case 'crack':tone(290,38,.32,.8);tone(7400,650,.3,.77,'noise');tone(1830,480,.2,.18,'square',.06);break;
  case 'boom':case 'hit':tone(190,36,.25,.95);tone(4900,280,.22,.72,'noise');if(id==='boom')tone(420,40,.58,.64,'sawtooth');break;
  case 'block':tone(1180,540,.19,.24,'square');tone(6200,800,.16,.4,'noise');break;
  case 'jab':case 'swish':tone(800,4900,id==='jab'?.16:.3,.39,'noise');break;
  case 'jump':tone(140,520,.24,.25);break;
  case 'low':tone(140,100,.1,.14,'square');break;
  case 'full':tone(660,1320,.34,.18,'square');break;
  case 'starShield':tone(740,1480,.42,.19);tone(990,1980,.32,.13,'triangle',.085);break;
  case 'starBreak':tone(890,190,.27,.18,'square');tone(4400,600,.17,.2,'noise');break;
  case 'pulse1':case 'pulse2':case 'pulse3':{
   const f=[0,523,659,784][Number(id.at(-1))];tone(f,f*1.5,.24,.23);tone(3700,610,.14,.16,'noise');break
  }
  case 'charge':tone(86,740,.4,.26,'sawtooth');break;
  case 'wave':tone(1200,46,.45,.32,'square');tone(5600,340,.64,.64,'noise');break;
  case 'ready':case 'go':tone(id==='go'?880:440,330,.57,.33,'square');break;
  case 'ko':tone(360,45,.95,.48,'sawtooth',.1);break;
  case 'win':[392,523,659,784,1046].forEach((f,i)=>tone(f,f,.5,.24,'square',i*.125));break;
  default:tone(540,890,.17,.25,'square')
 }
}
function music(){
 if(!ac||paused||remotePause||phase!=='play'||mute)return;
 if(nextBeat<ac.currentTime-.1)nextBeat=ac.currentTime;
 while(nextBeat<ac.currentTime+.07){
  const delta=Math.max(0,nextBeat-ac.currentTime),n=beat%16,root=[110,87.31,130.81,98][Math.floor(beat/16)%4];
  if(n%2===0)tone(root*(n%8===6?1.5:1),root,.22,.145,'square',delta);
  if(n%8===0||n===10)tone(130,38,.23,.45,'sine',delta);
  if(n%8===4)tone(4600,300,.16,.18,'noise',delta);
  if(n%2)tone(7800,4400,.061,.07,'noise',delta);
  if(n%3===0) {let f=root*[2,3,4,4.5,3,4][n/3];tone(f,f,.3,.18,'triangle',delta)}
  beat++;nextBeat+=.13
 }
}
