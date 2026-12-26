/* 联机客户端：WebSocket 房间 + 房主权威同步
   房主跑模拟并 50Hz 下发快照，客机发送自己的输入。 */
(function () {
'use strict';

const WS_URL = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
const CODE_LEN = 4;
const localOnly = ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(location.hostname);
const copyLabel = localOnly ? '复制房间码' : '复制对战链接';

let ws = null, role = null, code = '', peerIn = false, lastKeyStr = '', rtt = 0, pinging = null;
let snapTimer = null, connectSeq = 0, pendingMatch = null, wantRoom = '';

let crowd = 0;
const remote = () => role === 'guest' || role === 'viewer';
const streaming = () => role === 'host' && (peerIn || crowd > 0);
window.NETROLE = null;
window.NETPEER = false;
window.NETKEYS = new Set();
window.NETLAST = null;
window.NETC = { open: false, send(o) { raw(o); } };

function raw(o) { if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(o)); } catch (e) { } } }

/* ── 按键上行（去重，只在变化时发送）── */
window.netSendKeys = function () {
  if (role !== 'guest' || !ws || ws.readyState !== 1) return;
  const s = [...window.NETKEYS].sort().join(',');
  if (s === lastKeyStr) return;
  lastKeyStr = s;
  raw({ t: 'k', d: [...window.NETKEYS] });
};

/* ── 客机拦截本地按键，只上行不本地处理 ── */
// 本机与联机共用 game.js 的键位。小键盘和数字行映射到同一个动作。
const guestKeys = new Set(keys[1]);
const gameKeys = new Set([...valid, 'Enter', 'Space', 'Escape', 'KeyC', 'KeyQ', 'KeyP', 'KeyM', 'KeyV']);
const physical = new Set();
function routeKey(e) {
  const k = aliases[e.code] || e.code;
  if ($('guide').open || $('modePicker').open || e.target.tagName==='INPUT'||phase==='adventure') return;
  if (phase==='home'&&(k==='KeyH'||e.target.closest?.('#guideEntry')))return;
  if (role === 'viewer' && !['KeyM','KeyV','KeyZ','F2','Tab'].includes(k)) {
    if (e.target.closest?.('nav,#netpanel,#netbtn')) return;
    e.stopImmediatePropagation(); return;
  }
  if (role === 'host' && peerIn && guestKeys.has(k)) {
    e.stopImmediatePropagation();
    if (e.target.tagName !== 'INPUT') e.preventDefault();
    return;
  }
  // 豆包换肤彩蛋：选角阶段 D+B 由 game.js 的 baoKey 处理，客机同样生效。
  if (role === 'guest' && typeof phase !== 'undefined' && phase === 'select' && (e.code === 'KeyD' || e.code === 'KeyB')) {
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.type === 'keyup') baoKey(e.code, false);
    else if (!e.repeat) baoKey(e.code, true);
    return;
  }
  if (role !== 'guest' || !gameKeys.has(k) || k === 'KeyM' || k === 'KeyV') return;
  e.stopImmediatePropagation();
  if (e.target.closest?.('#netpanel,#netbtn') && ['Space','Enter'].includes(k)) return;
  e.preventDefault();
  if (!guestKeys.has(k) || e.repeat) return;
  if (e.type === 'keydown') {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    unlock();
    if (phase === 'select' && k === keys[1][6]) { audition(1); return; }
    physical.add(e.code);
  } else {
    physical.delete(e.code);
  }
  window.NETKEYS = new Set([...physical].map(code => aliases[code] || code));
  window.netSendKeys();
}
addEventListener('keydown', routeKey, true);
addEventListener('keyup', routeKey, true);
addEventListener('blur', () => {
  if (role !== 'guest') return;
  physical.clear(); window.NETKEYS.clear(); window.netSendKeys();
});

/* ── 样式 ── */
const CSS = `
/* 将联机入口放到操作栏上方，避免遮住 2P 的数字键提示。 */
:root{--net-bottom:max(12px,calc((100dvh - min(56.25vw,100dvh))/2 + min(5.42vw,9.64dvh) + 7px))}
#netbtn{position:fixed;right:14px;bottom:var(--net-bottom);z-index:120;display:flex!important;align-items:center;gap:7px;
 padding:9px 14px;border:2px solid #5b7fb8;border-radius:9px;background:linear-gradient(#26354f,#151d31);
 color:#a8d8ff;font:600 14px/1 "Microsoft YaHei",sans-serif;letter-spacing:1px;cursor:pointer;
 box-shadow:0 4px 14px #0009;transition:.15s}
#netbtn:hover{background:linear-gradient(#33496b,#1d2942);color:#d8f1ff;border-color:#7fb0e8}
#netbtn.on{border-color:#5ce07f;color:#8bf0a6}
#netbtn .dot{width:7px;height:7px;border-radius:50%;background:#5a6a80}
#netbtn.on .dot{background:#5ce07f;box-shadow:0 0 8px #5ce07f}
#netpanel,#netpanel *{position:static!important;float:none;box-sizing:border-box;font-family:"Microsoft YaHei",sans-serif}
#netpanel{position:fixed!important;right:14px;bottom:calc(var(--net-bottom) + 48px);z-index:121;width:296px;display:none;
 max-height:calc(100dvh - var(--net-bottom) - 56px);overflow:auto;
 padding:15px 16px 13px;border:2px solid #4b6fa8;border-radius:12px;background:#0c1224f5;
 color:#dbe8ff;font:13px/1.65 "Microsoft YaHei",sans-serif;box-shadow:0 10px 34px #000c}
#netpanel.show{display:block}
#netpanel h3{margin:0 0 11px;font-size:15px;color:#9adcff;letter-spacing:3px;font-weight:600}
#netpanel .seg{color:#8ba0c2;font-size:12px;letter-spacing:1px;margin:12px 0 6px}
#netpanel input{display:block;width:100%;padding:9px 10px;border:1px solid #35507a;border-radius:8px;background:#070d1a;
 color:#cfe6ff;font:600 15px/1 monospace;letter-spacing:3px;text-align:center;text-transform:uppercase;outline:none}
#netpanel input:focus{border-color:#6b9fd8;box-shadow:0 0 0 2px #2a4a78}
#netpanel button{display:block;width:100%;padding:9px 10px;margin-top:8px;border:1px solid #4b6fa8;border-radius:8px;
 background:#18233c;color:#cfe6ff;font:13px/1.5 "Microsoft YaHei",sans-serif;cursor:pointer;transition:.15s;text-align:center}
#netpanel button:hover{background:#22314f;border-color:#7aa6d8;color:#eaf6ff}
#netpanel button.primary{background:linear-gradient(#2f6fd0,#1f4c96);border-color:#5b93e0;color:#fff;font-weight:600}
#netpanel button.primary:hover{filter:brightness(1.15)}
#netpanel button.ghost{background:transparent;border-color:#3a4a68;color:#93a6c4;font-size:12px}
#netpanel .code{display:flex;align-items:center;justify-content:center;margin:8px 0 4px;
 padding:12px 0 12px 9px;border:1px dashed #6b8ec4;border-radius:9px;background:#070d1a;
 font:700 26px/1 monospace;letter-spacing:9px;color:#ffd75a;user-select:all}
#netpanel .stat{font-size:12px;color:#8ea8cc;min-height:17px;margin-top:9px;display:flex;justify-content:space-between;gap:8px}
#netpanel .tip{font-size:11.5px;color:#8ba0c2;margin-top:2px;text-align:center}
#nethint{position:fixed!important;left:50%;top:18px;transform:translate(-50%,-14px);z-index:130;
 padding:9px 20px;border-radius:20px;background:#0d1526f2;border:1px solid #4b6fa8;color:#d6ecff;
 font:600 13px/1 "Microsoft YaHei",sans-serif;letter-spacing:.5px;opacity:0;pointer-events:none;
 transition:opacity .25s,transform .25s;box-shadow:0 6px 20px #000a;white-space:nowrap}
#nethint.show{opacity:1;transform:translate(-50%,0)}
#nethint.warn{border-color:#e08a4b;color:#ffd3a8}
body.netguest main.waitingRoom::after{content:'等待房主选择模式';position:absolute;top:77%;left:50%;transform:translateX(-50%);padding:.7cqw 1.65cqw;background:#19132ded;color:#ffe57c;font-size:1.6cqw;border:.14cqw solid #a1845a}
body.netviewer main.waitingRoom::after{content:'观战席 · 等待房主开局'}
body.netviewer #start,body.netviewer #instructions,body.netviewer #exitSelect,body.netviewer #changeMode,body.netviewer #undoPair,body.netviewer #relay{display:none!important}
body.netviewer #choices{pointer-events:none}
body.netviewer #netbtn{color:#ffdf72;border-color:#e4ae44}
#netpanel #npWatch{color:#ffdc72;border-color:#936737;background:#32263a}
body.netguest main:not(.selecting) #start,body.netguest #mode,body.netguest #choose,body.netguest #peek,body.netguest #rightPeek,body.netguest #help{display:none}
body.netguest .selecting #start i{display:none}
body:has(main.selecting) #netbtn{bottom:auto;top:max(6px,calc((100dvh - min(56.25vw,100dvh))/2 + min(3.5vw,6.2dvh) - 18px))}
body:not(.netviewer):has(main.selecting #changeMode:not([hidden])) #netbtn{right:calc(50vw - min(30vw,53.33dvh))}
@media(max-width:700px),(max-height:390px){
 body:has(main.selecting) #netbtn{padding:4px 6px;gap:3px;font-size:11px;border-width:1px}
}
body:has(main.selecting) #netpanel{bottom:auto;top:60px}
`;
const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);

/* ── DOM ── */
const btn = document.createElement('button');
btn.id = 'netbtn'; btn.innerHTML = '<i class="dot"></i><span>联机 / 观战</span>';
document.body.appendChild(btn);

const panel = document.createElement('div');
panel.id = 'netpanel';
panel.innerHTML = `
<h3>联机对战</h3>
<div id="npMain">
  <button id="npCreate" class="primary">创建房间</button>
  <div class="seg">或加入好友的房间</div>
  <input id="npCode" maxlength="8" placeholder="房间码" autocomplete="off" spellcheck="false">
  <button id="npJoin">加入对战 · 2P</button>
  <button id="npWatch">进入观战</button>
</div>
<div id="npRoom" style="display:none">
  <div class="tip" id="npRoleTip">把房间码发给好友</div>
  <div class="code" id="npCodeShow">----</div>
  <button id="npCopy" class="primary">复制邀请链接</button>
  <button id="npCopyWatch">复制观战链接</button>
  <div class="tip" id="npLocal">本机网址仅自己可用。好友需先打开房主的局域网地址，再输入房间码。</div>
  <div class="stat"><span id="npState">等待对手加入…</span><span id="npRtt"></span></div>
  <div id="npCrowd" class="tip"></div>
  <button id="npLeave" class="ghost">断开房间</button>
</div>`;
document.body.appendChild(panel);

const hint = document.createElement('div'); hint.id = 'nethint';
document.body.appendChild(hint);

const $ = id => document.getElementById(id);
let hintTimer = null;
function toast(msg, warn) {
  hint.textContent = msg;
  hint.classList.toggle('warn', !!warn);
  hint.classList.add('show');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => hint.classList.remove('show'), 2600);
}
function setState(msg) { const el = $('npState'); if (el) el.textContent = msg; }
function displayAudience(){
  $('npCrowd').textContent = '正在观战 · ' + crowd + ' 人';
  btn.querySelector('span').textContent = role ? (role==='viewer'?'观战中 · ': '房间 ') + code + (crowd && role!=='viewer'?' · '+crowd+' 人观战':'') : '联机 / 观战';
}
function showRoom(on) {
  $('npMain').style.display = on ? 'none' : '';
  $('npRoom').style.display = on ? '' : 'none';
  btn.classList.toggle('on', on);
  if (remote() && $('modePicker').open) $('modePicker').close();
  document.body.classList.toggle('netguest', remote());
  document.body.classList.toggle('netviewer', role === 'viewer');
  if (!on) crowd = 0;
  displayAudience();
  $('npCopy').style.display = remote() ? 'none' : '';
  $('npCopyWatch').style.display = localOnly || role !== 'host' ? 'none' : '';
  $('npLeave').textContent = role === 'viewer' ? '退出观战' : '断开房间';
  $('npLocal').hidden = !localOnly || role !== 'host';
}
window.netChoose = (action, index) => {
  if (role === 'guest' && (phase === 'select'||Q)) raw({ t: 'choose', action, index, rev:Q?.rev });
};

/* ── 连接 ── */
function closeSocket() {
  if (ws) { try { ws.onclose = null; ws.close(); } catch (e) { } }
  physical.clear(); lastKeyStr = ''; pendingMatch = null; selSent = false;
  ws = null; window.NETC.open = false;
  clearInterval(pinging);
}
function connect(then) {
  closeSocket();
  const seq = ++connectSeq;
  setState('正在连接服务器…');
  let sock;
  try { sock = new WebSocket(WS_URL); } catch (e) { setState('无法连接服务器'); return; }
  ws = sock;
  sock.onopen = () => {
    if (seq !== connectSeq) return;
    window.NETC.open = true;
    then && then();
    clearInterval(pinging);
    pinging = setInterval(() => raw({ t: 'ping', s: Math.round(performance.now()) }), 1200);
  };
  sock.onmessage = ev => {
    if (seq !== connectSeq) return;
    let d; try { d = JSON.parse(ev.data); } catch (e) { return; }
    onMessage(d);
  };
  sock.onclose = () => {
    if (seq !== connectSeq) return;
    window.NETC.open = false; clearInterval(pinging);
    if (role) { leave(); setState('连接已断开'); toast('连接已断开，请重新加入房间', true); }
  };
  sock.onerror = () => { if (seq === connectSeq) setState('连接出错，请检查网络'); };
}

function onMessage(d) {
  switch (d.t) {
    case 'room':
      role = 'host'; window.NETROLE = 'host'; code = d.code; peerIn = false; window.NETPEER = false;
      $('npCodeShow').textContent = code;
      $('npRoleTip').textContent = '1P 房主 · J 拳 / K 腿 / L 必杀';
      $('npCopy').textContent = copyLabel;
      setState('等待对手加入…');
      showRoom(true); startSnapLoop(); sendMatchIfPlaying(); sync();
      toast('房间已创建 · 码 ' + code);
      break;
    case 'crowd':
      crowd = d.count; displayAudience();
      if(role==='host'&&phase==='home')window.netArena();
      break;
    case 'watching':
      role = window.NETROLE = 'viewer'; code = d.code;
      $('npCodeShow').textContent = code;
      $('npRoleTip').textContent = '观战席 · 仅观看，可随时退出';
      setState('观战中');
      bot = false; _setup(true); sync(); showRoom(true);
      panel.classList.remove('show'); toast('已进入观战席 · '+code);
      break;
    case 'joined':
      role = 'guest'; window.NETROLE = 'guest'; code = d.code;
      $('npCodeShow').textContent = code;
      $('npRoleTip').textContent = '2P 客机 · 1 拳 / 2 腿 / 3 必杀';
      setState('已连接房主，等待开始');
      bot = false; _setup(true); sync();
      showRoom(true);
      panel.classList.add('show');
      toast('已加入房间 ' + code);
      break;
    case 'peer':
      peerIn = d.state === 'joined'; window.NETPEER = peerIn;
      if (peerIn) {
        if (role === 'host') { bot = !!Q; ready.fill(false); sync(); }
        setState(role === 'host' ? '对手已加入 ✔' : '已连接房主 ✔');
        toast(role === 'host' ? '对手已加入，可以开始对战' : '已连接房主');
        if (role === 'host') sendMatchIfPlaying();
      } else {
        setState('对手已离开');
        for (const k of window.NETKEYS) { held.delete(k); pressed.delete(k); }
        window.NETKEYS.clear();
        if (role === 'host') { bot = true; if(Q){Q.turn=0;if(Q.fight)Q.fight.turn=0;window.netCase()} sync(); toast(Q?'队友离开，房主接手':'对手已离开，已切换为电脑陪练', true); }
        else toast('房主已离开房间', true);
      }
      break;
    case 'pong':
      rtt = Math.round(performance.now() - d.s);
      $('npRtt').textContent = rtt + ' ms';
      break;
    case 'err':
      setState(d.m || '出错了');
      toast(d.m || '出错了', true);
      break;
    case 'closed':
      closeSocket();
      clearInterval(snapTimer);
      role = null; window.NETROLE = null; window.NETPEER = false; code = ''; peerIn = false;
      window.NETLAST = null; window.NETKEYS.clear();
      document.body.classList.remove('netguest');
      showRoom(false);
      if (loaded) { _setup(true); sync(); }
      toast(d.m || '房主已关闭房间', true);
      break;
    case 'k': {
      if (role !== 'host' || !Array.isArray(d.d)) break;
      const next = new Set(d.d.filter(k => guestKeys.has(k)));
      const prev = window.NETKEYS;
      if (role === 'host') {
        for (const k of prev) if (!next.has(k)) held.delete(k);
        for (const k of next) {
          if (prev.has(k)) continue;
          held.add(k);
          if (typeof phase !== 'undefined' && phase === 'play' && !paused) pressKey(k);
          if (typeof phase !== 'undefined' && phase === 'select') guestSelectKey(k);
        }
      }
      window.NETKEYS = next;
      break;
    }
    case 's':
      if (remote()) { window.NETLAST = d.d; if (role==='viewer') bot=!!d.d.bot; }
      break;
    case 'm':
      if (remote()) applyMatch(d.d);
      break;
    case 'x':
      _sound(d.n);
      break;
    case 'baoSkin':
      if (role === 'host' && peerIn) toggleBao(1);
      break;
    case 'choose':
      if(role==='host'&&peerIn&&Q&&d.rev===Q.rev){
        if(d.action==='vote')caseCommand(d.index,true);
        if(d.action==='skill'&&Object.values(caseShortcuts).includes(d.index))caseSkill(d.index,1);
        break;
      }
      if (role !== 'host' || !peerIn || phase !== 'select') break;
      if (d.action === 'ready') confirmPick(1);
      else if (d.action === 'pick' && Number.isInteger(d.index) && roster[d.index]) pick(1, d.index);
      break;
    case 'sel':
      if (!remote() || !d.d) break;
      if (phase !== 'select') {
        panel.classList.remove('show'); hint.classList.remove('show');
        stopVoice(); stopBgm(); paused = false;
      }
      for (const i of [0, 1]) if (draft[i] !== d.d.p[i]) lastPick[i] = tick;
      draftSkin.splice(0, 2, ...(d.d.skins || [0, 0]));
      if (role==='viewer') bot=!!d.d.bot;
      roomArena=d.d.arena===1?1:0;
      draft = d.d.p.slice();
      ready = d.d.r.slice();
      teamDraft = d.d.team ? d.d.team.map(t => t.slice()) : null;
      if (!beforeSelect) beforeSelect = { paused: false, phase: 'home', tick: 0, line: 0 };
      if (phase !== 'select') { phase = 'select'; sync(); }
      else syncSelect();
      break;
    case 'selend':
      if (!remote() || phase !== 'select') break;
      teamDraft = null;
      window.NETLAST = d.d || null;
      if (window.NETLAST) netApply(window.NETLAST);
      else _setup(true);
      sync();
      break;
    case 'home':
      if (remote()) { roomArena=d.arena===1?1:0; _setup(true); window.NETLAST = null; sync(); }
      break;
  }
}

/* ── 音效转发（房主 → 客机）── */
const _sound = window.sound;
let sfxBudget = 8;
setInterval(() => { sfxBudget = 8; }, 100);
window.sound = function (id) {
  _sound(id);
  if (streaming() && ws && ws.readyState === 1 && sfxBudget > 0) {
    sfxBudget--; raw({ t: 'x', n: id });
  }
};

/* ── 选角：客机按键只驱动 2P ── */
const SEL_KEYS = new Set([keys[1][0], keys[1][1], keys[1][4]]);
function guestSelectKey(k) {
  if (!SEL_KEYS.has(k)) return;
  if (typeof selectInput !== 'function') return;
  selectInput(k);
}

/* ── 选角画面同步（房主 → 客机）── */
let selSent = false;
setInterval(() => {
  if (!streaming()) return;
  if (typeof phase === 'undefined') return;
  if (phase === 'select') {
    if (!selSent) { panel.classList.remove('show'); hint.classList.remove('show'); }
    raw({ t: 'sel', d: { arena:localArena, bot, p: draft.slice(), skins: draftSkin.slice(), r: ready.slice(), team: teamDraft ? teamDraft.map(t => t.slice()) : null } });
    selSent = true;
  } else if (selSent) {
    selSent = false;
    // 取消选角时恢复原局，包括暂停状态。新开局由 setup 发送 m。
    raw({ t: 'selend', d: phase === 'home' ? null : netSnap() });
  }
}, 66);

/* ── 房主：50Hz 快照 ── */
function startSnapLoop() {
  clearInterval(snapTimer);
  snapTimer = setInterval(() => {
    if (!streaming() || !ws || ws.readyState !== 1) return;
    if (typeof phase === 'undefined' || phase === 'home' || phase === 'select'||phase==='adventure') return;
    raw({ t: 's', d: netSnap() });
  }, 20);
}

/* ── 房主：开局通知（客机据此建角色）── */
function matchPayload() {
  return { arena:localArena, quest:Q||undefined, initial:Q?.fight?netSnap():undefined, bot, random: randomMatch, picks: picks.slice(), skins: baoSkin.slice(), names: names.slice(), score: score.slice(), round: round, relay: relay ? { teams: relay.teams.map(t => t.slice()) } : null };
}
function sendMatchIfPlaying() {
  if (role !== 'host') return;
  if(phase==='home')return window.netArena();
  if(Q)panel.classList.remove('show');
  if (typeof phase === 'undefined' || phase === 'home' || phase === 'select') return;
  raw({ t: 'm', d: matchPayload() });
}
window.netCase=sendMatchIfPlaying;
window.netArena=()=>{if(role==='host')raw({t:'home',arena:localArena})};
const _setup = window.setup;
window.setup = function (home, next) {
  _setup(home, next);
  if (role !== 'host') return;
  selSent = false;
  if (!home) { panel.classList.remove('show'); hint.classList.remove('show'); }
  if (home) window.netArena();
  else raw({ t: 'm', d: matchPayload() });
};

/* ── 客机：接收开局 ── */
function applyMatch(d) {
  if (!d || !d.picks) return;
  hint.classList.remove('show');
  if (!(typeof loaded !== 'undefined' && loaded)) { pendingMatch = d; return; }
  window.NETLAST = null;
  panel.classList.remove('show');
  clearBaoKeys();
  baoSkin.splice(0, 2, ...(d.skins || [0, 0]));
  randomMatch = !!d.random; picks = d.picks.slice();
  names = (d.names || picks.map(n => roster[n].name)).slice();
  roomArena=d.arena===1?1:0;
  Q=d.quest||null; bot = !!Q||role==='viewer' && !!d.bot;
  if(Q&&!Q.fight){phase='adventure';paused=remotePause=false;stopBgm();stopUlt();stopHarryBgm();stopVoice();clearKeys();sync();return}
  // 车轮战的队伍随开局一起下发，客机只负责画阵容和战报。
  relay = d.relay ? { teams: d.relay.teams.map(t => t.slice()), survivor: null } : null;
  teamDraft = null;
  _setup(false);
  if(Q?.fight&&d.initial){window.NETLAST=d.initial;netApply(d.initial,1)}
  if (d.score) score = d.score.slice();
  if (d.round) round = d.round;
  physical.clear(); window.NETKEYS.clear(); lastKeyStr = '';
  sync();
}
setInterval(() => {
  if (pendingMatch && typeof loaded !== 'undefined' && loaded) { const d = pendingMatch; pendingMatch = null; applyMatch(d); }
}, 200);

/* ── 操作 ── */
function createRoom() {
  role = null; window.NETROLE = null; window.NETPEER = false;
  connect(() => raw({ t: 'create' }));
}
function joinRoom(c,watch=false) {
  const v = (c || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (v.length < CODE_LEN) { toast('请输入 ' + CODE_LEN + ' 位房间码', true); return; }
  role = null; window.NETROLE = null; window.NETPEER = false;
  connect(() => raw({ t: watch?'watch':'join', code: v }));
}
function leave() {
  const wasGuest = remote();
  if (role === 'host') for (const key of window.NETKEYS) { held.delete(key); pressed.delete(key); }
  raw({ t: 'bye' });
  closeSocket();
  clearInterval(snapTimer);
  role = null; window.NETROLE = null; window.NETPEER = false; code = ''; peerIn = false;
  window.NETLAST = null; window.NETKEYS.clear();
  document.body.classList.remove('netguest');
  showRoom(false);
  setState('');
  if (wasGuest || (phase !== 'home' && phase !== 'select')) _setup(true);
  sync();
  toast('已断开房间');
}

btn.onclick = () => { panel.classList.toggle('show'); if (!role && panel.classList.contains('show')) $('npCode').focus(); else btn.blur(); };
$('npCreate').onclick = createRoom;
$('npWatch').onclick = () => { unlock(); joinRoom($('npCode').value,true); };
$('npJoin').onclick = () => joinRoom($('npCode').value);
$('npCode').onkeydown = e => { if (e.key === 'Enter') joinRoom($('npCode').value); e.stopPropagation(); };
$('npLeave').onclick = leave;
$('npCopy').onclick = () => copyRoom(false);
$('npCopyWatch').onclick = () => copyRoom(true);
async function copyRoom(watch) {
  const button = $(watch?'npCopyWatch':'npCopy');
  const u = new URL(location.href);
  u.searchParams.set('room', code);
  if (watch) u.searchParams.set('watch','1'); else u.searchParams.delete('watch');
  const link = localOnly ? code : u.toString();
  try { await navigator.clipboard.writeText(link); }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = link; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) { }
    ta.remove();
    if (!copied) { toast('复制失败，请手动复制房间码', true); return; }
  }
  button.textContent = localOnly ? '✔ 房间码已复制' : '✔ 链接已复制';
  setTimeout(() => { button.textContent = watch?'复制观战链接':copyLabel; }, 1600);
};
addEventListener('keydown', e => { if (e.key === 'F2' && !training) { e.preventDefault(); panel.classList.toggle('show'); } });

/* ── 邀请链接自动入房 ── */
const roomParam = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
if (roomParam) {
  wantRoom = roomParam;
  $('npCode').value = roomParam;
  const wait = setInterval(() => {
    if (typeof loaded !== 'undefined' && loaded) { clearInterval(wait); joinRoom(wantRoom, new URLSearchParams(location.search).get('watch')==='1'); }
  }, 250);
}
})();
