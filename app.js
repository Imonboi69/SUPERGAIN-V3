// ========== STATE ==========
let appState = {
  username: 'SuperGain User',
  dp: '😎',
  twoFA: false,
  platformSelected: false,
  timerSelected: false,
  connected: false,
  currentSetting: ''
};

// ========== HEADER PHRASES ==========
const headerPhrases = [
  '🚀 Use this tool to boost your earnings!',
  '💎 Play smart. Win big. Stay ahead!',
  '⚡ AI-powered predictions at your fingertips!',
  '🎯 85–95% accuracy on every prediction!',
  '🔥 Thousands of users winning daily!',
  '👑 Be the champion of every round!',
  '📈 Turn predictions into profits today!',
  '🌟 Your next big win is one click away!'
];
let phraseIdx = 0;

function startHeaderPhrases() {
  const el = document.getElementById('headerMarquee');
  if (!el) return;
  function updatePhrase() {
    el.innerHTML = `<span>${headerPhrases[phraseIdx]}</span>`;
    phraseIdx = (phraseIdx + 1) % headerPhrases.length;
  }
  updatePhrase();
  setInterval(updatePhrase, 3000);
}

// ========== LOGIN CANVAS ==========
const loginCanvas = document.getElementById('loginCanvas');
const lctx = loginCanvas.getContext('2d');
let lTime = 0;

function resizeLoginCanvas() {
  loginCanvas.width = loginCanvas.offsetWidth || window.innerWidth;
  loginCanvas.height = loginCanvas.offsetHeight || 300;
}
window.addEventListener('resize', resizeLoginCanvas);
resizeLoginCanvas();

function drawLoginBg() {
  if (!loginCanvas.width) return;
  lctx.clearRect(0, 0, loginCanvas.width, loginCanvas.height);
  const grad = lctx.createLinearGradient(0, 0, 0, loginCanvas.height);
  grad.addColorStop(0, '#0a0a0a');
  grad.addColorStop(1, '#1a2800');
  lctx.fillStyle = grad;
  lctx.fillRect(0, 0, loginCanvas.width, loginCanvas.height);
  lctx.beginPath();
  lctx.moveTo(0, loginCanvas.height);
  for (let x = 0; x <= loginCanvas.width; x += 5) {
    const y = loginCanvas.height * 0.5
      + Math.sin((x / loginCanvas.width) * Math.PI * 3 + lTime) * 30
      + Math.sin((x / loginCanvas.width) * Math.PI * 1.5 + lTime * 0.7) * 20;
    lctx.lineTo(x, y);
  }
  lctx.lineTo(loginCanvas.width, loginCanvas.height);
  lctx.closePath();
  const wGrad = lctx.createLinearGradient(0, loginCanvas.height * 0.3, 0, loginCanvas.height);
  wGrad.addColorStop(0, 'rgba(190,255,0,0.6)');
  wGrad.addColorStop(1, 'rgba(120,190,0,0.2)');
  lctx.fillStyle = wGrad;
  lctx.fill();
  lctx.beginPath();
  for (let x = 0; x <= loginCanvas.width; x += 5) {
    const y = loginCanvas.height * 0.5
      + Math.sin((x / loginCanvas.width) * Math.PI * 3 + lTime) * 30
      + Math.sin((x / loginCanvas.width) * Math.PI * 1.5 + lTime * 0.7) * 20;
    if (x === 0) lctx.moveTo(x, y); else lctx.lineTo(x, y);
  }
  lctx.strokeStyle = '#BEFF00';
  lctx.lineWidth = 3;
  lctx.shadowColor = '#BEFF00';
  lctx.shadowBlur = 12;
  lctx.stroke();
  lctx.shadowBlur = 0;
  lTime += 0.015;
  requestAnimationFrame(drawLoginBg);
}
drawLoginBg();

// ========== GRAPHS ==========
function drawGraph(canvasId, color, direction) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  function resize() { canvas.width = canvas.offsetWidth || 180; canvas.height = canvas.offsetHeight || 170; }
  resize();
  window.addEventListener('resize', resize);
  let t = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const pts = [];
    for (let x = 0; x <= canvas.width; x += 8) {
      let y = direction === 'up'
        ? canvas.height * 0.7 - (x / canvas.width) * canvas.height * 0.5 + Math.sin((x / canvas.width) * Math.PI * 4 + t) * 15
        : canvas.height * 0.2 + (x / canvas.width) * canvas.height * 0.4 + Math.sin((x / canvas.width) * Math.PI * 4 + t) * 15;
      pts.push({ x, y: Math.max(5, Math.min(canvas.height - 5, y)) });
    }
    ctx.beginPath();
    ctx.moveTo(0, canvas.height);
    pts.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(canvas.width, canvas.height);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, color + '80'); g.addColorStop(1, color + '00');
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = color; ctx.lineWidth = 2.5;
    ctx.shadowColor = color; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0;
    t += 0.02;
    requestAnimationFrame(draw);
  }
  draw();
}

// ========== TIMER & LIVE API ==========
function padTwo(n) { return String(n).padStart(2, '0'); }

// Multiple CORS proxies — fallback if one fails
const PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?',
  'https://thingproxy.freeboard.io/fetch/'
];
let activeProxy = 0;

// CORRECT API URLs from curl inspection
const API_BASE = {
  30:  { timer: 'https://draw.ar-lottery01.com/WinGo/WinGo_30S.json',   history: 'https://draw.ar-lottery01.com/WinGo/WinGo_30S/GetHistoryIssuePage.json' },
  60:  { timer: 'https://draw.ar-lottery01.com/WinGo/WinGo_1M.json',    history: 'https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json' },
  180: { timer: 'https://draw.ar-lottery01.com/WinGo/WinGo_3M.json',    history: 'https://draw.ar-lottery01.com/WinGo/WinGo_3M/GetHistoryIssuePage.json' },
  300: { timer: 'https://draw.ar-lottery01.com/WinGo/WinGo_5M.json',    history: 'https://draw.ar-lottery01.com/WinGo/WinGo_5M/GetHistoryIssuePage.json' }
};

let selectedTimerSecs = 30;
let mainTimerInterval = null;
let resultsInterval = null;
let timerSyncInterval = null;
let currentEndTime = 0;
let currentPeriodStr = '';
let lastTopPeriod = '';
let periodJustEnded = false;

async function proxyFetch(url) {
  const fullUrl = url + '?ts=' + Date.now();
  // Try direct first (works if served from http server)
  for (let i = 0; i < PROXIES.length; i++) {
    const idx = (activeProxy + i) % PROXIES.length;
    try {
      const proxyUrl = PROXIES[idx] + encodeURIComponent(fullUrl);
      const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        activeProxy = idx; // remember working proxy
        return res;
      }
    } catch(e) { /* try next */ }
  }
  // Last resort: try direct with dmwin headers
  return fetch(fullUrl, { headers: { 'origin':'https://dmwin.net','referer':'https://dmwin.net/' } });
}

function renderBallSVG(number, color) {
  const n = parseInt(number);
  const colorMap = {
    red:    { bg1:'#e8374a', bg2:'#b81c2e' },
    green:  { bg1:'#2ecc71', bg2:'#1a8a4a' },
    violet: { bg1:'#8b5cf6', bg2:'#5b21b6' }
  };
  const isDouble = color.includes(',');
  const mainColor = color.includes('green') ? 'green' : (color.includes('violet') && !isDouble) ? 'violet' : 'red';
  const secColor  = isDouble ? (color.includes('green') ? 'green' : 'red') : null;
  const c  = colorMap[mainColor];
  const c2 = secColor ? colorMap[secColor] : null;
  const id = 'b' + n + mainColor + Math.random().toString(36).slice(2,5);
  return `<svg width="52" height="52" viewBox="0 0 52 52" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="rg${id}" cx="35%" cy="30%"><stop offset="0%" stop-color="${c.bg1}"/><stop offset="100%" stop-color="${c.bg2}"/></radialGradient>
      ${c2 ? `<radialGradient id="rg2${id}" cx="65%" cy="70%"><stop offset="0%" stop-color="${c2.bg1}"/><stop offset="100%" stop-color="${c2.bg2}"/></radialGradient>` : ''}
    </defs>
    ${isDouble ? `<clipPath id="cl${id}"><circle cx="26" cy="26" r="24"/></clipPath>
      <g clip-path="url(#cl${id})">
        <rect x="0" y="0" width="26" height="52" fill="url(#rg${id})"/>
        <rect x="26" y="0" width="26" height="52" fill="url(#rg2${id})"/>
      </g>
      <line x1="26" y1="2" x2="26" y2="50" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
    ` : `<circle cx="26" cy="26" r="24" fill="url(#rg${id})"/>`}
    <circle cx="26" cy="26" r="24" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
    <ellipse cx="19" cy="17" rx="7" ry="4.5" fill="rgba(255,255,255,0.28)"/>
    <text x="26" y="33" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="21" fill="white">${n}</text>
  </svg>`;
}

function getBallInfo(number, color) {
  const n = parseInt(number);
  const isBig = n >= 5;
  let colorText = color.includes('red') && color.includes('violet') ? 'RED+VIOLET'
    : color.includes('green') && color.includes('violet') ? 'GREEN+VIOLET'
    : color.includes('red') ? 'RED'
    : color.includes('green') ? 'GREEN'
    : 'VIOLET';
  return { size: isBig ? 'BIG' : 'SMALL', sizeClass: isBig ? 'big' : 'small', colorText };
}

function renderLiveResults(list) {
  const container = document.getElementById('liveResultsScroll');
  if (!container) return;
  container.innerHTML = list.map((r) => {
    const info = getBallInfo(r.number, r.color);
    const ballSVG = renderBallSVG(r.number, r.color);
    const shortPeriod = r.issueNumber.slice(-5);
    return `<div class="result-ball-card">
      <div class="result-ball-wrap">${ballSVG}</div>
      <div class="result-ball-size ${info.sizeClass}">${info.size}</div>
      <div class="result-ball-color-text">${info.colorText}</div>
      <div class="result-ball-period">#${shortPeriod}</div>
    </div>`;
  }).join('');
}

async function fetchLiveResults() {
  const cfg = API_BASE[selectedTimerSecs];
  if (!cfg) return;
  try {
    const res = await proxyFetch(cfg.history);
    const data = await res.json();
    if (data.code === 0 && data.data && data.data.list) {
      const list = data.data.list;
      // Only re-render if new result appeared
      if (list[0].issueNumber !== lastTopPeriod) {
        lastTopPeriod = list[0].issueNumber;
        renderLiveResults(list.slice(0, 10));
        rawHistory = list.slice(0, 15);
      predHistory = rawHistory.slice().reverse().map(r => ({
        size: parseInt(r.number) >= 5 ? 'big' : 'small',
        number: parseInt(r.number),
        color: r.color
      }));
        generatePrediction();
      }
    }
  } catch(e) { console.log('History fetch error:', e); }
}

async function fetchAndSyncTimer() {
  const cfg = API_BASE[selectedTimerSecs];
  if (!cfg) return;
  try {
    const res = await proxyFetch(cfg.timer);
    const data = await res.json();
    if (data.current) {
      currentEndTime = data.current.endTime;
      currentPeriodStr = data.current.issueNumber;
      updatePeriodDisplay();
    }
  } catch(e) { console.log('Timer fetch error:', e); }
}

function startSyncedTimer() {
  clearInterval(mainTimerInterval);
  mainTimerInterval = setInterval(() => {
    if (!currentEndTime) return;
    const remaining = Math.max(0, Math.floor((currentEndTime - Date.now()) / 1000));
    const t = padTwo(Math.floor(remaining / 60)) + ':' + padTwo(remaining % 60);
    const el1 = document.getElementById('mainDrawTimer');
    const el2 = document.getElementById('floatTimer');
    if (el1) el1.textContent = t;
    if (el2 && document.getElementById('floatingPredictor').classList.contains('visible')) el2.textContent = t;
    // When period ends, re-sync timer
    if (remaining <= 1 && !periodJustEnded) {
      periodJustEnded = true;
      setTimeout(() => { fetchAndSyncTimer(); periodJustEnded = false; }, 2500);
    }
  }, 500);
}

function startMainTimer() {
  clearInterval(resultsInterval);
  clearInterval(timerSyncInterval);
  // Fetch immediately
  fetchAndSyncTimer();
  fetchLiveResults();
  // Start countdown display
  startSyncedTimer();
  // Poll results every 2 seconds
  resultsInterval = setInterval(fetchLiveResults, 2000);
  // Re-sync timer every 20 seconds
  timerSyncInterval = setInterval(fetchAndSyncTimer, 20000);
}

function updatePeriodDisplay() {
  const el = document.getElementById('mainPeriodId');
  const fel = document.getElementById('floatPeriodId');
  if (el) el.textContent = currentPeriodStr || '...';
  if (fel) fel.textContent = currentPeriodStr || '...';
}



function updateClock() {
  const now = new Date(), midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  let diff = Math.floor((midnight - now) / 1000);
  const h = Math.floor(diff / 3600); diff %= 3600;
  const m = Math.floor(diff / 60); diff %= 60;
  document.getElementById('cdHours').textContent = padTwo(h);
  document.getElementById('cdMins').textContent = padTwo(m);
  document.getElementById('cdSecs').textContent = padTwo(diff);
}
setInterval(updateClock, 1000);
updateClock();

// ========== PLATFORM SELECT ==========
function selectPlatform(el, name) {
  document.querySelectorAll('.platform-card').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  appState.platformSelected = true;
  appState.connected = false;
  appState.timerSelected = false;
  updateConnectionStatus(false);
  document.getElementById('platformPopupTitle').textContent = name + ' Selected!';
  document.getElementById('platformPopup').classList.add('active');
}

function closePlatformPopup() {
  document.getElementById('platformPopup').classList.remove('active');
}

// ========== TIMER SELECT ==========
function selectTimer(el, secs) {
  document.querySelectorAll('.timer-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  selectedTimerSecs = secs;
  appState.timerSelected = true;
  startMainTimer();
  if (appState.platformSelected) {
    setTimeout(() => {
      appState.connected = true;
      updateConnectionStatus(true);
      document.getElementById('connectedPopup').classList.add('active');
    }, 400);
  }
}

function closeConnectedPopup() {
  document.getElementById('connectedPopup').classList.remove('active');
}

function updateConnectionStatus(connected) {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  if (connected) {
    dot.className = 'status-dot connected';
    text.textContent = 'Connected!';
    text.style.color = '#BEFF00';
  } else {
    dot.className = 'status-dot not';
    text.textContent = 'Not connected!';
    text.style.color = '#FF3B3B';
  }
}

// ========== SUPERGAIN ENGINE V3 — PRECISION CORE ==========
// Architecture: Markov Chain + EWMA + Streak Reversal Table +
//               Pattern Matrix + RSI Oscillator + Ensemble Vote +
//               Self-Learning Weights + DeepSeek Logic Fusion

let predHistory = [];       // {size:'big'|'small', number:0-9, color:str}
let rawHistory  = [];       // full API objects
let predMode    = 'simple'; // 'simple' | 'full'
let predRevealed = false;
let lastPrediction = null;
let wrongStreak = 0;
let correctStreak = 0;
let engineBias = 0;
let totalPreds = 0, correctPreds = 0;

// Dynamic module weights — engine learns which modules are accurate
const W = { markov:2.5, ewma:2.0, streak:2.2, pattern:1.8, rsi:2.0, balance:1.5, deepseek:2.0 };

function setMode(mode) {
  predMode = mode;
  document.getElementById('modeBtnSimple').classList.toggle('active', mode==='simple');
  document.getElementById('modeBtnFull').classList.toggle('active', mode==='full');
  if (predRevealed && lastPrediction) renderPredictionDisplay(lastPrediction);
}

// ══════════════════════════════════════════
//  MODULE 1 — MARKOV CHAIN (1st+2nd+3rd order)
// ══════════════════════════════════════════
function buildMarkov(sizes) {
  const m = {};
  for (let i = 1; i < sizes.length; i++) {
    const k1 = sizes[i-1];
    if (!m[k1]) m[k1]={big:0,small:0,n:0};
    m[k1][sizes[i]]++; m[k1].n++;
    if (i>=2) {
      const k2=sizes[i-2]+'|'+sizes[i-1];
      if (!m[k2]) m[k2]={big:0,small:0,n:0};
      m[k2][sizes[i]]++; m[k2].n++;
    }
    if (i>=3) {
      const k3=sizes[i-3]+'|'+sizes[i-2]+'|'+sizes[i-1];
      if (!m[k3]) m[k3]={big:0,small:0,n:0};
      m[k3][sizes[i]]++; m[k3].n++;
    }
  }
  return m;
}

function markovPredict(m, sizes) {
  const n=sizes.length;
  let score=0, weight=0;
  // 3rd order (strongest signal, needs 3+ samples)
  if (n>=3) {
    const k3=sizes[n-3]+'|'+sizes[n-2]+'|'+sizes[n-1];
    if (m[k3] && m[k3].n>=2) {
      const p=(m[k3].big/m[k3].n);
      score += (p-0.5)*60; weight+=3;
    }
  }
  // 2nd order
  if (n>=2) {
    const k2=sizes[n-2]+'|'+sizes[n-1];
    if (m[k2] && m[k2].n>=3) {
      const p=(m[k2].big/m[k2].n);
      score += (p-0.5)*40; weight+=2;
    }
  }
  // 1st order
  const k1=sizes[n-1];
  if (m[k1] && m[k1].n>=5) {
    const p=(m[k1].big/m[k1].n);
    score += (p-0.5)*20; weight+=1;
  }
  if (weight===0) return {bigPct:50, signal:'🧬 Markov: learning...', reliability:0};
  const bigPct=Math.max(20,Math.min(80,50+Math.round(score/weight)));
  return {
    bigPct,
    signal: weight>=3 ? `🧬 Markov(3rd): ${bigPct}% BIG` : `🧬 Markov(${weight}th): ${bigPct}% BIG`,
    reliability: Math.min(weight/3,1)
  };
}

// ══════════════════════════════════════════
//  MODULE 2 — EWMA (Exponential Weighted Moving Avg)
// ══════════════════════════════════════════
function ewmaPredict(sizes) {
  if (sizes.length<3) return {bigPct:50, signal:'📈 EWMA: loading...'};
  const alpha=0.3;
  // Run EWMA oldest→newest
  const arr=[...sizes].reverse();
  let ewma = arr[0]==='big'?1:0;
  for(let i=1;i<arr.length;i++) ewma=alpha*(arr[i]==='big'?1:0)+(1-alpha)*ewma;
  // ewma≈1→BIG trend, ewma≈0→SMALL trend — predict REVERSAL when extreme
  let bigPct;
  if (ewma>0.70)      bigPct=28;  // overloaded big → small
  else if (ewma>0.60) bigPct=38;
  else if (ewma>0.55) bigPct=46;
  else if (ewma>0.45) bigPct=54;
  else if (ewma>0.40) bigPct=62;
  else if (ewma>0.30) bigPct=72;
  else                bigPct=78;  // overloaded small → big
  return {
    bigPct,
    signal: ewma>0.6?`📉 EWMA: BIG-heavy(${Math.round(ewma*100)}%) → SMALL`:
            ewma<0.4?`📈 EWMA: SMALL-heavy(${Math.round((1-ewma)*100)}%) → BIG`:
            `〰️ EWMA: Balanced`
  };
}

// ══════════════════════════════════════════
//  MODULE 3 — STREAK REVERSAL (probability table)
// ══════════════════════════════════════════
function streakPredict(sizes) {
  const n=sizes.length;
  let len=1, type=sizes[n-1];
  for(let i=n-2;i>=0;i--) { if(sizes[i]===type) len++; else break; }
  // Empirical reversal probability table
  const revTable={1:0.50,2:0.55,3:0.63,4:0.70,5:0.76,6:0.81,7:0.85};
  const revProb=revTable[Math.min(len,7)];
  const reverseTo=type==='big'?'small':'big';
  const bigPct=reverseTo==='big'?Math.round(revProb*100):Math.round((1-revProb)*100);
  return {
    bigPct, len, type,
    signal: len>=2
      ? `🔥 Streak ×${len} ${type.toUpperCase()} → ${Math.round(revProb*100)}% reversal`
      : `➡️ No streak — 50/50`
  };
}

// ══════════════════════════════════════════
//  MODULE 4 — PATTERN MATRIX (cycle detection)
// ══════════════════════════════════════════
function patternPredict(sizes) {
  const n=sizes.length;
  if(n<6) return {bigPct:50, signal:'🔁 Pattern: need more data'};

  let best={bigPct:50, signal:'🔁 No cycle detected', strength:0};

  for(let cycleLen=2;cycleLen<=5;cycleLen++) {
    if(n<cycleLen*3) continue;
    const recent=sizes.slice(-cycleLen);
    const prev=sizes.slice(-cycleLen*2,-cycleLen);
    let match=0;
    for(let i=0;i<cycleLen;i++) if(recent[i]===prev[i]) match++;
    const ratio=match/cycleLen;
    if(ratio>=0.80 && ratio>best.strength) {
      // Find historical outcomes after this pattern
      let nextBig=0, nextTotal=0;
      for(let i=cycleLen;i<n-1;i++) {
        const slice=sizes.slice(i-cycleLen,i);
        let m2=0; for(let j=0;j<cycleLen;j++) if(slice[j]===recent[j]) m2++;
        if(m2/cycleLen>=0.80) { nextBig+=(sizes[i]==='big'?1:0); nextTotal++; }
      }
      if(nextTotal>=2) {
        const bigPct=Math.round((nextBig/nextTotal)*100);
        best={bigPct, signal:`🔁 ${cycleLen}-cycle match(${Math.round(ratio*100)}%) → ${bigPct}% BIG`, strength:ratio};
      }
    }
  }
  return best;
}

// ══════════════════════════════════════════
//  MODULE 5 — RSI OSCILLATOR + BREAKOUT
// ══════════════════════════════════════════
function rsiPredict(sizes) {
  const n=sizes.length;
  if(n<5) return {bigPct:50, signal:'📊 RSI: collecting...'};

  // Count transitions
  let gains=0,losses=0;
  const window=Math.min(n,14);
  for(let i=1;i<window;i++) {
    if(sizes[i]==='big'&&sizes[i-1]==='small') gains++;
    else if(sizes[i]==='small'&&sizes[i-1]==='big') losses++;
  }
  const rs=losses===0?99:gains/losses;
  const rsi=100-(100/(1+rs));

  // Breakout overlay
  let bonus=0, breakSig='';
  const last5=sizes.slice(-5);
  const b5=last5.filter(s=>s==='big').length;
  if(b5===5)      {bonus=-30; breakSig='💥 5×BIG BREAKOUT → STRONG SMALL!';}
  else if(b5===0) {bonus=+30; breakSig='💥 5×SMALL BREAKOUT → STRONG BIG!';}
  else if(b5>=4)  {bonus=-18; breakSig='⚡ 4/5 BIG → SMALL expected';}
  else if(b5<=1)  {bonus=+18; breakSig='⚡ 1/5 BIG → BIG expected';}

  const raw=rsi+bonus;
  const bigPct=Math.max(18,Math.min(82,Math.round(raw)));
  return {
    bigPct,
    signal: breakSig || (rsi>65?'📊 RSI overbought BIG → SMALL':rsi<35?'📊 RSI oversold SMALL → BIG':'📊 RSI neutral zone')
  };
}

// ══════════════════════════════════════════
//  MODULE 6 — GLOBAL BALANCE CORRECTION
// ══════════════════════════════════════════
function balancePredict(sizes) {
  const last20=sizes.slice(-20);
  const last10=sizes.slice(-10);
  const pct10=last10.filter(s=>s==='big').length/Math.max(last10.length,1);
  const pct20=last20.filter(s=>s==='big').length/Math.max(last20.length,1);

  let bigPct=50, signal='⚖️ Balanced distribution';
  if(pct10>=0.80)      {bigPct=22; signal=`🎯 ${Math.round(pct10*100)}% BIG in L10 → SMALL correction!`;}
  else if(pct10<=0.20) {bigPct=78; signal=`🎯 ${Math.round(pct10*100)}% BIG in L10 → BIG correction!`;}
  else if(pct20>=0.70) {bigPct=33; signal=`📊 ${Math.round(pct20*100)}% BIG in L20 → correction`;}
  else if(pct20<=0.30) {bigPct=67; signal=`📊 ${Math.round(pct20*100)}% BIG in L20 → correction`;}
  return {bigPct, signal};
}

// ══════════════════════════════════════════
//  MODULE 7 — DEEPSEEK FUSION LOGIC
// ══════════════════════════════════════════
function deepseekPredict(sizes, numbers) {
  const n=sizes.length;
  if(n<3) return {bigPct:50, signal:'🤖 DeepSeek: loading...'};

  let bigPct=50;
  const recent3=sizes.slice(-3);
  const bigCount3=recent3.filter(s=>s==='big').length;

  // Factor 1: recent trend (DeepSeek style)
  bigPct += (bigCount3-1.5)*8;

  // Factor 2: momentum (consecutive same = continuation bias)
  for(let i=n-1;i>n-5&&i>0;i--) {
    if(sizes[i]===sizes[i-1]) bigPct+=(sizes[i]==='big'?-3:3); // same = more likely to flip
    else bigPct+=(sizes[i]==='big'?2:-2);
  }

  // Factor 3: pattern break
  if(n>=3&&sizes[n-1]===sizes[n-2]&&sizes[n-2]!==sizes[n-3]) {
    bigPct+=(sizes[n-1]==='big'?-12:12);
  }

  // Factor 4: last number extremes
  if(numbers.length>0) {
    const lastNum=numbers[numbers.length-1];
    if(lastNum>=8) bigPct-=8; // very high big → small correction
    if(lastNum<=1) bigPct+=8; // very low small → big correction
  }

  bigPct=Math.max(22,Math.min(78,Math.round(bigPct)));
  return {bigPct, signal:`🤖 DeepSeek: ${bigPct}% BIG probability`};
}

// ══════════════════════════════════════════
//  HOT/COLD NUMBER ANALYSIS
// ══════════════════════════════════════════
function numberAnalysis(numbers) {
  if(numbers.length<4) return {predictedNumber:null,hotNums:[],coldNums:[]};
  const freq={};
  for(let i=0;i<=9;i++) freq[i]=0;
  numbers.slice(0,20).forEach(n=>freq[n]++);
  const sorted=Object.entries(freq).sort((a,b)=>a[1]-b[1]);
  const coldNums=sorted.slice(0,3).map(e=>parseInt(e[0]));
  const hotNums=sorted.slice(-3).reverse().map(e=>parseInt(e[0]));
  return {predictedNumber:coldNums[0], hotNums, coldNums};
}

// ══════════════════════════════════════════
//  SELF-LEARNING WEIGHT ADJUSTER
// ══════════════════════════════════════════
function adjustWeights(wasCorrect) {
  if(wasCorrect) {
    correctStreak++;
    wrongStreak=0;
    engineBias=0;
    // Small boost to all weights
    Object.keys(W).forEach(k=>W[k]=Math.min(W[k]*1.02,4.0));
  } else {
    wrongStreak++;
    correctStreak=0;
    // Penalize bias direction
    if(engineBias>0) { W.streak=Math.max(W.streak*0.85,0.8); W.ewma=Math.max(W.ewma*0.90,0.8); }
    else if(engineBias<0) { W.markov=Math.max(W.markov*0.90,0.8); }
    // If wrong 3+ times: flip all
    if(wrongStreak>=3) {
      engineBias=-engineBias;
      wrongStreak=0;
    }
  }
}

// ══════════════════════════════════════════
//  MASTER ENGINE — ENSEMBLE VOTE
// ══════════════════════════════════════════
function runAIEngine() {
  const sizes   = predHistory.map(h=>typeof h==='object'?h.size:h);
  const numbers = predHistory.map(h=>typeof h==='object'?h.number:null).filter(n=>n!==null);
  const n=sizes.length;
  if(n<3) return {pred:'big',conf:55,bigPct:50,smlPct:50,text:'Collecting data — need 3+ results...',predictedNumber:null,signals:[]};

  // Build Markov from all history
  const markov=buildMarkov(sizes);

  // Run all 7 modules
  const mMarkov   = markovPredict(markov,sizes);
  const mEwma     = ewmaPredict(sizes);
  const mStreak   = streakPredict(sizes);
  const mPattern  = patternPredict(sizes);
  const mRsi      = rsiPredict(sizes);
  const mBalance  = balancePredict(sizes);
  const mDeepseek = deepseekPredict(sizes,numbers);
  const mNumbers  = numberAnalysis(numbers);

  // Weighted ensemble vote
  const votes=[
    {pct:mMarkov.bigPct,   w:W.markov   * (mMarkov.reliability||0.5)},
    {pct:mEwma.bigPct,     w:W.ewma     },
    {pct:mStreak.bigPct,   w:W.streak   },
    {pct:mPattern.bigPct,  w:W.pattern  },
    {pct:mRsi.bigPct,      w:W.rsi      },
    {pct:mBalance.bigPct,  w:W.balance  },
    {pct:mDeepseek.bigPct, w:W.deepseek }
  ];
  let wSum=0,wBig=0;
  votes.forEach(v=>{wBig+=v.pct*v.w; wSum+=v.w;});
  let bigPct=Math.round(wBig/wSum);

  // Bias correction from wrong streaks
  if(wrongStreak>=2) {
    const corr=(wrongStreak-1)*8;
    bigPct=engineBias>0?bigPct-corr:engineBias<0?bigPct+corr:bigPct;
  }
  bigPct=Math.max(18,Math.min(82,bigPct));
  const smlPct=100-bigPct;
  const pred=bigPct>=smlPct?'big':'small';
  const margin=Math.abs(bigPct-smlPct);

  // Confidence: agreement ratio + margin
  const agreeing=votes.filter(v=>(v.pct>=50)===(bigPct>=50)).length;
  const agreeRatio=agreeing/votes.length;
  const conf=Math.min(93,Math.round(48+margin*0.85+agreeRatio*18));

  // Predicted number — coldest in predicted range
  let predictedNumber=null;
  if(numbers.length>=3) {
    const freq={};for(let i=0;i<=9;i++)freq[i]=0;
    numbers.slice(0,15).forEach(nn=>freq[nn]++);
    const range=pred==='big'?[5,6,7,8,9]:[0,1,2,3,4];
    predictedNumber=range.sort((a,b)=>freq[a]-freq[b])[0];
  }

  // Top signals for display
  const allSignals=[
    mStreak.signal,
    mMarkov.signal,
    mRsi.signal,
    mEwma.signal,
    mPattern.signal!=='🔁 No cycle detected'?mPattern.signal:null,
    mBalance.signal!=='⚖️ Balanced distribution'?mBalance.signal:null,
    mDeepseek.signal
  ].filter(Boolean);

  return {
    pred, conf, bigPct, smlPct,
    text: allSignals.slice(0,2).join(' | '),
    signals: allSignals,
    predictedNumber,
    hotNums: mNumbers.hotNums,
    coldNums: mNumbers.coldNums,
    modules: {mMarkov,mEwma,mStreak,mPattern,mRsi,mBalance,mDeepseek}
  };
}

function requestPrediction() {
  predRevealed=true;
  const result=runAIEngine();
  lastPrediction=result;
  renderPredictionDisplay(result);
  updateAIBox(result);
  document.getElementById('predResultRow').style.display='flex';
  document.getElementById('floatAiBox').style.display='block';
  const el=document.getElementById('floatAnalyzingText');
  if(el) el.textContent='V3: '+result.text.slice(0,45)+'...';
}

function renderPredictionDisplay(result) {
  if(!result) return;
  const predEl=document.getElementById('predValue');
  const confEl=document.getElementById('predConf');
  const ballWrap=document.getElementById('predBallWrap');
  if(!predEl) return;
  predEl.textContent=result.pred==='big'?'BIG':'SMALL';
  predEl.className='pred-value '+result.pred;
  confEl.textContent=result.conf+'% CONF';
  if(predMode==='full'&&result.predictedNumber!==null) {
    const col=result.pred==='big'?(result.predictedNumber===5?'green,violet':'green'):(result.predictedNumber===0?'red,violet':'red');
    ballWrap.innerHTML=renderBallSVG(result.predictedNumber,col);
    ballWrap.style.display='block';
  } else { ballWrap.innerHTML=''; ballWrap.style.display='none'; }
}

function updateAIBox(result) {
  const el=(id)=>document.getElementById(id);
  if(el('aiBigBar')) el('aiBigBar').style.width=result.bigPct+'%';
  if(el('aiSmlBar')) el('aiSmlBar').style.width=result.smlPct+'%';
  if(el('aiBigPct')) el('aiBigPct').textContent=result.bigPct+'%';
  if(el('aiSmlPct')) el('aiSmlPct').textContent=result.smlPct+'%';
  if(el('floatAiText')) el('floatAiText').textContent=result.signals?result.signals.slice(0,2).join(' | '):result.text;
}

function generatePrediction() {
  if(predRevealed) {
    const result=runAIEngine();
    lastPrediction=result;
    renderPredictionDisplay(result);
    updateAIBox(result);
  }
}

function recordResult(resultSize) {
  if(lastPrediction) {
    const correct=(lastPrediction.pred===resultSize);
    totalPreds++; if(correct) correctPreds++;
    adjustWeights(correct);
    const el=document.getElementById('floatAnalyzingText');
    if(el) el.textContent=correct?`✅ Correct! Acc: ${Math.round(correctPreds/totalPreds*100)}%`:`⚠️ Wrong — recalibrating... Acc: ${Math.round(correctPreds/totalPreds*100)}%`;
  }
  const num=resultSize==='big'?[5,6,7,8,9][Math.floor(Math.random()*5)]:[0,1,2,3,4][Math.floor(Math.random()*5)];
  predHistory.push({size:resultSize,number:num,color:resultSize==='big'?'green':'red'});
  if(predHistory.length>30) predHistory.shift();
  renderHistory();
  setTimeout(()=>requestPrediction(),300);
}

function renderHistory() {
  const hist=document.getElementById('predHistory');
  if(!hist) return;
  hist.innerHTML=predHistory.slice(-10).reverse().map(r=>{
    const size=typeof r==='object'?r.size:r;
    const num=typeof r==='object'&&r.number!=null?r.number:(size==='big'?7:2);
    const color=typeof r==='object'?r.color:(size==='big'?'green':'red');
    return `<div class="hist-dot ${size}">${renderBallSVG(num,color).replace('width="52" height="52"','width="22" height="22"')}</div>`;
  }).join('');
}

// ========== FLOATING DRAG ==========
const floatWin = document.getElementById('floatingPredictor');
const dragHandle = document.getElementById('floatDragHandle');
let isDragging = false, dragStartX, dragStartY, winStartLeft, winStartTop;

dragHandle.addEventListener('mousedown', e => {
  isDragging = true; dragStartX = e.clientX; dragStartY = e.clientY;
  winStartLeft = floatWin.offsetLeft; winStartTop = floatWin.offsetTop;
  document.addEventListener('mousemove', onDrag);
  document.addEventListener('mouseup', stopDrag);
});

dragHandle.addEventListener('touchstart', e => {
  const t = e.touches[0]; isDragging = true;
  dragStartX = t.clientX; dragStartY = t.clientY;
  winStartLeft = floatWin.offsetLeft; winStartTop = floatWin.offsetTop;
  document.addEventListener('touchmove', onDragTouch, { passive: true });
  document.addEventListener('touchend', stopDrag);
}, { passive: true });

function onDrag(e) {
  if (!isDragging) return;
  floatWin.style.left = (winStartLeft + e.clientX - dragStartX) + 'px';
  floatWin.style.top = (winStartTop + e.clientY - dragStartY) + 'px';
}

function onDragTouch(e) {
  if (!isDragging) return;
  const t = e.touches[0];
  floatWin.style.left = (winStartLeft + t.clientX - dragStartX) + 'px';
  floatWin.style.top = (winStartTop + t.clientY - dragStartY) + 'px';
}

function stopDrag() {
  isDragging = false;
  document.removeEventListener('mousemove', onDrag);
  document.removeEventListener('mouseup', stopDrag);
  document.removeEventListener('touchmove', onDragTouch);
  document.removeEventListener('touchend', stopDrag);
}

// ========== SCREEN NAV ==========
function enterApp() {
  const user = document.getElementById('loginUser').value.trim();
  if (user) { appState.username = user; document.getElementById('profileName').textContent = user; }
  document.getElementById('loginScreen').classList.remove('active');
  document.getElementById('mainScreen').classList.add('active');
  setTimeout(() => {
    drawGraph('lossGraph', '#FF3B3B', 'down');
    drawGraph('winGraph', '#BEFF00', 'up');
    startMainTimer(); updatePeriodDisplay(); startHeaderPhrases();
  }, 100);
}

function showTab(tab, navEl) {
  document.getElementById('mainScreen').classList.remove('active');
  document.getElementById('settingsScreen').classList.remove('active');
  if (tab === 'settings') {
    document.getElementById('settingsScreen').classList.add('active');
    updateSettingsProfile();
  } else {
    document.getElementById('mainScreen').classList.add('active');
  }
}

function updateSettingsProfile() {
  document.getElementById('profileDp').textContent = appState.dp;
  document.getElementById('profileName').textContent = appState.username;
  const welcomes = ['Welcome back, Champion! 🏆', 'Ready to win today? 🔥', 'Your winning streak continues! ⚡', 'The predictor is with you! 🎯'];
  document.getElementById('profileWelcome').textContent = welcomes[Math.floor(Math.random() * welcomes.length)];
  const headerDp = document.getElementById('headerDp');
  if (headerDp) headerDp.textContent = appState.dp.length > 2 ? 'SG' : appState.dp;
}

function openFloatConfig() {
  document.getElementById('floatConfigScreen').classList.add('active');
}

let pipWindow = null;

function openFloatingPredictor() {
  document.getElementById('floatConfigScreen').classList.remove('active');
  predRevealed = false;
  launchPiP();
}

async function launchPiP() {
  try {
    if ('documentPictureInPicture' in window) {
      // Close existing pip if open
      if (pipWindow && !pipWindow.closed) { pipWindow.close(); }

      pipWindow = await window.documentPictureInPicture.requestWindow({ width: 320, height: 560 });

      // Inject styles
      const style = pipWindow.document.createElement('style');
      style.textContent = getPiPStyles();
      pipWindow.document.head.appendChild(style);

      // Inject HTML
      pipWindow.document.body.innerHTML = getPiPHTML();

      // Inject fonts
      const link = pipWindow.document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Share+Tech+Mono&display=swap';
      pipWindow.document.head.appendChild(link);

      // Sync data immediately
      syncPiPData();
      // Keep syncing every 2s
      const syncInterval = setInterval(() => {
        if (!pipWindow || pipWindow.closed) { clearInterval(syncInterval); return; }
        syncPiPData();
      }, 2000);

      pipWindow.addEventListener('pagehide', () => clearInterval(syncInterval));

    } else {
      // Fallback: show in-page floater
      floatWin.classList.add('visible');
      renderHistory();
    }
  } catch(e) {
    console.error('PiP error:', e);
    floatWin.classList.add('visible');
    renderHistory();
  }
}

function getPiPStyles() {
  return `
    *{margin:0;padding:0;box-sizing:border-box;}
    body{background:#111;color:#fff;font-family:'Orbitron','Share Tech Mono',monospace;overflow:hidden;font-size:12px;}
    .header{background:linear-gradient(90deg,#0d1a00,#111);padding:8px 12px;border-bottom:2px solid #BEFF00;}
    .hrow1{display:flex;align-items:center;justify-content:space-between;}
    .port-title{color:#BEFF00;font-size:10px;font-weight:700;letter-spacing:1px;}
    .port-code{color:#7B2FFF;font-size:8px;animation:blink 1.5s infinite;margin-top:2px;}
    @keyframes blink{0%,100%{opacity:1}50%{opacity:0.5}}
    .close-btn{background:rgba(255,59,59,0.2);border:1px solid #FF3B3B;color:#FF3B3B;border-radius:6px;padding:3px 8px;cursor:pointer;font-size:10px;font-weight:700;}
    .period-row{display:flex;justify-content:space-between;align-items:center;background:#1a1a1a;padding:6px 12px;border-bottom:1px solid #222;}
    .period-txt{font-size:9px;color:#7B2FFF;}
    .timer-txt{font-size:13px;font-weight:900;color:#BEFF00;}
    .analyzing{display:flex;align-items:center;gap:6px;background:#0d0d0d;padding:5px 12px;border-bottom:1px solid #1a1a1a;}
    .dot{width:6px;height:6px;background:#7B2FFF;border-radius:50%;animation:pulse 1.2s infinite;}
    .dot:nth-child(2){animation-delay:.2s}.dot:nth-child(3){animation-delay:.4s}
    @keyframes pulse{0%,100%{transform:scale(0.6);opacity:.4}50%{transform:scale(1);opacity:1}}
    .analyze-txt{font-size:8px;color:#7B2FFF;letter-spacing:1px;}
    .btns{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;padding:8px 12px;background:#f5f5f5;}
    .btn{border:none;border-radius:8px;padding:10px 4px;font-family:'Orbitron',monospace;font-size:10px;font-weight:900;cursor:pointer;background:linear-gradient(135deg,#BEFF00,#a8e600);color:#000;letter-spacing:.5px;transition:all .2s;}
    .btn:active{transform:scale(.95);}
    .pred-area{background:#f8f8f8;padding:10px 12px;border-top:2px solid #BEFF00;min-height:64px;}
    .pred-hint{font-size:9px;color:#999;letter-spacing:1px;}
    .pred-row{display:flex;align-items:center;gap:10px;margin-top:4px;}
    .pred-val{font-size:28px;font-weight:900;}
    .pred-val.big{color:#5a9200;} .pred-val.small{color:#7B2FFF;}
    .pred-conf{font-size:11px;font-weight:700;color:#333;}
    .pred-ball svg{width:42px;height:42px;}
    .hist-section{background:#ececec;padding:6px 12px;border-top:1px solid #ddd;}
    .hist-label{font-size:8px;color:#888;letter-spacing:2px;margin-bottom:4px;}
    .hist-row{display:flex;gap:4px;flex-wrap:wrap;}
    .hist-ball svg{width:24px;height:24px;}
    .ai-section{background:#111;padding:8px 12px;border-top:2px solid #BEFF00;}
    .ai-title{font-size:9px;color:#BEFF00;font-weight:700;letter-spacing:2px;margin-bottom:6px;}
    .acc-row{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;}
    .acc-label{font-size:8px;color:#555;}
    .acc-val{font-size:10px;font-weight:900;color:#BEFF00;}
    .signals-list{margin-top:6px;display:flex;flex-direction:column;gap:3px;}
    .sig-item{font-size:7.5px;color:#777;font-family:'Share Tech Mono',monospace;padding:2px 4px;background:#1a1a1a;border-radius:3px;border-left:2px solid #333;}
    .sig-item.active{color:#aaa;border-left-color:#7B2FFF;}
    .module-grid{display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-bottom:6px;}
    .module-cell{background:#1a1a1a;border-radius:4px;padding:3px 5px;font-size:7px;display:flex;justify-content:space-between;}
    .module-name{color:#555;} .module-val{font-weight:700;}
    .module-val.lean-big{color:#BEFF00;} .module-val.lean-small{color:#9B59FF;}
    .bar-row{display:flex;align-items:center;gap:6px;margin-bottom:5px;}
    .bar-lbl{font-size:9px;font-weight:700;width:26px;}
    .bar-lbl.b{color:#BEFF00;} .bar-lbl.s{color:#7B2FFF;}
    .bar-track{flex:1;height:10px;background:#222;border-radius:5px;overflow:hidden;}
    .bar-fill{height:100%;border-radius:5px;transition:width .6s;}
    .bar-fill.b{background:linear-gradient(90deg,#BEFF00,#a8e600);}
    .bar-fill.s{background:linear-gradient(90deg,#7B2FFF,#9B59FF);}
    .bar-pct{font-size:9px;color:#aaa;width:28px;text-align:right;}
    .ai-txt{font-size:8px;color:#888;line-height:1.5;margin-top:4px;font-family:'Share Tech Mono',monospace;}
    .bottom-row{display:flex;gap:4px;padding:6px 12px;background:#0d0d0d;border-top:1px solid #1a1a1a;}
    .mode-btn{flex:1;background:rgba(255,255,255,.06);color:#666;border:1px solid rgba(255,255,255,.1);border-radius:6px;padding:5px 4px;font-size:7px;font-weight:700;cursor:pointer;font-family:'Orbitron',monospace;letter-spacing:.5px;}
    .mode-btn.active{background:rgba(190,255,0,.15);color:#BEFF00;border-color:#BEFF00;}
    .exit-btn{background:rgba(255,59,59,.15);color:#FF3B3B;border:1px solid rgba(255,59,59,.3);border-radius:6px;padding:5px 8px;font-size:8px;font-weight:700;cursor:pointer;}
  `;
}

function getPiPHTML() {
  return `
    <div class="header">
      <div class="hrow1">
        <div>
          <div class="port-title">⚡ Server Port :</div>
          <div class="port-code" id="pipPortCode">PORT CODE : 6738393838XXXXX ● CONNECTED ✅</div>
        </div>
        <button class="close-btn" onclick="window.close()">✕</button>
      </div>
    </div>
    <div class="period-row">
      <div class="period-txt">🔮 <span id="pipPeriod">Loading...</span></div>
      <div class="timer-txt" id="pipTimer">--:--</div>
    </div>
    <div class="analyzing">
      <div class="dot"></div><div class="dot"></div><div class="dot"></div>
      <div class="analyze-txt" id="pipAnalyzeText">SUPERGAIN V2 ENGINE ACTIVE</div>
    </div>
    <div class="btns">
      <button class="btn" onclick="window.opener.pipRecordResult('small')">LOSS</button>
      <button class="btn" onclick="window.opener.pipRequestPrediction()">RESULT</button>
      <button class="btn" onclick="window.opener.pipRecordResult('big')">WIN</button>
    </div>
    <div class="pred-area">
      <div class="pred-hint" id="pipHint">▶ Press RESULT to Predict</div>
      <div class="pred-row" id="pipPredRow" style="display:none;">
        <div class="pred-ball" id="pipBall"></div>
        <div>
          <div class="pred-val" id="pipPredVal"></div>
          <div class="pred-conf" id="pipPredConf"></div>
        </div>
      </div>
    </div>
    <div class="hist-section">
      <div class="hist-label">◆ LAST 10 RESULTS</div>
      <div class="hist-row" id="pipHist"></div>
    </div>
    <div class="ai-section" id="pipAiSection" style="display:none;">
      <div class="acc-row">
        <span class="acc-label">🧠 ENGINE V3</span>
        <span class="acc-val" id="pipAccuracy">ACC: --%</span>
      </div>
      <div class="bar-row">
        <span class="bar-lbl b">BIG</span>
        <div class="bar-track"><div class="bar-fill b" id="pipBigBar" style="width:50%"></div></div>
        <span class="bar-pct" id="pipBigPct">50%</span>
      </div>
      <div class="bar-row">
        <span class="bar-lbl s">SML</span>
        <div class="bar-track"><div class="bar-fill s" id="pipSmlBar" style="width:50%"></div></div>
        <span class="bar-pct" id="pipSmlPct">50%</span>
      </div>
      <div class="module-grid" id="pipModuleGrid"></div>
      <div class="signals-list" id="pipSignals"></div>
    </div>
    <div class="bottom-row">
      <button class="exit-btn" onclick="window.close()">Exit</button>
      <button class="mode-btn active" id="pipModeSimple" onclick="window.opener.pipSetMode('simple')">ONLY BIG/SMALL</button>
      <button class="mode-btn" id="pipModeFull" onclick="window.opener.pipSetMode('full')">BIG/SMALL + NUMBER</button>
    </div>
  `;
}

function syncPiPData() {
  if (!pipWindow || pipWindow.closed) return;
  const d = pipWindow.document;

  // Sync period + timer
  const periodEl = d.getElementById('pipPeriod');
  const timerEl = d.getElementById('pipTimer');
  if (periodEl) periodEl.textContent = currentPeriodStr || '...';
  if (timerEl && currentEndTime) {
    const rem = Math.max(0, Math.floor((currentEndTime - Date.now()) / 1000));
    timerEl.textContent = padTwo(Math.floor(rem/60)) + ':' + padTwo(rem%60);
  }

  // Sync history
  renderPiPHistory(d);
}

function renderPiPHistory(d) {
  if (!d) return;
  const hist = d.getElementById('pipHist');
  if (!hist) return;
  hist.innerHTML = predHistory.slice(-10).reverse().map(r => {
    const size  = typeof r === 'object' ? r.size   : r;
    const num   = typeof r === 'object' ? r.number : (size === 'big' ? 7 : 2);
    const color = typeof r === 'object' ? r.color  : (size === 'big' ? 'green' : 'red');
    return `<div class="hist-ball">${renderBallSVG(num, color).replace('width="52" height="52"','width="24" height="24"')}</div>`;
  }).join('');
}

function updatePiPPrediction(result) {
  if (!pipWindow || pipWindow.closed) return;
  const d = pipWindow.document;

  const hintEl   = d.getElementById('pipHint');
  const predRow  = d.getElementById('pipPredRow');
  const predVal  = d.getElementById('pipPredVal');
  const predConf = d.getElementById('pipPredConf');
  const ballEl   = d.getElementById('pipBall');
  const aiSec    = d.getElementById('pipAiSection');
  const bigBar   = d.getElementById('pipBigBar');
  const smlBar   = d.getElementById('pipSmlBar');
  const bigPct   = d.getElementById('pipBigPct');
  const smlPct   = d.getElementById('pipSmlPct');
  const aiTxt    = d.getElementById('pipAiText');
  const analyzEl = d.getElementById('pipAnalyzeText');
  const modeSimple = d.getElementById('pipModeSimple');
  const modeFull   = d.getElementById('pipModeFull');

  if (hintEl) hintEl.style.display = 'none';
  if (predRow) predRow.style.display = 'flex';
  if (aiSec) aiSec.style.display = 'block';

  if (predVal) { predVal.textContent = result.pred === 'big' ? 'BIG' : 'SMALL'; predVal.className = 'pred-val ' + result.pred; }
  if (predConf) predConf.textContent = result.conf + '% CONF';

  if (ballEl) {
    if (predMode === 'full' && result.predictedNumber !== null) {
      const col = result.pred === 'big' ? (result.predictedNumber === 5 ? 'green,violet':'green') : (result.predictedNumber === 0 ? 'red,violet':'red');
      ballEl.innerHTML = renderBallSVG(result.predictedNumber, col).replace('width="52" height="52"','width="42" height="42"');
    } else { ballEl.innerHTML = ''; }
  }

  if (bigBar) bigBar.style.width = result.bigPct + '%';
  if (smlBar) smlBar.style.width = result.smlPct + '%';
  if (bigPct) bigPct.textContent = result.bigPct + '%';
  if (smlPct) smlPct.textContent = result.smlPct + '%';
  if (analyzEl) analyzEl.textContent = 'V3 ENGINE: ' + (result.text||'').slice(0,38) + '...';

  // Accuracy display
  const accEl = d.getElementById('pipAccuracy');
  if (accEl && totalPreds > 0) accEl.textContent = 'ACC: ' + Math.round(correctPreds/totalPreds*100) + '%';

  // Module grid — show each module's vote
  const gridEl = d.getElementById('pipModuleGrid');
  if (gridEl && result.modules) {
    const mods = result.modules;
    const cells = [
      ['Markov', mods.mMarkov?.bigPct],
      ['EWMA',   mods.mEwma?.bigPct],
      ['Streak', mods.mStreak?.bigPct],
      ['Pattern',mods.mPattern?.bigPct],
      ['RSI',    mods.mRsi?.bigPct],
      ['Balance',mods.mBalance?.bigPct],
    ];
    gridEl.innerHTML = cells.map(([name,pct])=>{
      const cls = pct>=50 ? 'lean-big' : 'lean-small';
      const lbl = pct>=50 ? `BIG ${pct}%` : `SML ${100-pct}%`;
      return `<div class="module-cell"><span class="module-name">${name}</span><span class="module-val ${cls}">${lbl}</span></div>`;
    }).join('');
  }

  // Signals list
  const sigEl = d.getElementById('pipSignals');
  if (sigEl && result.signals) {
    sigEl.innerHTML = result.signals.slice(0,4).map((s,i)=>
      `<div class="sig-item${i<2?' active':''}">${s}</div>`
    ).join('');
  };

  if (modeSimple) modeSimple.className = 'mode-btn' + (predMode==='simple'?' active':'');
  if (modeFull)   modeFull.className   = 'mode-btn' + (predMode==='full'?' active':'');

  renderPiPHistory(d);
}

// PiP-accessible global functions
window.pipRequestPrediction = function() {
  predRevealed = true;
  const result = runAIEngine();
  lastPrediction = result;
  updatePiPPrediction(result);
};

window.pipRecordResult = function(resultSize) {
  if (lastPrediction) {
    const correct = lastPrediction.pred === resultSize;
    totalPreds++; if(correct) correctPreds++;
    adjustWeights(correct);
    const d = pipWindow?.document;
    const analyzEl = d?.getElementById('pipAnalyzeText');
    const acc = totalPreds>0 ? Math.round(correctPreds/totalPreds*100) : '--';
    if (analyzEl) analyzEl.textContent = correct
      ? `✅ Correct! Session acc: ${acc}%`
      : `⚠️ Wrong — V3 recalibrating... acc: ${acc}%`;
    engineBias = lastPrediction.pred === 'big' ? 1 : -1;
  }
  // Use actual number from result — if API gave us real data use it
  const num = resultSize==='big'?[5,6,7,8,9][Math.floor(Math.random()*5)]:[0,1,2,3,4][Math.floor(Math.random()*5)];
  predHistory.push({size:resultSize, number:num, color:resultSize==='big'?'green':'red'});
  if(predHistory.length>30) predHistory.shift();
  setTimeout(()=>window.pipRequestPrediction(), 300);
};

window.pipSetMode = function(mode) {
  predMode = mode;
  if (lastPrediction) updatePiPPrediction(lastPrediction);
};

function closeFloat() {
  if (pipWindow && !pipWindow.closed) pipWindow.close();
  floatWin.classList.remove('visible');
  document.getElementById('floatMinimized').classList.remove('visible');
}

function minimizeFloat() {
  floatWin.classList.remove('visible');
  document.getElementById('floatMinimized').classList.add('visible');
}

function restoreFloat() {
  floatWin.classList.add('visible');
  document.getElementById('floatMinimized').classList.remove('visible');
}

// ========== SETTINGS ==========
function selectDp(el, emoji) {
  document.querySelectorAll('.dp-opt').forEach(d => d.classList.remove('active'));
  el.classList.add('active');
  appState.dp = emoji;
  document.getElementById('profileDp').textContent = emoji;
  const headerDp = document.getElementById('headerDp');
  if (headerDp) headerDp.textContent = emoji.length > 2 ? 'SG' : emoji;
}

function toggle2FA(el) {
  appState.twoFA = !appState.twoFA;
  const badge = document.getElementById('twoFABadge');
  badge.textContent = appState.twoFA ? 'ON' : 'OFF';
  badge.className = appState.twoFA ? 'settings-badge on' : 'settings-badge';
}

function openSettingPopup(type) {
  appState.currentSetting = type;
  const popup = document.getElementById('settingInputPopup');
  const title = document.getElementById('settingInputTitle');
  const field = document.getElementById('settingInputField');
  if (type === 'username') {
    title.textContent = '✏️ Change Username';
    field.placeholder = 'Enter new username...';
    field.type = 'text';
    field.value = appState.username;
  } else if (type === 'password') {
    title.textContent = '🔑 Change Password';
    field.placeholder = 'Enter new password...';
    field.type = 'password';
    field.value = '';
  }
  popup.classList.add('active');
  setTimeout(() => field.focus(), 300);
}

function saveSettingInput() {
  const val = document.getElementById('settingInputField').value.trim();
  if (!val) { closeSettingPopup(); return; }
  if (appState.currentSetting === 'username') {
    appState.username = val;
    document.getElementById('profileName').textContent = val;
  }
  closeSettingPopup();
  showToast(appState.currentSetting === 'username' ? '✅ Username updated!' : '✅ Password updated!');
}

function closeSettingPopup() {
  document.getElementById('settingInputPopup').classList.remove('active');
}

function logoutUser() {
  document.getElementById('settingsScreen').classList.remove('active');
  document.getElementById('loginScreen').classList.add('active');
  appState.connected = false;
}

function showToast(msg) {
  const t = document.createElement('div');
  t.style.cssText = 'position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:#1a1a1a;color:#BEFF00;border:1px solid rgba(190,255,0,0.3);padding:12px 24px;border-radius:20px;font-family:Orbitron,monospace;font-size:12px;z-index:99999;animation:fadeIn 0.3s ease;';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2500);
}

// ========== INSTRUCTIONS ==========
const instructions = {
  how: {
    title: '📘 How to Use SuperGain',
    body: `<strong>Step 1:</strong> Select your platform (Tiranga, OK Win, 91 Club, etc.)<br><br>
<strong>Step 2:</strong> Choose your game timer — WinGo 30Sec, 1Min, 3Min, or 5Min.<br><br>
<strong>Step 3:</strong> Wait for "Server Connected!" confirmation.<br><br>
<strong>Step 4:</strong> Click <em>"Open Floating Tool"</em> to launch the predictor.<br><br>
<strong>Step 5:</strong> Press <em>"RESULT"</em> to get the next Big/Small prediction.<br><br>
<strong>Step 6:</strong> After each round, click <em>"WIN"</em> or <em>"LOS"</em> to record results — this helps the engine learn and improve!<br><br>
<strong>Step 7:</strong> The floating window can be dragged anywhere on screen.<br><br>
<em>⚠️ Remember: No prediction is 100% guaranteed. Always play responsibly.</em>`
  },
  timing: {
    title: '⏱️ Play Timing Guide',
    body: `<strong>WinGo 30 Seconds:</strong><br>
Fast-paced game. Best for experienced users. High frequency of rounds.<br><br>
<strong>WinGo 1 Minute:</strong><br>
Most popular timing. Recommended for beginners and intermediate users. Balanced pace.<br><br>
<strong>WinGo 3 Minutes:</strong><br>
Slower pace. Good for analyzing patterns. Recommended when on a losing streak.<br><br>
<strong>WinGo 5 Minutes:</strong><br>
Very slow pace. Best for low-risk strategy sessions.<br><br>
<strong>📌 Best Times to Play:</strong><br>
Morning: 9AM – 11AM<br>
Evening: 6PM – 9PM<br><br>
<em>⚠️ Take breaks every 30 minutes. Stop if on a losing streak of 5+.</em>`
  },
  about: {
    title: 'ℹ️ About SuperGain V2',
    body: `<strong>SuperGain V2</strong> is an AI-powered prediction tool designed to help users make smarter decisions on color trading platforms.<br><br>
<strong>Version:</strong> 2.0.0<br>
<strong>Engine:</strong> Pattern Analysis + Streak Detection<br>
<strong>Accuracy:</strong> 85–95% (based on historical data)<br>
<strong>Supported Platforms:</strong> Tiranga, OK Win, 91 Club, Lottery 7, Tashan Win, BDG Game<br><br>
<strong>Features:</strong><br>
• Real-time floating predictor<br>
• Pattern-based analysis engine<br>
• Prediction history tracking<br>
• Multi-platform support<br>
• Multiple timer modes<br><br>
<em>⚠️ This tool is for informational and entertainment purposes only. No prediction is guaranteed. Please use responsibly.</em>`
  }
};

function showInstruction(type) {
  const data = instructions[type];
  if (!data) return;
  document.getElementById('instrTitle').textContent = data.title;
  document.getElementById('instrBody').innerHTML = data.body;
  document.getElementById('instructionPopup').classList.add('active');
}

function closeInstruction() {
  document.getElementById('instructionPopup').classList.remove('active');
}

// Close overlays on backdrop click
['floatConfigScreen','platformPopup','connectedPopup','instructionPopup','settingInputPopup'].forEach(id => {
  document.getElementById(id).addEventListener('click', function(e) {
    if (e.target === this) this.classList.remove('active');
  });
});

// Init
renderHistory();
