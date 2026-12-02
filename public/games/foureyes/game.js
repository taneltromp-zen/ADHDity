
// ═══════════════════════════════════════════════════════
//  CAVEMAN VOICE SYNTHESIZER
//  Formant + sawtooth synthesis — no external files needed
// ═══════════════════════════════════════════════════════
const AC = new (window.AudioContext || window.webkitAudioContext)();
let soundEnabled = true;

function unlockAC() { if(AC.state==='suspended') AC.resume(); }

// Shared master gain
const masterGain = AC.createGain();
masterGain.gain.value = 0.35;
masterGain.connect(AC.destination);

function isFullscreenActive() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

function refreshFullscreenButton() {
  const isOn = isFullscreenActive();
  document.querySelectorAll('#fsBtnIn').forEach(btn => {
    btn.textContent = isOn ? '🗗' : '⛶';
    btn.title = isOn ? 'Exit fullscreen' : 'Enter fullscreen';
  });
}

function refreshSoundButton() {
  document.querySelectorAll('#soundBtnIn').forEach(btn => {
    btn.textContent = soundEnabled ? '🔊' : '🔇';
    btn.title = soundEnabled ? 'Sound on' : 'Sound off';
  });
}

function toggleFullscreen() {
  const target = document.getElementById('canvasWrap') || document.documentElement;
  try {
    if (!isFullscreenActive()) {
      if (target.requestFullscreen) target.requestFullscreen();
      else if (target.webkitRequestFullscreen) target.webkitRequestFullscreen();
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
  } catch(e) {}
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  masterGain.gain.value = soundEnabled ? 0.35 : 0;
  refreshSoundButton();
}

// Add subtle reverb for cave feel
function makeCaveReverb() {
  const conv = AC.createConvolver();
  const len  = AC.sampleRate * 0.8;
  const buf  = AC.createBuffer(2, len, AC.sampleRate);
  for(let c=0;c<2;c++){
    const d=buf.getChannelData(c);
    for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.5);
  }
  conv.buffer = buf;
  const wet = AC.createGain(); wet.gain.value = 0.18;
  conv.connect(wet); wet.connect(masterGain);
  return conv;
}
const caveReverb = makeCaveReverb();

function connectToOutput(node) {
  node.connect(masterGain);
  node.connect(caveReverb);
}

// ── Noise buffer (reused) ─────────────────────────────
const NOISE_DURATION = 2.0;
const noiseBuffer = AC.createBuffer(1, Math.floor(AC.sampleRate*NOISE_DURATION), AC.sampleRate);
const nd = noiseBuffer.getChannelData(0);
for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;

function makeNoise(startSec, dur) {
  const src = AC.createBufferSource();
  src.buffer = noiseBuffer;
  src.start(startSec);
  src.stop(startSec+dur);
  return src;
}

// (vocal synthesis helpers removed)

function playHitGrunt() { /* removed */ }

function playDeathWail() { /* removed */ }

function playUmkh() { /* removed */ }

function playOuch() {
  try {
    const t = AC.currentTime, dur = 0.32;
    const osc = AC.createOscillator();
    osc.type = 'sawtooth';
    // "ou" — pitch starts mid, drops fast like saying "ouch"
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.22);

    // "ou" vowel formants
    const f1 = AC.createBiquadFilter();
    f1.type = 'bandpass'; f1.frequency.value = 500; f1.Q.value = 5;
    const f2 = AC.createBiquadFilter();
    f2.type = 'bandpass'; f2.frequency.value = 900; f2.Q.value = 6;

    const env = AC.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.18, t + 0.03);
    env.gain.setValueAtTime(0.18, t + 0.18);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(f1); osc.connect(f2);
    f1.connect(env); f2.connect(env);
    connectToOutput(env);
    osc.start(t); osc.stop(t + dur + 0.05);

    // "ch" — soft noise burst at end
    const ns = makeNoise(t + 0.2, 0.12);
    const hp = AC.createBiquadFilter();
    hp.type = 'bandpass'; hp.frequency.value = 2200; hp.Q.value = 3;
    const ng = AC.createGain();
    ng.gain.setValueAtTime(0.08, t + 0.2);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    ns.connect(hp); hp.connect(ng); connectToOutput(ng);
  } catch(e) {}
}

function playLaunchGrunt() { /* removed */ }

// ── Combo excited grunt "UURGH!" ──────────────────────
function playComboGrunt() {
  try {
    const t=AC.currentTime, dur=0.38;
    const v=makeVoice(t,180,dur,750,1300,0.5);
    v.osc.frequency.setValueAtTime(180,t);
    v.osc.frequency.linearRampToValueAtTime(260,t+0.08); // rises with excitement
    v.osc.frequency.exponentialRampToValueAtTime(100,t+dur);
    connectToOutput(v.env);
  } catch(e){}
}

// ── Wood crack (block hit) ────────────────────────────
function playWoodCrack() {
  try {
    const t=AC.currentTime;
    const ns=makeNoise(t, 0.12);
    const bp=AC.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1200; bp.Q.value=2;
    const lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=3000;
    const env=AC.createGain(); env.gain.setValueAtTime(0.55,t);
    env.gain.exponentialRampToValueAtTime(0.0001,t+0.12);
    ns.connect(bp); bp.connect(lp); lp.connect(env); connectToOutput(env);

    // Low thud body
    const o=AC.createOscillator(); o.type='sine';
    o.frequency.setValueAtTime(280,t); o.frequency.exponentialRampToValueAtTime(60,t+0.1);
    const eg=AC.createGain(); eg.gain.setValueAtTime(0.4,t); eg.gain.exponentialRampToValueAtTime(0.001,t+0.12);
    o.connect(eg); connectToOutput(eg); o.start(t); o.stop(t+0.14);
  } catch(e){}
}

// ── Primitive drum tick ───────────────────────────────
function playDrumTick(urgent) {
  try {
    const t=AC.currentTime;
    const o=AC.createOscillator(); o.type='sine';
    o.frequency.setValueAtTime(urgent?180:120,t); o.frequency.exponentialRampToValueAtTime(40,t+0.08);
    const env=AC.createGain(); env.gain.setValueAtTime(urgent?0.35:0.2,t);
    env.gain.exponentialRampToValueAtTime(0.001,t+0.09);
    o.connect(env); connectToOutput(env); o.start(t); o.stop(t+0.1);
  } catch(e){}
}

function playTRexRoar() {
  try {
    const t = AC.currentTime;
    const osc = AC.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(58, t + 0.55);

    const lfo = AC.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 18;
    const lfoGain = AC.createGain();
    lfoGain.gain.value = 14;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const bp = AC.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 420;
    bp.Q.value = 1.8;

    const env = AC.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.22, t + 0.05);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);

    osc.connect(bp);
    bp.connect(env);
    connectToOutput(env);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 0.8);
    lfo.stop(t + 0.8);
  } catch(e) {}
}

// ═══════════════════════════════════════════════════════
//  GAME ENGINE
// ═══════════════════════════════════════════════════════
const canvas=document.getElementById('gameCanvas');
const ctx=canvas.getContext('2d');
const W=1100,H=500,GY=H-60,SX=970,SY=GY-126,MAXPULL=110,POWER=0.21,GRAV=0.36,LEVEL_TIME=30;
const CHARACTER_SCALE = 1.3;

function getLevelTime(lvl){
  if(lvl<=15) return LEVEL_TIME + Math.max(0, lvl - 1) * 5;
  const level15Time = LEVEL_TIME + 14 * 5;
  return level15Time + (lvl - 15) * (5 * 0.15);
}

function getLevelEggs(lvl){
  const base = lvl<=15 ? 5 + Math.floor((lvl-1)/3)
                       : 5 + Math.floor((15-1)/3) + Math.round((lvl-15)*0.15);
  const bonus = lvl >= 8 ? Math.floor((lvl - 6) / 2) * 2 : 0;
  return base + bonus;
}

let S={}, nextLvlFlag=false, raf=null, lastTick=0;
let shakeX=0,shakeY=0,shakeMag=0;
let lastHudSecond=-1;
let now=0; // ms timestamp updated once per tick — use instead of now in draw calls

function addShake(m){ if(typeof reducedMotion === 'function' && reducedMotion())return;shakeMag=Math.max(shakeMag,m); }

// ── LEVELS ───────────────────────────────────────────
const MAX_LEVEL = 20;

function levelBlocks(n){
  const d=[
    // 1 — single tower (learn to aim)
    [{x:650,y:GY,w:44,h:90,hp:1}],

    // 2 — two towers
    [{x:600,y:GY,w:40,h:90,hp:1},{x:760,y:GY,w:40,h:90,hp:1}],

    // 3 — arch (two pillars + lintel)
    [{x:590,y:GY,w:38,h:100,hp:1},{x:710,y:GY,w:38,h:100,hp:1},
     {x:590,y:GY-100,w:158,h:28,hp:1}],

    // 4 — two arches
    [{x:540,y:GY,w:36,h:110,hp:2},{x:640,y:GY,w:36,h:110,hp:2},
     {x:540,y:GY-110,w:136,h:28,hp:2},
     {x:750,y:GY,w:36,h:110,hp:2},{x:836,y:GY-110,w:80,h:28,hp:2}],

    // 5 — small tower + stacked arch
    [{x:560,y:GY,w:38,h:120,hp:2},{x:660,y:GY,w:38,h:120,hp:2},
     {x:560,y:GY-120,w:138,h:28,hp:2},{x:610,y:GY-148,w:38,h:60,hp:2},
     {x:800,y:GY,w:42,h:140,hp:2}],

    // 6 — two castles (9→5)
    [{x:550,y:GY,w:38,h:140,hp:4},{x:650,y:GY,w:38,h:140,hp:4},
     {x:550,y:GY-140,w:138,h:32,hp:3},
     {x:770,y:GY,w:38,h:140,hp:4},{x:770,y:GY-140,w:80,h:32,hp:3}],

    // 7 — chaos city (13→8)
    [{x:510,y:GY,w:35,h:160,hp:4},{x:625,y:GY,w:35,h:160,hp:4},
     {x:510,y:GY-160,w:150,h:30,hp:4},
     {x:540,y:GY-190,w:35,h:60,hp:3},
     {x:540,y:GY-250,w:110,h:28,hp:4},
     {x:700,y:GY,w:38,h:100,hp:3},{x:800,y:GY,w:38,h:100,hp:3},
     {x:700,y:GY-100,w:138,h:28,hp:3}],

    // 8 — wall + towers (7→4)
    [{x:530,y:GY-30,w:40,h:130,hp:4},{x:640,y:GY-30,w:40,h:130,hp:4},{x:750,y:GY-30,w:40,h:130,hp:4},
     {x:530,y:GY-160,w:260,h:28,hp:3}],

    // 9 — staircase (8→5)
    [{x:540,y:GY,w:50,h:80,hp:3},{x:610,y:GY,w:50,h:140,hp:3},{x:680,y:GY,w:50,h:80,hp:3},
     {x:570,y:GY-80,w:160,h:28,hp:3},
     {x:640,y:GY-108,w:60,h:55,hp:4}],

    // 10 — dungeon keep (9→5)
    [{x:510,y:GY,w:30,h:200,hp:5},{x:740,y:GY,w:30,h:200,hp:5},
     {x:510,y:GY-200,w:260,h:30,hp:4},
     {x:545,y:GY-230,w:30,h:80,hp:4},
     {x:545,y:GY-310,w:190,h:28,hp:4}],

    // 11 — double dungeon (10→6)
    [{x:505,y:GY,w:28,h:170,hp:5},{x:653,y:GY,w:28,h:170,hp:5},
     {x:505,y:GY-170,w:176,h:28,hp:4},{x:545,y:GY-198,w:96,h:70,hp:4},
     {x:730,y:GY,w:28,h:170,hp:5},
     {x:730,y:GY-170,w:140,h:70,hp:4}],

    // 12 — tower of babel (9→5)
    [{x:575,y:GY,w:190,h:28,hp:3},
     {x:590,y:GY-28,w:160,h:28,hp:4},
     {x:605,y:GY-56,w:130,h:28,hp:4},
     {x:625,y:GY-84,w:90,h:28,hp:4},
     {x:645,y:GY-112,w:50,h:70,hp:5}],

    // 13 — mirror fortresses (10→6)
    [{x:510,y:GY,w:30,h:150,hp:4},{x:700,y:GY,w:30,h:150,hp:4},
     {x:510,y:GY-150,w:220,h:30,hp:4},
     {x:580,y:GY-28,w:80,h:100,hp:4},
     {x:760,y:GY,w:30,h:150,hp:4},
     {x:730,y:GY-150,w:90,h:28,hp:3}],

    // 14 — colosseum (11→7)
    [{x:510,y:GY,w:28,h:130,hp:4},{x:586,y:GY,w:28,h:130,hp:4},{x:662,y:GY,w:28,h:130,hp:4},
     {x:738,y:GY,w:28,h:130,hp:4},{x:814,y:GY,w:28,h:130,hp:4},
     {x:510,y:GY-130,w:332,h:26,hp:4},
     {x:620,y:GY-156,w:112,h:50,hp:4}],

    // 15 — great wall (10→6)
    [{x:505,y:GY,w:370,h:35,hp:4},
     {x:505,y:GY-35,w:370,h:28,hp:4},
     {x:510,y:GY-63,w:35,h:100,hp:5},{x:680,y:GY-63,w:35,h:100,hp:5},{x:840,y:GY-63,w:35,h:100,hp:5},
     {x:510,y:GY-163,w:365,h:28,hp:4}],

    // 16 — chaos squared (11→7)
    [{x:505,y:GY,w:32,h:180,hp:5},{x:690,y:GY,w:32,h:180,hp:5},{x:848,y:GY,w:32,h:200,hp:5},
     {x:505,y:GY-180,w:217,h:28,hp:4},{x:690,y:GY-180,w:190,h:28,hp:4},
     {x:560,y:GY-208,w:120,h:35,hp:4},
     {x:600,y:GY-243,w:80,h:80,hp:5}],

    // 17 — skyscraper (9→6)
    [{x:560,y:GY,w:220,h:28,hp:4},
     {x:570,y:GY-28,w:30,h:250,hp:5},{x:740,y:GY-28,w:30,h:250,hp:5},
     {x:600,y:GY-90,w:140,h:28,hp:4},{x:600,y:GY-180,w:140,h:28,hp:4},
     {x:570,y:GY-278,w:200,h:28,hp:5}],

    // 18 — mega fortress (10→6)
    [{x:500,y:GY,w:30,h:260,hp:5},{x:780,y:GY,w:30,h:260,hp:5},
     {x:560,y:GY,w:190,h:28,hp:4},{x:560,y:GY-100,w:190,h:28,hp:4},
     {x:500,y:GY-260,w:310,h:30,hp:5},
     {x:620,y:GY-290,w:70,h:80,hp:5}],

    // 19 — twin towers (13→8)
    [{x:510,y:GY,w:28,h:300,hp:5},{x:668,y:GY,w:28,h:300,hp:5},
     {x:510,y:GY-100,w:186,h:26,hp:4},{x:510,y:GY-200,w:186,h:26,hp:4},{x:510,y:GY-300,w:186,h:26,hp:5},
     {x:555,y:GY-326,w:96,h:80,hp:5},
     {x:760,y:GY,w:28,h:300,hp:5},{x:848,y:GY,w:28,h:300,hp:5}],

    // 20 — final boss (15→9)
    [{x:500,y:GY,w:28,h:280,hp:6},{x:820,y:GY,w:28,h:280,hp:6},
     {x:528,y:GY,w:292,h:28,hp:5},
     {x:528,y:GY-28,w:35,h:200,hp:5},{x:785,y:GY-28,w:35,h:200,hp:5},
     {x:563,y:GY-28,w:222,h:28,hp:4},{x:563,y:GY-120,w:222,h:28,hp:4},
     {x:500,y:GY-280,w:348,h:30,hp:5},
     {x:580,y:GY-310,w:188,h:28,hp:6}],
  ];
  const raw = d[Math.min(n-1, MAX_LEVEL-1)];
  // Mirror horizontally so structures are on the LEFT and slingshot is on the RIGHT
  return raw.map(b => ({...b, x: W - b.x - b.w - 180, maxHp:b.hp, hitCooldown:0}));
}

function placeCavemen(blocks, lvl){
  const hasBossGnome = lvl >= 5 && (lvl - 5) % 2 === 0;
  const target = Math.min(2 + Math.max(0, lvl - 1), 20) - (hasBossGnome ? 1 : 0);

  // Generate all possible spots — every block surface
  const spots = [];
  blocks.forEach(b => {
    // top centre of every block
    spots.push({ x: b.x + b.w/2, y: b.y - b.h - 30, block: b });
    // wide blocks get a caveman on each third
    if(b.w > 70){
      spots.push({ x: b.x + b.w*0.25, y: b.y - b.h - 30, block: b });
      spots.push({ x: b.x + b.w*0.75, y: b.y - b.h - 30, block: b });
    }
    if(b.w > 130){
      spots.push({ x: b.x + b.w*0.1,  y: b.y - b.h - 30, block: b });
      spots.push({ x: b.x + b.w*0.9,  y: b.y - b.h - 30, block: b });
    }
  });

  // Ground-level spots — between/around structures AND further left (far side)
  const minX = Math.min(...blocks.map(b=>b.x)) - 10;
  const maxX = Math.max(...blocks.map(b=>b.x+b.w)) + 10;
  for(let x = minX; x <= maxX; x += 40){
    spots.push({ x, y: GY - 30, block: null });
  }
  // Extra spots far left — gnomes lurking beyond the structure zone
  for(let x = Math.max(20, minX - 60); x >= 20; x -= 55){
    spots.push({ x, y: GY - 30, block: null });
  }

  // shuffle spots
  for(let i = spots.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i+1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }

  // dedupe: no two cavemen within 28px of each other
  const out = [];
  if(hasBossGnome){
    const bossBlock = [...blocks].sort((a,b)=>(b.y-b.h)-(a.y-a.h))[0];
    if(bossBlock){
      out.push({
        x: bossBlock.x + bossBlock.w/2,
        y: bossBlock.y - bossBlock.h - 30,
        homeX: bossBlock.x + bossBlock.w/2,
        homeY: bossBlock.y - bossBlock.h - 30,
        hp: 3,
        maxHp: 3,
        alive: true,
        hitTimer: 0,
        blinkTimer: Math.random()*5,
        noseScratchTimer: Math.random()*15,
        laughTimer: Math.random()*2,
        laughPulse: 0,
        patrolDir: Math.random() > 0.5 ? 1 : -1,
        patrolSpeed: 34 + Math.random()*16,
        patrolRange: 95 + Math.random()*45,
        patrolTimer: 0.65 + Math.random()*0.95,
        hoverPhase: Math.random() * Math.PI * 2,
        hoverAmp: 46 + Math.random()*18,
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: 22 + Math.random()*14,
        hitCooldown: 0,
        kind: 'bossgnome',
        gnomeStyle: Math.floor(Math.random()*5)
      });
    }
  }
  for(const s of spots){
    if(out.length >= target) break;
    const tooClose = out.some(c => Math.abs(c.x - s.x) < 28 && Math.abs(c.y - s.y) < 28);
    if(!tooClose){
      out.push({ x: s.x, y: s.y, hp:1, maxHp:1, alive:true, hitTimer:0, blinkTimer: Math.random()*5, noseScratchTimer: Math.random()*15, laughTimer:0, laughPulse:0, hitCooldown:0, kind:'gnome', gnomeStyle: Math.floor(Math.random()*5) });
    }
  }

  return out;
}

function initGame(lvl){
  unlockAC();
  cleanupActiveEggAudio();
  const levelTime=getLevelTime(lvl);
  const initBlocks = levelBlocks(lvl);
  bird = null; // reset bird
  birdSpawnTimer = 55; // reset bird spawn timer
  smallBirds = []; // reset small birds
  smallBirdSpawnTimer = 2; // reset small bird spawn timer
  S={
    lvl, eggs: getLevelEggs(lvl), score:0, combo:1, comboTimer:0,
    shotCount: 0,
    currentPowerEggType: null,
    powerEggShotsLeft: 0,
    startCountdown: lvl===1 ? 3.2 : 0,
    phase:'aim', settleTimer:0,
    pullX:SX, pullY:SY, dragging:false, egg:null,
    blocks:initBlocks, cavemen:placeCavemen(initBlocks, lvl),
    particles:[], popups:[], impacts:[], groundScars:[],
    timeLeft:levelTime,
    flashTimer:0, flashColor:'#fff',
    weird:{ type:null, timer:0, labelTimer:0, nextIn:18+Math.random()*16 },
    moon:{ x:120, y:70, r:36, vy:0, falling:false, cracked:false, crackLevel:0, gone:false },
    trex: lvl===15 ? { x:-260, y:GY-18, vx:2.9, delay:10, roarTimer:0, roarDone:false, hitTriggered:false, paused:false, dying:false, dyingT:0, vy:0, rot:0, footprintStep:0 } : null,
    flyingCrocodile: lvl % 3 === 0 ? true : false,
  };
  lastHudSecond=Math.ceil(S.timeLeft);
  updateHUD();
  if(lvl===1) {
    S.infoBubble = { text: 'Welcome to the Four Eyes Egg Slinger!', timer: 2.8, life: 2.8, big: true };
    S.nextHint = { text: '🥚 Drag back to launch!', showAt: 3.5, duration: 8, blinking: true };
  } else {
    S.nextHint = null;
  }
  
  // Spawn flying crocodile on every 3rd level
  if (S.flyingCrocodile) {
    spawnFlyingCrocodile();
  } else {
    flyingCrocodile = null;
  }
}

function updateHUD(){
  document.querySelectorAll('[data-hud="lvl"]').forEach(el => el.textContent=S.lvl);
  document.querySelectorAll('[data-hud="eggs"]').forEach(el => el.textContent=S.eggs);
  document.querySelectorAll('[data-hud="cave"]').forEach(el => el.textContent=S.cavemen.filter(c=>c.alive).length);
  const t=Math.ceil(S.timeLeft);
  document.querySelectorAll('[data-hud-timer]').forEach(tb => {
    tb.textContent=`⏱ ${t}`;
    tb.classList.toggle('urgent', t<=8);
  });
}

// ── PARTICLES ────────────────────────────────────────
function spawnP(x,y,colors,n,goUp,fast){
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2, sp=(fast?3:1.5)+Math.random()*(fast?8:5);
    S.particles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-(goUp?3:0),
      r:3+Math.random()*6,color:colors[Math.floor(Math.random()*colors.length)],life:1,decay:.018+Math.random()*.024});
  }
  if(S.particles.length>250){
    S.particles.splice(0,S.particles.length-250);
  }
}

// ── POPUPS ───────────────────────────────────────────
const SMASH_WORDS=['MAU!','YEAH!','UMKH!'];
function addPopup(x,y,text,color,big){
  const isWordPopup = !text.trim().startsWith('+');
  if(isWordPopup){
    const wordPopups = S.popups.filter(p => !p.text.trim().startsWith('+'));
    while(wordPopups.length >= 3){
      const old = wordPopups.shift();
      const idx = S.popups.indexOf(old);
      if(idx >= 0) S.popups.splice(idx,1);
    }
  }
  S.popups.push({x,y,text,color,big,life:1,vy:-2.2});
  if(S.popups.length>40){
    S.popups.splice(0,S.popups.length-40);
  }
}

function spawnImpact(x,y,color,size=28){
  S.impacts.push({ x, y, color, r: 8, maxR: size, life: 1, grow: 2.8 });
  if(S.impacts.length>24){
    S.impacts.splice(0,S.impacts.length-24);
  }
}

function drawImpacts(dt){
  S.impacts = S.impacts.filter(i => i.life > 0);
  S.impacts.forEach(i => {
    i.r += i.grow*dt*60;
    i.life -= 0.08*dt*60;
    ctx.save();
    ctx.globalAlpha = Math.max(0, i.life * 0.9);
    ctx.strokeStyle = i.color;
    ctx.lineWidth = 2 + i.life * 3;
    ctx.beginPath(); ctx.arc(i.x, i.y, Math.min(i.r, i.maxR), 0, Math.PI*2); ctx.stroke();
    ctx.globalAlpha = Math.max(0, i.life * 0.35);
    ctx.fillStyle = i.color;
    ctx.beginPath(); ctx.arc(i.x, i.y, Math.min(i.r * 0.35, i.maxR * 0.35), 0, Math.PI*2); ctx.fill();
    ctx.restore();
  });
}

function drawFrozenOverlay(size=28){
  ctx.save();
  ctx.globalAlpha = 0.36;
  ctx.fillStyle = '#88d7ff';
  ctx.beginPath(); ctx.ellipse(0,-10,size*0.8,size*1.35,0,0,Math.PI*2); ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = 'rgba(230,248,255,0.95)';
  ctx.lineWidth = 1.4;
  [[-size*0.45,-size*0.6],[size*0.35,-size*0.2],[-size*0.15,size*0.1]].forEach(([cx,cy])=>{
    ctx.beginPath(); ctx.moveTo(cx-4,cy); ctx.lineTo(cx+4,cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx,cy-4); ctx.lineTo(cx,cy+4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx-3,cy-3); ctx.lineTo(cx+3,cy+3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx+3,cy-3); ctx.lineTo(cx-3,cy+3); ctx.stroke();
  });
  ctx.restore();
}

function drawBurnOverlay(size=28){
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = 'rgba(255,130,40,0.9)';
  [[-size*0.28,-size*0.45],[0,-size*0.7],[size*0.26,-size*0.38]].forEach(([cx,cy],i)=>{
    ctx.beginPath();
    ctx.moveTo(cx,cy+8);
    ctx.quadraticCurveTo(cx-4,cy+2,cx,cy-8-(i*2));
    ctx.quadraticCurveTo(cx+5,cy+1,cx,cy+8);
    ctx.fill();
  });
  ctx.restore();
}

const WEIRD_EVENTS = [
  { type:'bigegg', label:'BIG EGG MODE!', color:'#fff1a8', duration:8 },
];

function weirdActive(type){
  return !!(S.weird && S.weird.type===type && S.weird.timer>0);
}

function getEggRadius(){
  return weirdActive('bigegg') ? 31.2 : 23.4;
}

function getEggPowerMultiplier(){
  return weirdActive('bigegg') ? 2.8 : 1;
}

function getPowerEggTypeForShot(shotCount){
  const mod = shotCount % 12;
  if(mod===3) return 'fire';
  if(mod===7) return 'ice';
  if(mod===11) return 'rubber';
  return null;
}

function getNextEggType(){
  if((S.powerEggShotsLeft||0) > 0 && S.currentPowerEggType){
    return S.currentPowerEggType;
  }
  const nextShot = (S.shotCount||0) + 1;
  const triggered = getPowerEggTypeForShot(nextShot);
  return triggered || null;
}

function triggerWeirdEvent(){
  const ev = WEIRD_EVENTS[Math.floor(Math.random()*WEIRD_EVENTS.length)];
  S.weird.type = ev.type;
  S.weird.timer = ev.duration;
  S.weird.labelTimer = 1.8;
  S.weird.nextIn = 22 + Math.random()*18;
  addPopup(W/2, 90, ev.label, ev.color, true);
  addShake(10);
}

function updateWeird(dt){
  if(!S.weird || S.phase==='over') return;
  if(S.weird.labelTimer>0) S.weird.labelTimer=Math.max(0,S.weird.labelTimer-dt);

  if(S.weird.timer>0){
    S.weird.timer=Math.max(0,S.weird.timer-dt);
    if(S.weird.timer===0) S.weird.type=null;
    return;
  }

  S.weird.nextIn-=dt;
  if(S.weird.nextIn<=0) triggerWeirdEvent();
}

function drawWeirdBanner(){
  if(!S.weird || S.weird.labelTimer<=0 || !S.weird.type) return;
  const alpha=Math.min(1,S.weird.labelTimer/1.2);
  ctx.save();
  ctx.globalAlpha=alpha*0.95;
  ctx.fillStyle='rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.roundRect(W/2-120,18,240,34,12); ctx.fill();
  const ev = WEIRD_EVENTS.find(e=>e.type===S.weird.type);
  ctx.fillStyle=ev ? ev.color : '#fff';
  ctx.font='bold 22px Impact, sans-serif';
  ctx.textAlign='center';
  ctx.fillText(ev ? ev.label : 'WEIRD!', W/2, 42);
  ctx.restore();
}

function addGroundCrater(x, strength=1){
  if(!S.groundScars) S.groundScars = [];
  S.groundScars.push({
    type:'crater',
    x: Math.max(26, Math.min(W-26, x)),
    y: GY + 8 + Math.random()*8,
    w: 18 + strength*10 + Math.random()*8,
    h: 6 + strength*3 + Math.random()*3,
    life: 1
  });
  if(S.groundScars.length>18){
    S.groundScars.splice(0,S.groundScars.length-18);
  }
}

function addTrexFootprint(x){
  if(!S.groundScars) S.groundScars = [];
  S.groundScars.push({
    type:'footprint',
    x: Math.max(40, Math.min(W-40, x)),
    y: GY + 12,
    w: 34,
    h: 14,
    life: 1
  });
  if(S.groundScars.length>18){
    S.groundScars.splice(0,S.groundScars.length-18);
  }
}

function drawGroundScars(){
  if(!S.groundScars || !S.groundScars.length) return;
  S.groundScars.forEach(mark=>{
    ctx.save();
    ctx.globalAlpha = 0.72;
    if(mark.type==='footprint'){
      ctx.fillStyle='rgba(65,35,14,0.42)';
      ctx.beginPath(); ctx.ellipse(mark.x, mark.y, mark.w*0.45, mark.h*0.48, 0, 0, Math.PI*2); ctx.fill();
      [-12,0,12].forEach((dx,i)=>{
        ctx.beginPath(); ctx.ellipse(mark.x+dx, mark.y-12-(i===1?3:0), 6, 8, dx*0.01, 0, Math.PI*2); ctx.fill();
      });
    } else {
      ctx.fillStyle='rgba(118,74,34,0.24)';
      ctx.beginPath();
      ctx.moveTo(mark.x-mark.w*1.05, mark.y-1);
      ctx.quadraticCurveTo(mark.x-mark.w*0.8, mark.y-mark.h*1.05, mark.x-mark.w*0.4, mark.y-mark.h*0.52);
      ctx.quadraticCurveTo(mark.x-mark.w*0.12, mark.y-mark.h*0.92, mark.x+mark.w*0.08, mark.y-mark.h*0.4);
      ctx.quadraticCurveTo(mark.x+mark.w*0.45, mark.y-mark.h*0.88, mark.x+mark.w*1.02, mark.y-1);
      ctx.quadraticCurveTo(mark.x+mark.w*0.55, mark.y+mark.h*0.24, mark.x, mark.y+mark.h*0.16);
      ctx.quadraticCurveTo(mark.x-mark.w*0.55, mark.y+mark.h*0.24, mark.x-mark.w*1.05, mark.y-1);
      ctx.fill();

      ctx.fillStyle='rgba(58,28,10,0.48)';
      ctx.beginPath();
      ctx.moveTo(mark.x-mark.w*0.78, mark.y);
      ctx.quadraticCurveTo(mark.x-mark.w*0.44, mark.y+mark.h*0.6, mark.x-mark.w*0.1, mark.y+mark.h*0.18);
      ctx.quadraticCurveTo(mark.x+mark.w*0.1, mark.y+mark.h*0.72, mark.x+mark.w*0.42, mark.y+mark.h*0.08);
      ctx.quadraticCurveTo(mark.x+mark.w*0.72, mark.y-mark.h*0.1, mark.x+mark.w*0.76, mark.y+mark.h*0.08);
      ctx.quadraticCurveTo(mark.x+mark.w*0.32, mark.y+mark.h*0.9, mark.x-mark.w*0.18, mark.y+mark.h*0.66);
      ctx.quadraticCurveTo(mark.x-mark.w*0.62, mark.y+mark.h*0.5, mark.x-mark.w*0.78, mark.y);
      ctx.fill();

      ctx.fillStyle='rgba(178,120,62,0.22)';
      ctx.beginPath();
      ctx.moveTo(mark.x-mark.w*0.52, mark.y-mark.h*0.14);
      ctx.quadraticCurveTo(mark.x-mark.w*0.2, mark.y-mark.h*0.56, mark.x, mark.y-mark.h*0.24);
      ctx.quadraticCurveTo(mark.x+mark.w*0.22, mark.y-mark.h*0.6, mark.x+mark.w*0.48, mark.y-mark.h*0.08);
      ctx.quadraticCurveTo(mark.x+mark.w*0.1, mark.y+mark.h*0.08, mark.x-mark.w*0.52, mark.y-mark.h*0.14);
      ctx.fill();

      ctx.fillStyle='rgba(82,42,16,0.26)';
      [-0.9,-0.45,0.5,0.92].forEach((dx,i)=>{
        const clumpW = mark.w*(i===0||i===3 ? 0.22 : 0.16);
        const clumpH = mark.h*(i===1 ? 0.22 : 0.18);
        ctx.beginPath();
        ctx.ellipse(mark.x+mark.w*dx, mark.y-(i<2?mark.h*0.08:0), clumpW, clumpH, dx*0.18, 0, Math.PI*2);
        ctx.fill();
      });
    }
    ctx.restore();
  });
}

// ── BACKGROUND ───────────────────────────────────────
function drawBG(){
  const sky=ctx.createLinearGradient(0,0,0,GY);
  sky.addColorStop(0,'#1a1040'); sky.addColorStop(.4,'#5a2d82');
  sky.addColorStop(.75,'#c95c1e'); sky.addColorStop(1,'#f5a623');
  ctx.fillStyle=sky; ctx.fillRect(0,0,W,GY);

  ctx.fillStyle='#2e1a5077'; ctx.beginPath(); ctx.moveTo(0,GY);
  [0,80,160,240,340,420,520,600,700,800,900,1000,1100].forEach((x,i)=>ctx.lineTo(x,i%2===0?GY-110-(i*14)%70:GY-45-(i*18)%40));
  ctx.lineTo(W,GY); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#3d1a0888'; ctx.beginPath(); ctx.moveTo(0,GY);
  [0,60,130,220,310,400,500,600,700,800,900,1000,1100].forEach((x,i)=>ctx.lineTo(x,i%2===0?GY-65-(i*10)%45:GY-22-(i*13)%28));
  ctx.lineTo(W,GY); ctx.closePath(); ctx.fill();
  const grd=ctx.createLinearGradient(0,GY,0,H);
  grd.addColorStop(0,'#7a4a1a'); grd.addColorStop(1,'#2e1a08');
  ctx.fillStyle=grd; ctx.fillRect(0,GY,W,H-GY);
  drawGroundScars();
  ctx.strokeStyle='#4a8c2a'; ctx.lineWidth=2;
  for(let x=10;x<W;x+=22){
    const hh=6+Math.sin(x)*.3;
    ctx.beginPath(); ctx.moveTo(x,GY); ctx.lineTo(x-4,GY-hh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+3,GY); ctx.lineTo(x+3,GY-hh-2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+6,GY); ctx.lineTo(x+10,GY-hh); ctx.stroke();
  }
}

// ── SLINGSHOT ────────────────────────────────────────
function drawSlingshot(){
  ctx.save(); ctx.lineCap='round';

  // trunk
  ctx.strokeStyle='#5a2e00'; ctx.lineWidth=14;
  ctx.beginPath(); ctx.moveTo(SX,SY+58); ctx.lineTo(SX,GY); ctx.stroke();
  // fork arms
  ctx.strokeStyle='#6b3d0e'; ctx.lineWidth=10;
  ctx.beginPath(); ctx.moveTo(SX-6,SY+58); ctx.lineTo(SX-20,SY-8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SX+6,SY+58); ctx.lineTo(SX+20,SY-8); ctx.stroke();

  ctx.strokeStyle='#b89040'; ctx.lineWidth=3.5;

  if(S.phase==='aim'){
    const ex=S.pullX, ey=S.pullY;
    // bands
    ctx.beginPath(); ctx.moveTo(SX-20,SY-8);
    ctx.quadraticCurveTo((SX-20+ex-9)/2,(SY-8+ey)/2-10,ex-9,ey); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(SX+20,SY-8);
    ctx.quadraticCurveTo((SX+20+ex+9)/2,(SY-8+ey)/2-10,ex+9,ey); ctx.stroke();
    // leather pouch at pull point
    drawPouch(ex, ey);
  } else {
    const band = S.bandAnim;
    if(band && band.t < 1) band.t = Math.min(1, band.t + 0.055);
    const t  = band ? band.t : 1;
    const ease = t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t+2,2)/2;
    const lx0=band?band.lx:SX-20, ly0=band?band.ly:SY+20;
    const rx0=band?band.rx:SX+20, ry0=band?band.ry:SY+20;
    const lxR=SX-18, lyR=SY+28;
    const rxR=SX+18, ryR=SY+28;
    const lx=lx0+(lxR-lx0)*ease, ly=ly0+(lyR-ly0)*ease;
    const rx=rx0+(rxR-rx0)*ease, ry=ry0+(ryR-ry0)*ease;
    // left band
    ctx.beginPath(); ctx.moveTo(SX-20,SY-8);
    ctx.quadraticCurveTo((SX-20+lx)/2,(SY-8+ly)/2+14*ease, lx, ly); ctx.stroke();
    // right band
    ctx.beginPath(); ctx.moveTo(SX+20,SY-8);
    ctx.quadraticCurveTo((SX+20+rx)/2,(SY-8+ry)/2+14*ease, rx, ry); ctx.stroke();
    // drooping pouch between the two dangling tips
    const px=(lx+rx)/2, py=(ly+ry)/2+6;
    drawPouch(px, py);
  }

  ctx.restore();
}

function drawPouch(cx, cy){
  ctx.save();
  // main leather pad — rounded rectangle
  ctx.fillStyle='#7a4a1a';
  ctx.beginPath(); ctx.roundRect(cx-12, cy-7, 24, 14, 4); ctx.fill();
  // leather texture — darker center crease
  ctx.strokeStyle='#5a3010'; ctx.lineWidth=1.2; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(cx-6, cy-5); ctx.lineTo(cx-6, cy+5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx+6, cy-5); ctx.lineTo(cx+6, cy+5); ctx.stroke();
  // stitching along edges
  ctx.strokeStyle='#c8a060'; ctx.lineWidth=0.8;
  ctx.setLineDash([2,2]);
  ctx.beginPath(); ctx.roundRect(cx-10, cy-5, 20, 10, 3); ctx.stroke();
  ctx.setLineDash([]);
  // band attachment knots on each side
  ctx.fillStyle='#5a3010';
  ctx.beginPath(); ctx.arc(cx-12, cy, 3, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx+12, cy, 3, 0, Math.PI*2); ctx.fill();
  // sheen highlight
  ctx.fillStyle='rgba(255,200,120,0.18)';
  ctx.beginPath(); ctx.ellipse(cx-2, cy-2, 7, 3, -0.3, 0, Math.PI*2); ctx.fill();
  ctx.restore();
}

// ── EGG ──────────────────────────────────────────────
function drawEgg(x,y,cracks,shaking,r=23.4){
  const powerType = arguments.length > 5 ? arguments[5] : null;
  ctx.save();
  ctx.translate(x+(shaking?(Math.random()-.5)*5:0),y+(shaking?(Math.random()-.5)*3:0));


  // yolk leak at cracks 2+
  if(cracks>=2){
    ctx.fillStyle='#f5c430cc';
    ctx.beginPath(); ctx.ellipse(5,r*.7,9,6,.4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#d4a000bb';
    ctx.beginPath(); ctx.ellipse(7,r*.95,6,3,.7,0,Math.PI*2); ctx.fill();
  }

  // Shell — classic white
  const eg=ctx.createRadialGradient(-r*.28,-r*.38,r*.08, 0,0,r*1.08);
  if(powerType==='fire'){
    ctx.shadowBlur = 20;
    ctx.shadowColor = 'rgba(255,120,40,0.75)';
    if(cracks===0){
      eg.addColorStop(0,'#fff0b0');
      eg.addColorStop(0.45,'#ff9b38');
      eg.addColorStop(1,'#d83a1e');
    } else if(cracks===1){
      eg.addColorStop(0,'#ffd7a2');
      eg.addColorStop(0.5,'#ff7d30');
      eg.addColorStop(1,'#ad2a1b');
    } else {
      eg.addColorStop(0,'#ffc28c');
      eg.addColorStop(0.5,'#e05d28');
      eg.addColorStop(1,'#7d1f17');
    }
  } else if(powerType==='ice'){
    ctx.shadowBlur = 14;
    ctx.shadowColor = 'rgba(160,220,255,0.7)';
    if(cracks===0){
      eg.addColorStop(0,'#ffffff');
      eg.addColorStop(0.48,'#c9f0ff');
      eg.addColorStop(1,'#79b7e8');
    } else if(cracks===1){
      eg.addColorStop(0,'#eefcff');
      eg.addColorStop(0.52,'#bae3ff');
      eg.addColorStop(1,'#5d98cc');
    } else {
      eg.addColorStop(0,'#d7f6ff');
      eg.addColorStop(0.5,'#9fd1f0');
      eg.addColorStop(1,'#4e7ca6');
    }
  } else if(powerType==='rubber'){
    if(cracks===0){
      eg.addColorStop(0,'#f7ffd2');
      eg.addColorStop(0.52,'#8fd45a');
      eg.addColorStop(1,'#4d8a33');
    } else if(cracks===1){
      eg.addColorStop(0,'#ecffbf');
      eg.addColorStop(0.52,'#77bf49');
      eg.addColorStop(1,'#3f7328');
    } else {
      eg.addColorStop(0,'#d8efaa');
      eg.addColorStop(0.52,'#64a63d');
      eg.addColorStop(1,'#345b22');
    }
  } else if(cracks===0){
    eg.addColorStop(0,'#ffffff');
    eg.addColorStop(0.55,'#f4f0e8');
    eg.addColorStop(1,'#ddd8cc');
  } else if(cracks===1){
    eg.addColorStop(0,'#f0ece4');
    eg.addColorStop(0.55,'#e0dace');
    eg.addColorStop(1,'#c8c0b0');
  } else {
    eg.addColorStop(0,'#e0d8c8');
    eg.addColorStop(0.55,'#c8bfaa');
    eg.addColorStop(1,'#a89880');
  }
  ctx.fillStyle=eg;
  ctx.beginPath(); ctx.ellipse(0,0,r*.82,r,0,0,Math.PI*2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle='rgba(0,0,0,0.10)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.ellipse(0,0,r*.82,r,0,0,Math.PI*2); ctx.stroke();
  if(powerType==='fire'){
    ctx.fillStyle='rgba(255,220,80,0.35)';
    ctx.beginPath();
    ctx.moveTo(-2,-r*0.92);
    ctx.quadraticCurveTo(6,-r*0.65,2,-r*0.34);
    ctx.quadraticCurveTo(12,-r*0.52,10,-r*0.1);
    ctx.quadraticCurveTo(0,-r*0.26,-2,-r*0.92);
    ctx.fill();
  } else if(powerType==='ice'){
    ctx.strokeStyle='rgba(235,250,255,0.85)';
    ctx.lineWidth=1.2;
    [[-8,-6],[-2,-10],[6,-4]].forEach(([cx,cy])=>{
      ctx.beginPath(); ctx.moveTo(cx-3,cy); ctx.lineTo(cx+3,cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx,cy-3); ctx.lineTo(cx,cy+3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx-2.2,cy-2.2); ctx.lineTo(cx+2.2,cy+2.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx+2.2,cy-2.2); ctx.lineTo(cx-2.2,cy+2.2); ctx.stroke();
    });
  } else if(powerType==='rubber'){
    ctx.fillStyle='rgba(255,255,255,0.18)';
    [[-7,-8],[-1,-2],[6,-9],[4,4],[-6,7]].forEach(([cx,cy])=>{
      ctx.beginPath(); ctx.arc(cx,cy,1.6,0,Math.PI*2); ctx.fill();
    });
  }

  // cracks
  if(cracks>=1){
    ctx.strokeStyle='#8a7a60'; ctx.lineWidth=1.6; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-3,-11); ctx.lineTo(2,-3); ctx.lineTo(-2,5); ctx.stroke();
  }
  if(cracks>=2){
    ctx.strokeStyle='#6a5a40'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(2,-3);   ctx.lineTo(9,-5);   ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2,-3);   ctx.lineTo(7,4);    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3,-11); ctx.lineTo(-10,-7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2,5);   ctx.lineTo(-8,7);   ctx.stroke();
  }

  // shine
  ctx.fillStyle=`rgba(255,255,255,${.72-cracks*.18})`;
  ctx.beginPath(); ctx.ellipse(-r*.28,-r*.38,r*.22,r*.13,-.5,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=`rgba(255,255,255,${.4-cracks*.1})`;
  ctx.beginPath(); ctx.ellipse(r*.2,-r*.55,r*.08,r*.05,0.4,0,Math.PI*2); ctx.fill();

  // face
  if(cracks<3){
    ctx.save();
    if(cracks===0){
      // Skin wash
      ctx.fillStyle='rgba(210,185,160,0.25)';
      ctx.beginPath(); ctx.ellipse(0,3,r*.74,r*.8,0,0,Math.PI*2); ctx.fill();
      // nose bridge + tip
      ctx.strokeStyle='rgba(120,90,70,0.45)'; ctx.lineWidth=1; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(0,-1); ctx.lineTo(0,7); ctx.stroke();
      ctx.fillStyle='rgba(190,160,135,0.55)';
      ctx.beginPath(); ctx.ellipse(0,8,3.2,2,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='rgba(80,50,40,0.4)';
      ctx.beginPath(); ctx.ellipse(-2,8.8,1,0.65,-.3,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(2,8.8,1,0.65,.3,0,Math.PI*2); ctx.fill();
      // lips
      ctx.strokeStyle='rgba(150,100,90,0.45)'; ctx.lineWidth=1.1;
      ctx.beginPath(); ctx.moveTo(-3.5,12.5); ctx.quadraticCurveTo(0,11,3.5,12.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-3,13); ctx.quadraticCurveTo(0,14.5,3,13); ctx.stroke();
      // eye whites
      ctx.fillStyle='rgba(245,242,238,0.95)';
      ctx.beginPath(); ctx.ellipse(-5.5,-3,4.4,3,0,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5.5,-3,4.4,3,0,0,Math.PI*2); ctx.fill();
      // irises — grey-green
      ctx.fillStyle='rgba(95,115,85,0.9)';
      ctx.beginPath(); ctx.arc(-5.5,-3,2.5,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(5.5,-3,2.5,0,Math.PI*2); ctx.fill();
      // pupils
      ctx.fillStyle='rgba(12,8,8,0.95)';
      ctx.beginPath(); ctx.arc(-5.5,-3,1.3,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(5.5,-3,1.3,0,Math.PI*2); ctx.fill();
      // glints
      ctx.fillStyle='rgba(255,255,255,0.88)';
      ctx.beginPath(); ctx.arc(-6.2,-3.7,0.65,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(4.8,-3.7,0.65,0,Math.PI*2); ctx.fill();
      // eyelid shadow
      ctx.fillStyle='rgba(150,120,100,0.18)';
      ctx.beginPath(); ctx.ellipse(-5.5,-4.5,4.3,1.6,0,0,Math.PI); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5.5,-4.5,4.3,1.6,0,0,Math.PI); ctx.fill();
      // ── GLASSES ──────────────────────────────────────
      ctx.strokeStyle='rgba(48,44,42,0.92)'; ctx.lineWidth=1.6; ctx.lineJoin='round';
      ctx.beginPath(); ctx.roundRect(-11,-6.5,10.5,8,2); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(0.5,-6.5,10.5,8,2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.5,-3.5); ctx.lineTo(0.5,-3.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11,-4); ctx.lineTo(-r*.82,-2.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11,-4); ctx.lineTo(r*.82,-2.5); ctx.stroke();
      ctx.fillStyle='rgba(150,195,220,0.06)';
      ctx.beginPath(); ctx.roundRect(-11,-6.5,10.5,8,2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(0.5,-6.5,10.5,8,2); ctx.fill();
    } else {
      // cracked — distressed, eyes wide, glasses askew
      ctx.fillStyle='rgba(210,185,160,0.2)';
      ctx.beginPath(); ctx.ellipse(0,3,r*.74,r*.8,0,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(120,90,70,0.35)'; ctx.lineWidth=1; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(0,-1); ctx.lineTo(0,7); ctx.stroke();
      ctx.fillStyle='rgba(190,160,135,0.45)';
      ctx.beginPath(); ctx.ellipse(0,8,3.2,2,0,0,Math.PI*2); ctx.fill();
      // wide alarmed eyes
      ctx.fillStyle='rgba(245,242,238,0.95)';
      ctx.beginPath(); ctx.ellipse(-5.5,-3,4.8,4.2,0,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5.5,-3,4.8,4.2,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='rgba(95,115,85,0.9)';
      ctx.beginPath(); ctx.arc(-5.5,-3,2.8,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(5.5,-3,2.8,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='rgba(12,8,8,0.95)';
      ctx.beginPath(); ctx.arc(-5.5,-3,1.6,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(5.5,-3,1.6,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='rgba(255,255,255,0.88)';
      ctx.beginPath(); ctx.arc(-6.3,-3.9,0.65,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(4.7,-3.9,0.65,0,Math.PI*2); ctx.fill();
      // glasses — slightly crooked
      ctx.save(); ctx.rotate(0.07);
      ctx.strokeStyle='rgba(48,44,42,0.85)'; ctx.lineWidth=1.6; ctx.lineJoin='round';
      ctx.beginPath(); ctx.roundRect(-11,-7,10.5,8.5,2); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(0.5,-7,10.5,8.5,2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11,-4.5); ctx.lineTo(-r*.82,-3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11,-4.5); ctx.lineTo(r*.82,-3); ctx.stroke();
      ctx.restore();
      // open grimace mouth
      ctx.fillStyle='rgba(80,35,35,0.65)';
      ctx.beginPath(); ctx.ellipse(0,12,4.5,3.5,0,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}


// ── BLOCKS ───────────────────────────────────────────
function drawBlock(b){
  if(b.hp<=0) return;
  const dmg=1-b.hp/b.maxHp; ctx.save();
  const g=ctx.createLinearGradient(b.x,b.y-b.h,b.x+b.w,b.y);
  g.addColorStop(0,`rgb(${Math.round(180-dmg*70)},${Math.round(118-dmg*40)},${Math.round(45-dmg*20)})`);
  g.addColorStop(1,`rgb(${Math.round(120-dmg*40)},${Math.round(72-dmg*20)},25)`);
  ctx.fillStyle=g; ctx.beginPath(); ctx.roundRect(b.x,b.y-b.h,b.w,b.h,3); ctx.fill();

  ctx.strokeStyle='#5a2e0028'; ctx.lineWidth=1;
  const isHorizontal = b.w > b.h * 1.3;
  const isVertical   = b.h > b.w * 1.3;

  if(isHorizontal){
    // Only draw horizontal brick courses if a vertical block supports this one from below
    const supported = S.blocks.some(o =>
      o !== b && o.hp > 0 && o.h > o.w * 1.3 &&
      o.x < b.x + b.w - 4 && o.x + o.w > b.x + 4 &&
      Math.abs((o.y - o.h) - b.y) < 8
    );
    if(supported){
      for(let i=8;i<b.h;i+=10){
        ctx.beginPath(); ctx.moveTo(b.x,b.y-b.h+i); ctx.lineTo(b.x+b.w,b.y-b.h+i); ctx.stroke();
      }
    }
  } else if(isVertical){
    // Vertical joints for pillars
    for(let x=10;x<b.w;x+=10){
      ctx.beginPath(); ctx.moveTo(b.x+x,b.y-b.h); ctx.lineTo(b.x+x,b.y); ctx.stroke();
    }
  } else {
    // Square-ish block — light grid
    for(let i=10;i<b.h;i+=10){ ctx.beginPath(); ctx.moveTo(b.x,b.y-b.h+i); ctx.lineTo(b.x+b.w,b.y-b.h+i); ctx.stroke(); }
    for(let x=10;x<b.w;x+=10){ ctx.beginPath(); ctx.moveTo(b.x+x,b.y-b.h); ctx.lineTo(b.x+x,b.y); ctx.stroke(); }
  }

  if(dmg>.45){ ctx.strokeStyle='#22110080'; ctx.lineWidth=1.5; ctx.beginPath();
    ctx.moveTo(b.x+b.w*.3,b.y-b.h+4); ctx.lineTo(b.x+b.w*.5,b.y-b.h*.5); ctx.lineTo(b.x+b.w*.7,b.y-4); ctx.stroke(); }
  ctx.strokeStyle='#4a2200'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.roundRect(b.x,b.y-b.h,b.w,b.h,3); ctx.stroke();
  ctx.restore();
}

// ── CAVEMAN ──────────────────────────────────────────
function drawCaveman(c){
  if(!c.alive){
    if(c.hitTimer>0){
      ctx.save();
      ctx.translate(c.x, GY-12);
      ctx.scale(CHARACTER_SCALE, CHARACTER_SCALE);
      ctx.globalAlpha = c.hitTimer/32;
      if(c.kind==='gnome'){
        // flattened hat
        ctx.fillStyle='#aa1818';
        ctx.beginPath(); ctx.ellipse(-2,0,18,5,0.1,0,Math.PI*2); ctx.fill();
        // squished coat blob
        ctx.fillStyle='#224499';
        ctx.beginPath(); ctx.ellipse(6,3,16,6,0,0,Math.PI*2); ctx.fill();
        // squished white beard
        ctx.fillStyle='#ede8dc';
        ctx.beginPath(); ctx.ellipse(4,1,11,4,0.15,0,Math.PI*2); ctx.fill();
        // little curled shoe sticking up
        ctx.fillStyle='#3a2010';
        ctx.beginPath(); ctx.ellipse(-14,2,5,3,-0.5,0,Math.PI*2); ctx.fill();
      } else {
        ctx.fillStyle='#c98245';
        ctx.beginPath(); ctx.ellipse(0,0,30,10,0,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#d8a06a';
        ctx.beginPath(); ctx.ellipse(22,-2,11,8,0.2,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle='#9a6238'; ctx.lineWidth=2; ctx.lineCap='round';
        ctx.beginPath(); ctx.moveTo(-16,-2); ctx.lineTo(-24,-10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(8,1); ctx.lineTo(20,8); ctx.stroke();
      }
      ctx.font='12px serif'; ctx.textAlign='center';
      ['⭐','💫','⭐'].forEach((s,i)=>{ ctx.fillText(s,-10+i*12,-14+(Math.sin(now/200+i)*4)); });
      ctx.restore();
    }
    return;
  }

  if(c.kind === 'bossgnome'){
    ctx.save();
    const nervous = !!(c.nervous || false);
    const missReact = (c.missTimer||0) > 0;
    if(c.falling){
      ctx.translate(c.x, c.y);
      ctx.scale(CHARACTER_SCALE, CHARACTER_SCALE);
      ctx.rotate(Math.sin(now/120)*0.45);
    } else {
      const laughShake = (c.laughPulse||0) * Math.sin(now/55) * 5;
      const nervousShuffle = nervous ? Math.sin(now / 80) * 3 : 0;
      ctx.translate(c.x+(c.hitTimer>0?(Math.random()-.5)*7:0)+laughShake+nervousShuffle,c.y);
      ctx.scale(CHARACTER_SCALE, CHARACTER_SCALE);
      const hitPulse=Math.min(1,c.hitTimer/18);
      ctx.rotate(Math.sin(now/35)*0.08*hitPulse);
      ctx.scale(1+hitPulse*0.16,1-hitPulse*0.14 + (c.laughPulse||0)*0.06);
    }
    const state = c.hp>=3 ? 0 : c.hp===2 ? 1 : 2;
    const bodyCols = ['#3e6f52','#376248','#2e563e'];
    const trimCols = ['#d7b35a','#c79c48','#b57f36'];
    const hatCols = ['#d34230','#bf3124','#9f241c'];
    const skinCols = ['#efc29a','#e3b186','#d69070'];
    const beardCols = ['#f2eee6','#e6dfd2','#d4cbc0'];
    const bellyBob = (c.laughPulse||0) * 3.5;
    const hoverTilt = c.falling ? 0 : Math.sin((c.hoverPhase||0) * 0.9) * 0.12;

    if(!c.falling){
      ctx.save();
      ctx.rotate(hoverTilt);
      ctx.strokeStyle='#6a421c';
      ctx.lineWidth=5;
      ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(-34,34); ctx.lineTo(30,34); ctx.stroke();
      ctx.strokeStyle='#a86d30';
      ctx.lineWidth=2.2;
      ctx.beginPath(); ctx.moveTo(-34,33); ctx.lineTo(30,33); ctx.stroke();
      ctx.fillStyle='#7b4fd1';
      ctx.beginPath(); ctx.arc(-38,34,7,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#d8c26a';
      ctx.beginPath(); ctx.moveTo(30,34); ctx.lineTo(42,30); ctx.lineTo(38,34); ctx.lineTo(42,38); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle='rgba(0,0,0,.26)';
    ctx.beginPath(); ctx.ellipse(0,36,32,8,0,0,Math.PI*2); ctx.fill();

    ctx.fillStyle='#5c3a1d';
    ctx.fillRect(-16,17,10,17);
    ctx.fillRect(6,17,10,17);
    ctx.beginPath(); ctx.ellipse(-10,35,10,5,0,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10,35,10,5,0,0,Math.PI*2); ctx.fill();

    ctx.fillStyle=bodyCols[state];
    ctx.beginPath();
    ctx.moveTo(-28,18);
    ctx.lineTo(-22,-6-bellyBob);
    ctx.quadraticCurveTo(-18,-20-bellyBob,0,-24-bellyBob);
    ctx.quadraticCurveTo(18,-20-bellyBob,22,-6-bellyBob);
    ctx.lineTo(28,18);
    ctx.lineTo(16,30);
    ctx.lineTo(-16,30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle=trimCols[state];
    ctx.beginPath(); ctx.roundRect(-18,-17-bellyBob,36,6,3); ctx.fill();
    ctx.fillRect(-1,-10-bellyBob,2,36+bellyBob);

    ctx.fillStyle=bodyCols[state];
    if(missReact){
      ctx.save(); ctx.translate(-24,-4-bellyBob*0.35); ctx.rotate(-0.78);
      ctx.beginPath(); ctx.roundRect(-4,-18,9,24,5); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(24,-4-bellyBob*0.35); ctx.rotate(0.78);
      ctx.beginPath(); ctx.roundRect(-5,-18,9,24,5); ctx.fill(); ctx.restore();
    } else {
      ctx.beginPath(); ctx.roundRect(-31,-1-bellyBob*0.4,10,18,5); ctx.fill();
      ctx.beginPath(); ctx.roundRect(21,-1-bellyBob*0.4,10,18,5); ctx.fill();
    }

    ctx.fillStyle=beardCols[state];
    ctx.beginPath();
    ctx.moveTo(-21,-8);
    ctx.quadraticCurveTo(-18,16,0,24);
    ctx.quadraticCurveTo(18,16,21,-8);
    ctx.quadraticCurveTo(10,-18,0,-19);
    ctx.quadraticCurveTo(-10,-18,-21,-8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle=skinCols[state];
    ctx.beginPath(); ctx.arc(0,-24,16,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=state===0 ? '#d98ca5' : state===1 ? '#c47186' : '#9e4d5d';
    ctx.beginPath(); ctx.arc(0,-16, state===2 ? 4.8 : 5.6,0,Math.PI*2); ctx.fill();

    ctx.fillStyle=hatCols[state];
    ctx.beginPath();
    ctx.moveTo(-24,-18);
    ctx.quadraticCurveTo(-10,-50,0,-74);
    ctx.quadraticCurveTo(12,-50,24,-18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle=trimCols[state];
    ctx.beginPath(); ctx.roundRect(-26,-20,52,7,3); ctx.fill();
    ctx.fillStyle='#f6e2a8';
    ctx.beginPath(); ctx.arc(0,-17,4.2,0,Math.PI*2); ctx.fill();

    // ── Crown on hat tip ──────────────────────────────────
    ctx.fillStyle='#f5c518';
    ctx.beginPath(); ctx.roundRect(-11,-78,22,8,2); ctx.fill(); // crown band
    // three crown points
    ctx.beginPath(); ctx.moveTo(-11,-78); ctx.lineTo(-8,-90); ctx.lineTo(-4,-78); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-3,-78);  ctx.lineTo(0,-93);  ctx.lineTo(3,-78);  ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(4,-78);   ctx.lineTo(8,-90);  ctx.lineTo(11,-78); ctx.closePath(); ctx.fill();
    // crown band shading
    ctx.fillStyle='#c8960a';
    ctx.beginPath(); ctx.roundRect(-11,-74,22,4,2); ctx.fill();
    // gems on each point
    ctx.fillStyle='#ff4444'; ctx.beginPath(); ctx.arc(-6,-88,2,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#44aaff'; ctx.beginPath(); ctx.arc(0,-91,2.2,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#44ff88'; ctx.beginPath(); ctx.arc(6,-88,2,0,Math.PI*2); ctx.fill();
    // crown highlight
    ctx.fillStyle='rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.roundRect(-10,-77,10,4,1); ctx.fill();

    const eyeW = nervous ? 5.32 : (state===2 ? 4.4 : 3.8);
    const eyeH = nervous ? 5.88 : (state===2 ? 3.4 : 4.2);
    ctx.fillStyle='#fff';
    if(state===2){
      ctx.save(); ctx.translate(-6,-25); ctx.rotate(-0.18); ctx.beginPath(); ctx.ellipse(0,0,eyeW,eyeH,0,0,Math.PI*2); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(6,-25); ctx.rotate(0.18); ctx.beginPath(); ctx.ellipse(0,0,eyeW*0.92,eyeH*0.92,0,0,Math.PI*2); ctx.fill(); ctx.restore();
    } else {
      ctx.beginPath(); ctx.ellipse(-6,-25,eyeW,eyeH,0,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6,-25,eyeW,eyeH,0,0,Math.PI*2); ctx.fill();
    }
    ctx.fillStyle=state===2 ? '#7a1111' : '#111';
    ctx.beginPath(); ctx.arc(-6,-25, state===2 ? 0.9 : 1.2,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(6,-25, state===2 ? 0.9 : 1.2,0,Math.PI*2); ctx.fill();

    if(state>=1){
      ctx.strokeStyle='rgba(110,20,24,0.8)';
      ctx.lineWidth = state===2 ? 2.2 : 1.4;
      ctx.beginPath(); ctx.moveTo(-12,-18); ctx.lineTo(-5,-13); ctx.stroke();
      if(state===2){
        ctx.beginPath(); ctx.moveTo(4,-31); ctx.lineTo(10,-28); ctx.stroke();
        ctx.fillStyle='rgba(70,20,28,0.28)';
        ctx.beginPath(); ctx.ellipse(-10,-24,4.6,5.6,-0.35,0,Math.PI*2); ctx.fill();
      }
    }

    if(nervous){
      ctx.fillStyle='rgba(120,210,255,0.92)';
      ctx.beginPath();
      ctx.moveTo(15,-38);
      ctx.quadraticCurveTo(20,-34,18,-27);
      ctx.quadraticCurveTo(13,-30,15,-38);
      ctx.fill();
      ctx.fillStyle='rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(16,-35,1.1,2.2,-0.3,0,Math.PI*2); ctx.fill();
    }

    ctx.strokeStyle='#ece7dc'; ctx.lineWidth=state===2 ? 2.1 : 2.4; ctx.lineCap='round';
    if(state===2){
      ctx.beginPath(); ctx.moveTo(-11,-14); ctx.quadraticCurveTo(-5,-10,-1,-15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1,-15); ctx.quadraticCurveTo(5,-11,11,-14); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-10,-13); ctx.quadraticCurveTo(-4,-9,0,-12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0,-12); ctx.quadraticCurveTo(4,-9,10,-13); ctx.stroke();
    }
    ctx.strokeStyle=state===2 ? '#61252d' : '#7d5340'; ctx.lineWidth=1.5;
    ctx.beginPath();
    if(state===2){
      ctx.arc(0,-6 + bellyBob*0.12,6.6,Math.PI+0.2,-0.2);
    } else if(state===1){
      ctx.arc(0,-7 + bellyBob*0.12,5.9,0.22,Math.PI-0.22);
    } else {
      ctx.arc(0,-7 + bellyBob*0.12,5.5,0.15,Math.PI-0.15);
    }
    ctx.stroke();

    if(c.burnTimer>0) drawBurnOverlay(38);
    if(c.frozen) drawFrozenOverlay(38);

    ctx.restore();
    return;
  }

  if(c.kind === 'gnome'){
    ctx.save();
    const nervous = !!(c.nervous || false);
    if(c.falling){
      ctx.translate(c.x, c.y);
      ctx.scale(0.8 * CHARACTER_SCALE, 0.8 * CHARACTER_SCALE);
      ctx.rotate((c.vx >= 0 ? 1 : -1) * 1.484 + Math.sin(now/180)*0.12);
    } else {
      const nervousShuffle = nervous ? Math.sin(now / 80) * 3 : 0;
      ctx.translate(c.x+(c.hitTimer>0?(Math.random()-.5)*6:0)+nervousShuffle,c.y);
      ctx.scale(0.8 * CHARACTER_SCALE, 0.8 * CHARACTER_SCALE);
      const hitPulse=Math.min(1,c.hitTimer/18);
      ctx.rotate((c.hitDir||1) * 1.484 * hitPulse);
      ctx.scale(1+hitPulse*0.12,1-hitPulse*0.18);
    }

    const gnomeLooks = [
      // 0 — Grumpy Red
      { hat:'#cc2525', hatShade:'#8e1515', brim:'#bb1818', coat:'#cc2222', coatShade:'#991111',
        belt:'#7a3800', buckle:'#d4a020', beard:'#eee8dc', beardShade:'#ccc5b2',
        skin:'#f2ca9a', blush:'#e09080', iris:'#2a4488', browStyle:0, mouthStyle:0, nose:5.2 },
      // 1 — Jolly Orange
      { hat:'#e07720', hatShade:'#a85510', brim:'#c86618', coat:'#2255cc', coatShade:'#163d99',
        belt:'#4a2e0e', buckle:'#c8a020', beard:'#f5f0e2', beardShade:'#d5cdb8',
        skin:'#f4c8a0', blush:'#e87a60', iris:'#2a6620', browStyle:1, mouthStyle:1, nose:4.8 },
      // 2 — Wizard Purple
      { hat:'#7733bb', hatShade:'#551a88', brim:'#6622a0', coat:'#228833', coatShade:'#166022',
        belt:'#220044', buckle:'#aaaaee', beard:'#d2ccde', beardShade:'#a8a0c0',
        skin:'#e8b890', blush:'#c07088', iris:'#8833bb', browStyle:2, mouthStyle:2, nose:4.6 },
      // 3 — Forest Green
      { hat:'#3a7730', hatShade:'#265220', brim:'#2d6025', coat:'#cc9900', coatShade:'#996600',
        belt:'#3a2208', buckle:'#c89030', beard:'#f0e8d0', beardShade:'#d4c8a8',
        skin:'#deb880', blush:'#c86858', iris:'#2e6622', browStyle:3, mouthStyle:3, nose:5.0 },
      // 4 — Mining Blue
      { hat:'#445577', hatShade:'#2e3d55', brim:'#374466', coat:'#7722bb', coatShade:'#551188',
        belt:'#282828', buckle:'#909090', beard:'#e8e0d0', beardShade:'#c8bfaa',
        skin:'#e8b878', blush:'#cc6050', iris:'#553322', browStyle:4, mouthStyle:4, nose:5.5 },
    ];

    const gl = gnomeLooks[(c.gnomeStyle||0)%5];
    const skin = c.hitTimer>0 ? '#e07040' : gl.skin;
    const bt = c.blinkTimer||0;
    const blinking = bt>5.0 && bt<5.2;
    const scratching = (c.noseScratchTimer||0) > 14.35;

    // ── Shadow ───────────────────────────────────────────
    ctx.fillStyle='rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(0,32,24,6,0,0,Math.PI*2); ctx.fill();

    // ── Curled pointy shoes ──────────────────────────────
    ctx.fillStyle='#3a2010';
    ctx.beginPath(); // left
    ctx.moveTo(-14,22); ctx.bezierCurveTo(-18,22,-23,26,-21,31);
    ctx.bezierCurveTo(-19,35,-10,33,-7,28); ctx.lineTo(-6,22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); // right
    ctx.moveTo(14,22); ctx.bezierCurveTo(18,22,23,26,21,31);
    ctx.bezierCurveTo(19,35,10,33,7,28); ctx.lineTo(6,22); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.13)'; // shoe sheen
    ctx.beginPath(); ctx.ellipse(-17,26,4,2,-0.4,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(17,26,4,2,0.4,0,Math.PI*2); ctx.fill();

    // ── Short legs ───────────────────────────────────────
    ctx.fillStyle='#4a3018';
    ctx.beginPath(); ctx.roundRect(-11,12,8,14,3); ctx.fill();
    ctx.beginPath(); ctx.roundRect(3,12,8,14,3); ctx.fill();

    // ── Round coat body ──────────────────────────────────
    ctx.fillStyle=gl.coat;
    ctx.beginPath();
    ctx.moveTo(-20,20);
    ctx.bezierCurveTo(-27,14,-27,-4,-20,-14);
    ctx.bezierCurveTo(-12,-20,12,-20,20,-14);
    ctx.bezierCurveTo(27,-4,27,14,20,20);
    ctx.closePath(); ctx.fill();
    // coat shadow side
    ctx.fillStyle=gl.coatShade;
    ctx.beginPath();
    ctx.moveTo(13,-18); ctx.bezierCurveTo(24,-10,27,6,22,18);
    ctx.lineTo(18,20); ctx.bezierCurveTo(22,10,22,-2,14,-16); ctx.closePath(); ctx.fill();
    // coat buttons
    ctx.fillStyle=gl.buckle;
    for(let i=0;i<3;i++){ ctx.beginPath(); ctx.arc(0,-3+i*7,1.8,0,Math.PI*2); ctx.fill(); }

    // ── Belt ─────────────────────────────────────────────
    ctx.fillStyle=gl.belt;
    ctx.beginPath(); ctx.roundRect(-20,8,40,6,2); ctx.fill();
    ctx.fillStyle=gl.buckle;
    ctx.beginPath(); ctx.roundRect(-5,7,10,8,2); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.roundRect(-4,8,4,3,1); ctx.fill();

    // ── Arms ─────────────────────────────────────────────
    ctx.fillStyle=gl.coat;
    if(scratching){
      ctx.save(); ctx.translate(16,0); ctx.rotate(-1.2);
      ctx.beginPath(); ctx.roundRect(-4,-16,8,20,4); ctx.fill(); ctx.restore();
      ctx.fillStyle=skin;
      ctx.beginPath(); ctx.ellipse(10,-14,4.5,4,0.3,0,Math.PI*2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.roundRect(-27,-2,10,18,5); ctx.fill();
      ctx.beginPath(); ctx.roundRect(17,-2,10,18,5); ctx.fill();
      ctx.fillStyle=skin;
      ctx.beginPath(); ctx.ellipse(-22,17,5,4,0.2,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(22,17,5,4,-0.2,0,Math.PI*2); ctx.fill();
    }

    // ── Head ─────────────────────────────────────────────
    ctx.fillStyle=skin;
    ctx.beginPath(); ctx.ellipse(0,-22,16,15,0,0,Math.PI*2); ctx.fill();
    // rosy cheeks
    ctx.fillStyle=gl.blush+'88';
    ctx.beginPath(); ctx.ellipse(-10,-21,6,4,0,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10,-21,6,4,0,0,Math.PI*2); ctx.fill();

    // ── Big bulbous nose ─────────────────────────────────
    ctx.fillStyle=gl.blush;
    ctx.beginPath(); ctx.arc(0,-20,gl.nose,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='rgba(255,210,200,0.45)'; // highlight
    ctx.beginPath(); ctx.ellipse(-gl.nose*0.4,-21,gl.nose*0.32,gl.nose*0.22,-0.4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='rgba(0,0,0,0.2)'; // nostrils
    ctx.beginPath(); ctx.ellipse(-1.8,-19.5,1.1,0.75,0.3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1.8,-19.5,1.1,0.75,-0.3,0,Math.PI*2); ctx.fill();

    // ── Eyes ─────────────────────────────────────────────
    const eyeW = nervous ? 6.72 : 4.8;
    const eyeH = nervous ? 5.88 : 4.2;
    ctx.fillStyle='#fffef5';
    ctx.beginPath(); ctx.ellipse(-7,-27,eyeW,eyeH,0,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7,-27,eyeW,eyeH,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=gl.iris;
    ctx.beginPath(); ctx.arc(-7,-27,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(7,-27,3,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#111';
    ctx.beginPath(); ctx.arc(-7,-27,1.6,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(7,-27,1.6,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.9)'; // glints
    ctx.beginPath(); ctx.arc(-7.8,-27.9,0.85,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(6.2,-27.9,0.85,0,Math.PI*2); ctx.fill();
    if(blinking){
      const lidH=5*(1-Math.abs((bt-5.1)/0.1));
      ctx.fillStyle=skin;
      ctx.beginPath(); ctx.ellipse(-7,-27,5.2,lidH,0,0,Math.PI); ctx.fill();
      ctx.beginPath(); ctx.ellipse(7,-27,5.2,lidH,0,0,Math.PI); ctx.fill();
    }

    if(nervous){
      ctx.fillStyle='rgba(120,210,255,0.92)';
      ctx.beginPath();
      ctx.moveTo(15,-38);
      ctx.quadraticCurveTo(20,-34,18,-27);
      ctx.quadraticCurveTo(13,-30,15,-38);
      ctx.fill();
      ctx.fillStyle='rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(16,-35,1.1,2.2,-0.3,0,Math.PI*2); ctx.fill();
    }

    // ── Eyebrows ─────────────────────────────────────────
    ctx.strokeStyle='rgba(70,40,20,0.85)'; ctx.lineWidth=2.4; ctx.lineCap='round';
    if(gl.browStyle===0){
      ctx.beginPath(); ctx.moveTo(-11,-32); ctx.lineTo(-3,-34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11,-32); ctx.lineTo(3,-34); ctx.stroke();
    } else if(gl.browStyle===1){
      ctx.beginPath(); ctx.moveTo(-11,-33); ctx.quadraticCurveTo(-7,-37,-3,-33); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3,-33); ctx.quadraticCurveTo(7,-37,11,-33); ctx.stroke();
    } else if(gl.browStyle===2){
      ctx.beginPath(); ctx.moveTo(-11,-32); ctx.quadraticCurveTo(-7,-38,-3,-34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3,-34); ctx.quadraticCurveTo(7,-38,11,-32); ctx.stroke();
    } else if(gl.browStyle===3){
      ctx.beginPath(); ctx.moveTo(-11,-32); ctx.quadraticCurveTo(-7,-34,-3,-32); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3,-32); ctx.quadraticCurveTo(7,-34,11,-32); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-11,-31); ctx.lineTo(-3,-32); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11,-31); ctx.lineTo(3,-32); ctx.stroke();
    }

    // ── Mouth ────────────────────────────────────────────
    ctx.strokeStyle='rgba(100,50,40,0.8)'; ctx.lineWidth=1.9; ctx.lineCap='round';
    if(gl.mouthStyle===0){
      ctx.beginPath(); ctx.arc(0,-11,4.5,0.35,Math.PI-0.35,true); ctx.stroke();
    } else if(gl.mouthStyle===1){
      ctx.beginPath(); ctx.arc(0,-13,5,0.1,Math.PI-0.1); ctx.stroke();
    } else if(gl.mouthStyle===2){
      ctx.beginPath(); ctx.moveTo(-4,-12); ctx.quadraticCurveTo(0,-13,5,-10); ctx.stroke();
    } else if(gl.mouthStyle===3){
      ctx.beginPath(); ctx.arc(0,-12,5,0.1,Math.PI-0.1); ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(0,-12,3.5,0.1,Math.PI-0.1); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-5,-12); ctx.quadraticCurveTo(0,-11,5,-12); ctx.stroke();
    }

    // ── GRAY BEARD — covers face ──────────────────────────
    // Main beard blob
    ctx.fillStyle='#ccc8c0';
    ctx.beginPath();
    ctx.moveTo(-19,-34);
    ctx.bezierCurveTo(-22,-27,-22,-11,-14,-1);         // left side down
    ctx.bezierCurveTo(-8,3,8,3,14,-1);                 // bottom rounded
    ctx.bezierCurveTo(22,-11,22,-27,19,-34);           // right side up
    ctx.closePath(); ctx.fill();

    // Beard depth — darker shadow on right side
    ctx.fillStyle='#a8a49c';
    ctx.beginPath();
    ctx.moveTo(14,-32); ctx.bezierCurveTo(20,-25,20,-12,14,-3);
    ctx.lineTo(10,-2); ctx.bezierCurveTo(16,-11,16,-24,10,-31);
    ctx.closePath(); ctx.fill();

    // Beard strands — lighter vertical streaks
    ctx.strokeStyle='rgba(255,255,255,0.28)'; ctx.lineWidth=1.4; ctx.lineCap='round';
    [[-6,-32,-8,-1],[-1,-32,0,0],[5,-32,6,-2],[10,-30,11,-5]].forEach(([x1,y1,x2,y2])=>{
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    });
    // Beard sheen highlight (top-left)
    ctx.fillStyle='rgba(255,255,255,0.2)';
    ctx.beginPath(); ctx.ellipse(-8,-27,5,7,-0.15,0,Math.PI*2); ctx.fill();
    // Bottom wispy tip
    ctx.fillStyle='#dedad2';
    ctx.beginPath();
    ctx.moveTo(-6,0); ctx.bezierCurveTo(-4,3,0,5,4,3);
    ctx.bezierCurveTo(8,2,8,-1,4,-3);
    ctx.bezierCurveTo(2,-1,0,1,-6,0);
    ctx.closePath(); ctx.fill();

    // ── Eyes peeking through the beard ───────────────────
    ctx.fillStyle='#fffef5';
    ctx.beginPath(); ctx.ellipse(-7,-27,4.8,4.2,0,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7,-27,4.8,4.2,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=gl.iris;
    ctx.beginPath(); ctx.arc(-7,-27,3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(7,-27,3,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#111';
    ctx.beginPath(); ctx.arc(-7,-27,1.6,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(7,-27,1.6,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(-7.8,-27.9,0.85,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(6.2,-27.9,0.85,0,Math.PI*2); ctx.fill();
    if(blinking){
      const lidH=5*(1-Math.abs((bt-5.1)/0.1));
      ctx.fillStyle='#ccc8c0';
      ctx.beginPath(); ctx.ellipse(-7,-27,5.2,lidH,0,0,Math.PI); ctx.fill();
      ctx.beginPath(); ctx.ellipse(7,-27,5.2,lidH,0,0,Math.PI); ctx.fill();
    }

    // ── Hat ──────────────────────────────────────────────
    ctx.fillStyle='rgba(0,0,0,0.2)'; // brim shadow
    ctx.beginPath(); ctx.ellipse(0,-33,22,5,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=gl.brim; // brim
    ctx.beginPath(); ctx.ellipse(0,-35,23,6,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=gl.hat; // cone
    ctx.beginPath();
    ctx.moveTo(-18,-35);
    ctx.bezierCurveTo(-14,-46,0,-70,0,-72);
    ctx.bezierCurveTo(0,-70,14,-46,18,-35);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle=gl.hatShade; // hat shadow side
    ctx.beginPath();
    ctx.moveTo(4,-68); ctx.bezierCurveTo(10,-50,16,-40,14,-36);
    ctx.lineTo(10,-36); ctx.bezierCurveTo(12,-40,8,-50,2,-66); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.14)'; // hat highlight
    ctx.beginPath();
    ctx.moveTo(-8,-64); ctx.bezierCurveTo(-13,-50,-17,-40,-14,-37);
    ctx.lineTo(-12,-37); ctx.bezierCurveTo(-12,-40,-8,-50,-4,-64); ctx.closePath(); ctx.fill();

    // ── HP pips above hat (only when gnome can take multiple hits) ──
    if(c.maxHp > 1){
      const pipR=5, pipGap=13;
      for(let i=0;i<c.maxHp;i++){
        const px=(i-(c.maxHp-1)/2)*pipGap, py=-82;
        ctx.beginPath(); ctx.arc(px,py,pipR,0,Math.PI*2);
        ctx.fillStyle = i<c.hp ? '#ff4444' : '#555';
        ctx.fill();
        ctx.strokeStyle='#fff'; ctx.lineWidth=1.2; ctx.stroke();
      }
    }

    if(c.burnTimer>0) drawBurnOverlay(34);
    if(c.frozen) drawFrozenOverlay(34);

    ctx.restore();
    return;
  }

  ctx.save();
  if(c.falling){
    ctx.translate(c.x, c.y);
    ctx.rotate(Math.sin(now/120)*0.5);
  } else {
    ctx.translate(c.x+(c.hitTimer>0?(Math.random()-.5)*6:0),c.y);
    const hitPulse=Math.min(1,c.hitTimer/18);
    ctx.rotate(Math.sin(now/38)*0.1*hitPulse);
    ctx.scale(1+hitPulse*0.14,1-hitPulse*0.12);
  }

  const catStyle = c.catStyle ?? 0;
  const catLooks = [
    { fur:'#d39a62', dark:'#9a6238', belly:'#f2d7b9', iris:'#2c5a38', inner:'#f2c7b0', stripe:'classic', tag:'#c4312d' },
    { fur:'#767676', dark:'#4f4f4f', belly:'#d9d9d9', iris:'#8bc34a', inner:'#efcfcf', stripe:'tabby', tag:'#0f8f66' },
    { fur:'#1f1f24', dark:'#050507', belly:'#757584', iris:'#ffd54a', inner:'#d6a3b5', stripe:'none', tag:'#6a48b8' },
    { fur:'#efe7d2', dark:'#c8b28d', belly:'#fff9ea', iris:'#4e7cc2', inner:'#eab7c8', stripe:'patch', tag:'#d67a00' },
    { fur:'#b56f2d', dark:'#744317', belly:'#f1c98b', iris:'#6fbe5c', inner:'#f0b79e', stripe:'tiger', tag:'#ad2f18' }
  ];
  const look = catLooks[catStyle % catLooks.length];
  const fur = c.hitTimer>0 ? '#d9774a' : look.fur;
  const furDark = c.hitTimer>0 ? '#9c4e2d' : look.dark;
  const jeans = '#3a63b8';
  const jeansDark = '#274988';

  ctx.fillStyle='rgba(0,0,0,.26)';
  ctx.beginPath(); ctx.ellipse(0,31,27,8,0,0,Math.PI*2); ctx.fill();

  // tail
  ctx.strokeStyle=furDark; ctx.lineWidth=6; ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(-18,6);
  ctx.quadraticCurveTo(-34,-6,-22,-18);
  ctx.stroke();
  ctx.strokeStyle='#f6d7b0'; ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(-20,4);
  ctx.quadraticCurveTo(-28,-3,-22,-12);
  ctx.stroke();

  // jeans / lower body - seated pose
  ctx.fillStyle=jeans;
  ctx.beginPath(); ctx.roundRect(-24,10,48,16,10); ctx.fill();
  ctx.fillStyle=jeansDark;
  ctx.fillRect(-1,10,2,16);
  ctx.fillRect(-24,20,48,3);

  // fat cat body - sitting
  ctx.fillStyle=fur;
  ctx.beginPath(); ctx.ellipse(0,3,29,22,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=look.belly;
  ctx.beginPath(); ctx.ellipse(0,10,17,11,0,0,Math.PI*2); ctx.fill();

  if(look.stripe==='tabby' || look.stripe==='tiger'){
    ctx.strokeStyle='rgba(40,20,10,0.28)'; ctx.lineWidth=2; ctx.lineCap='round';
    [[-13,-12,-12,16],[0,-15,0,18],[13,-11,12,16]].forEach(([x1,y1,x2,y2])=>{
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    });
  } else if(look.stripe==='patch'){
    ctx.fillStyle='rgba(210,130,70,0.55)';
    ctx.beginPath(); ctx.ellipse(-11,-2,9,7,-0.4,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12,8,7,5,0.3,0,Math.PI*2); ctx.fill();
  }

  // tucked sitting legs
  ctx.fillStyle=jeans;
  ctx.beginPath(); ctx.roundRect(-16,21,10,12,5); ctx.fill();
  ctx.beginPath(); ctx.roundRect(6,21,10,12,5); ctx.fill();
  ctx.fillStyle=furDark;
  ctx.beginPath(); ctx.ellipse(-11,33,8.5,4.5,0,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(11,33,8.5,4.5,0,0,Math.PI*2); ctx.fill();

  // front paws resting by the belly
  ctx.fillStyle=fur;
  ctx.beginPath(); ctx.roundRect(-22,7,8,14,5); ctx.fill();
  ctx.beginPath(); ctx.roundRect(14,7,8,14,5); ctx.fill();

  // head
  ctx.fillStyle=fur;
  ctx.beginPath(); ctx.arc(0,-18,19,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-16,-29); ctx.lineTo(-9,-46); ctx.lineTo(-1,-28); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(16,-29); ctx.lineTo(9,-46); ctx.lineTo(1,-28); ctx.closePath(); ctx.fill();
  ctx.fillStyle=look.inner;
  ctx.beginPath(); ctx.moveTo(-11,-29); ctx.lineTo(-8,-38); ctx.lineTo(-3,-28); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(11,-29); ctx.lineTo(8,-38); ctx.lineTo(3,-28); ctx.closePath(); ctx.fill();

  if(look.stripe==='tabby' || look.stripe==='tiger'){
    ctx.strokeStyle='rgba(35,20,10,0.35)'; ctx.lineWidth=1.8;
    [[-10,-31,-7,-22],[0,-35,0,-24],[10,-31,7,-22]].forEach(([x1,y1,x2,y2])=>{
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    });
  } else if(look.stripe==='patch'){
    ctx.fillStyle='rgba(180,115,65,0.65)';
    ctx.beginPath(); ctx.ellipse(9,-23,6,7,0.1,0,Math.PI*2); ctx.fill();
  } else if(look.stripe==='none'){
    ctx.fillStyle='rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.ellipse(-6,-25,8,5,-0.5,0,Math.PI*2); ctx.fill();
  }

  const faceMood = [
    { eyeY:-20, eyeRX:4.2, eyeRY:4.8, browTilt:1, mouth:'smirk', whiskerDrop:0 },
    { eyeY:-19, eyeRX:4.8, eyeRY:5.4, browTilt:-1, mouth:'blank', whiskerDrop:-1 },
    { eyeY:-20, eyeRX:3.5, eyeRY:4.2, browTilt:2, mouth:'grump', whiskerDrop:1 },
    { eyeY:-18, eyeRX:5.3, eyeRY:5.7, browTilt:0, mouth:'happy', whiskerDrop:-2 },
    { eyeY:-21, eyeRX:4.1, eyeRY:4.5, browTilt:3, mouth:'snarl', whiskerDrop:2 }
  ][catStyle % 5];

  // face
  ctx.fillStyle='#fff';
  ctx.beginPath(); ctx.ellipse(-6,faceMood.eyeY,faceMood.eyeRX,faceMood.eyeRY,0,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6,faceMood.eyeY,faceMood.eyeRX,faceMood.eyeRY,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=look.iris;
  ctx.beginPath(); ctx.arc(-6,faceMood.eyeY,2.2,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(6,faceMood.eyeY,2.2,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#111';
  ctx.beginPath(); ctx.arc(-5.5,faceMood.eyeY,1.1,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(6.5,faceMood.eyeY,1.1,0,Math.PI*2); ctx.fill();

  const bt=c.blinkTimer||0;
  const blinking=bt>5.0 && bt<5.2;
  if(blinking){
    const lidH=5*(1-Math.abs((bt-5.1)/0.1));
    ctx.fillStyle=fur;
    ctx.beginPath(); ctx.ellipse(-6,faceMood.eyeY-1,faceMood.eyeRX+0.2,lidH,0,Math.PI,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6,faceMood.eyeY-1,faceMood.eyeRX+0.2,lidH,0,Math.PI,Math.PI*2); ctx.fill();
  }

  ctx.fillStyle='#ff9aa5';
  ctx.beginPath(); ctx.arc(0,-14,3,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle=furDark; ctx.lineWidth=1.7; ctx.lineCap='round';
  if(faceMood.mouth==='blank'){
    ctx.beginPath(); ctx.moveTo(-3,-9); ctx.lineTo(3,-9); ctx.stroke();
  } else if(faceMood.mouth==='grump'){
    ctx.beginPath(); ctx.moveTo(-4,-8); ctx.lineTo(0,-10); ctx.lineTo(4,-8); ctx.stroke();
  } else if(faceMood.mouth==='happy'){
    ctx.beginPath(); ctx.arc(0,-10,4,0.2,Math.PI-0.2); ctx.stroke();
  } else if(faceMood.mouth==='snarl'){
    ctx.beginPath(); ctx.moveTo(-4,-8); ctx.lineTo(0,-5); ctx.lineTo(4,-8); ctx.stroke();
    ctx.strokeStyle='#fff4de'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(-1.5,-6.4); ctx.lineTo(-0.7,-4.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1.5,-6.4); ctx.lineTo(0.7,-4.5); ctx.stroke();
    ctx.strokeStyle=furDark; ctx.lineWidth=1.7;
  } else {
    ctx.beginPath(); ctx.moveTo(-3,-10); ctx.lineTo(0,-8); ctx.lineTo(3,-10); ctx.stroke();
  }

  ctx.beginPath(); ctx.moveTo(-10,faceMood.eyeY-6-faceMood.browTilt*0.4); ctx.lineTo(-2,faceMood.eyeY-7+faceMood.browTilt*0.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10,faceMood.eyeY-6-faceMood.browTilt*0.4); ctx.lineTo(2,faceMood.eyeY-7+faceMood.browTilt*0.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4,-14+faceMood.whiskerDrop); ctx.lineTo(-14,-16+faceMood.whiskerDrop); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4,-12+faceMood.whiskerDrop*0.5); ctx.lineTo(-14,-11+faceMood.whiskerDrop*0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4,-14+faceMood.whiskerDrop); ctx.lineTo(14,-16+faceMood.whiskerDrop); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4,-12+faceMood.whiskerDrop*0.5); ctx.lineTo(14,-11+faceMood.whiskerDrop*0.5); ctx.stroke();

    if(catStyle===1){
    ctx.strokeStyle='#fff'; ctx.lineWidth=1.1;
    ctx.beginPath(); ctx.moveTo(-2,-14); ctx.lineTo(2,-14); ctx.stroke();
  } else if(catStyle===2){
    ctx.fillStyle='#f5f5f5';
    ctx.beginPath(); ctx.arc(-12,-18,1.2,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(12,-18,1.2,0,Math.PI*2); ctx.fill();
  } else if(catStyle===4){
    ctx.strokeStyle='rgba(80,35,10,0.45)'; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.moveTo(-18,3); ctx.lineTo(-9,-1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18,3); ctx.lineTo(9,-1); ctx.stroke();
  }

  // Levi's-style jeans tag
  ctx.fillStyle=look.tag;
  ctx.beginPath(); ctx.roundRect(10,8,6,4,1); ctx.fill();
  ctx.fillStyle='#fff';
    ctx.font='bold 4px Arial';
    ctx.textAlign='center';
    ctx.fillText('L',13,11.3);

    if(c.burnTimer>0) drawBurnOverlay(32);
    if(c.frozen) drawFrozenOverlay(32);

    ctx.restore();
}

// ── TRAJECTORY ───────────────────────────────────────
function drawTrajectory(){
  if(!S.dragging) return;
  const dx=SX-S.pullX,dy=SY-S.pullY;
  const dist2=Math.hypot(dx,dy);
  const t2=dist2/MAXPULL;
  const ps2=(0.17+t2*0.13)*0.75;  // linear: starts strong ~0.13, full pull ~0.23
  const nx=dist2>0?dx/dist2:0, ny=dist2>0?dy/dist2:0;
  let px=S.pullX,py=S.pullY,pvx=nx*dist2*ps2,pvy=ny*dist2*ps2;
  for(let i=0;i<90;i++){
    px+=pvx; py+=pvy; pvy+=GRAV;
    if(py>GY||px>W) break;
    ctx.save(); ctx.globalAlpha=(1-i/90)*.65; ctx.fillStyle='#fff';
    ctx.beginPath(); ctx.arc(px,py,Math.max(.5,3.5-i*.038),0,Math.PI*2); ctx.fill(); ctx.restore();
  }
  // power bar above slingshot
  const bw=60, bh=8, bx=SX-bw/2, by=SY-30;
  ctx.save();
  ctx.fillStyle='rgba(0,0,0,0.5)';
  ctx.beginPath(); ctx.roundRect(bx,by,bw,bh,4); ctx.fill();
  const col=t2<0.4?'#44cc44':t2<0.75?'#ffaa00':'#ff3333';
  ctx.fillStyle=col;
  ctx.beginPath(); ctx.roundRect(bx,by,bw*Math.min(t2,1),bh,4); ctx.fill();
  ctx.fillStyle='#fff'; ctx.font='bold 9px sans-serif'; ctx.textAlign='center';
  ctx.fillText('POWER',SX,by-2);
  ctx.restore();
}

function updateAimReactions(){
  if(!S.cavemen) return;
  if(!(S.phase==='aim' && S.dragging)){
    S.cavemen.forEach(c=>{ c.nervous = false; });
    return;
  }

  const dx=SX-S.pullX,dy=SY-S.pullY;
  const dist2=Math.hypot(dx,dy);
  const t2=dist2/MAXPULL;
  const ps2=(0.17+t2*0.13)*0.75;
  const nx=dist2>0?dx/dist2:0, ny=dist2>0?dy/dist2:0;
  let px=S.pullX, py=S.pullY, pvx=nx*dist2*ps2, pvy=ny*dist2*ps2;
  const threatened = new Set();

  for(let i=0;i<90;i++){
    px+=pvx; py+=pvy; pvy+=GRAV;
    if(py>GY||px>W) break;
    S.cavemen.forEach((c, idx)=>{
      if(!c.alive) return;
      if(Math.hypot(px-c.x, py-c.y) < 60){
        threatened.add(idx);
      }
    });
  }

  S.cavemen.forEach((c, idx)=>{
    c.nervous = threatened.has(idx);
  });
}

// ── EGG PHYSICS ──────────────────────────────────────
function startScream(egg) {
  try {
    unlockAC();
    const osc = AC.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 280;

    // "AAAA" vowel — two formant bandpass filters
    const f1 = AC.createBiquadFilter();
    f1.type = 'bandpass'; f1.frequency.value = 850; f1.Q.value = 5;
    const f2 = AC.createBiquadFilter();
    f2.type = 'bandpass'; f2.frequency.value = 1400; f2.Q.value = 6;

    // Slight vibrato for panic
    const lfo = AC.createOscillator();
    lfo.type = 'sine'; lfo.frequency.value = 7;
    const lfoG = AC.createGain(); lfoG.gain.value = 9;
    lfo.connect(lfoG); lfoG.connect(osc.frequency);

    const env = AC.createGain();
    env.gain.setValueAtTime(0, AC.currentTime);
    env.gain.linearRampToValueAtTime(0.12, AC.currentTime + 0.05);

    osc.connect(f1); osc.connect(f2);
    f1.connect(env); f2.connect(env);
    connectToOutput(env);

    osc.start(); lfo.start();

    egg.screamOsc = osc;
    egg.screamLfo = lfo;
    egg.screamEnv = env;
  } catch(e) {}
}

function stopScream(egg) {
  try {
    if (!egg.screamEnv) return;
    egg.screamEnv.gain.cancelScheduledValues(AC.currentTime);
    egg.screamEnv.gain.setValueAtTime(egg.screamEnv.gain.value, AC.currentTime);
    egg.screamEnv.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 0.25);
    setTimeout(() => {
      try { egg.screamOsc.stop(); egg.screamLfo.stop(); } catch(e) {}
    }, 300);
    egg.screamEnv = null;
  } catch(e) {}
}

function cleanupActiveEggAudio() {
  if (S.egg) stopScream(S.egg);
}

function launchEgg(vx,vy){
  // record where the bands were at release (egg tip positions)
  S.bandAnim = {
    t:  0,
    lx: S.pullX - 9,  ly: S.pullY,
    rx: S.pullX + 9,  ry: S.pullY,
  };
  S.shotCount = (S.shotCount||0) + 1;
  if((S.powerEggShotsLeft||0) <= 0){
    const triggered = getPowerEggTypeForShot(S.shotCount);
    if(triggered){
      S.currentPowerEggType = triggered;
      S.powerEggShotsLeft = 3;
    } else {
      S.currentPowerEggType = null;
    }
  }
  const eggType = (S.powerEggShotsLeft||0) > 0 ? S.currentPowerEggType : null;
  if((S.powerEggShotsLeft||0) > 0){
    S.powerEggShotsLeft--;
    if(S.powerEggShotsLeft<=0){
      S.currentPowerEggType = null;
    }
  }
  S.egg={x:S.pullX,y:S.pullY,vx,vy,r:getEggRadius(),cracks:0,shakeTmr:0,bounces:0,trail:[],active:true,ouchedOnce:false,powerType:eggType};
  S.eggs--; S.phase='flying'; updateHUD();
  startScream(S.egg);
}

function crackEgg(x,y,big){
  S.egg.cracks=Math.min(2,S.egg.cracks+1);
  S.egg.shakeTmr=14;
  spawnP(x,y,['#f5c842','#e8a800','#fffde0'],big?16:10,true,big);
}

const MOON_X=780, MOON_Y=70, MOON_R=36;

function settle(){
  S.phase='settle';
  S.settleTimer=28;
  if(S.cavemen){
    S.cavemen.forEach(c=>{
      c.nervous = false;
      if(c.kind==='bossgnome' && c.alive){
        c.missTimer = 3.0;
        c.missPopupTimer = 0.8;
      }
    });
  }
}

// Returns true when egg overlaps the gnome body OR hat.
// Also sets _hitY on the caveman so impact effects appear at the right height.
function eggHitsGnome(e, c, bodyR, hatR){
  const bodyHit = Math.hypot(e.x-c.x, e.y-(c.y+4))  < e.r+bodyR;
  const hatHit  = Math.hypot(e.x-c.x, e.y-(c.y-53)) < e.r+hatR;
  const crownHit = c.kind==='bossgnome' && Math.hypot(e.x-c.x, e.y-(c.y-86)) < e.r + Math.max(hatR*0.72, 16);
  c._hitY = crownHit ? c.y-82 : (hatHit ? c.y-50 : c.y-10);
  c._hitPart = crownHit ? 'crown' : (hatHit ? 'hat' : (bodyHit ? 'body' : null));
  return bodyHit || hatHit || crownHit;
}

function updateEgg(dt){
  const e=S.egg; if(!e||!e.active) return;
  const now = performance.now();
  const powerMult = getEggPowerMultiplier();
  const bigEgg = powerMult > 1;
  const fireEgg = e.powerType === 'fire';
  const iceEgg = e.powerType === 'ice';
  const rubberEgg = e.powerType === 'rubber';

  // Update scream pitch based on current speed
  if(e.screamOsc){
    const speed = Math.hypot(e.vx, e.vy);
    const pitch = 80 + speed * 9; // slow=80Hz groan, fast=~350Hz shriek
    e.screamOsc.frequency.setTargetAtTime(pitch, AC.currentTime, 0.05);
  }

  if(e.shakeTmr>0) e.shakeTmr-=dt*60;
  e.trail.push({x:e.x,y:e.y,a:1});
  if(e.trail.length>22) e.trail.shift();
  e.trail.forEach(t=>t.a-=.06*dt*60);
  e.vy += GRAV*dt*60;
  e.x += e.vx*dt*60;
  e.y += e.vy*dt*60;
  if(fireEgg){
    e.vx += Math.sin(now/70 + e.y*0.03) * 0.016*dt*60;
    e.trail.push({x:e.x-e.vx*1.2,y:e.y-e.vy*0.45,a:1,color:'#ff6a18',r:e.r*0.5});
    e.trail.push({x:e.x-e.vx*0.78,y:e.y-e.vy*0.25,a:0.9,color:'#ffd15a',r:e.r*0.32});
    if(e.trail.length>30) e.trail.shift();
    if(Math.random()<0.85) spawnP(e.x-e.vx*0.5,e.y,['#ffd36a','#ff9a24','#ff5a18','#ff2e12'],2,true,false);
  } else if(iceEgg){
    e.x += Math.sin(now/8 + e.y*0.15) * 0.65*dt*60;
    e.y += Math.cos(now/10 + e.x*0.12) * 0.45*dt*60;
    if(Math.random()<0.4) spawnP(e.x,e.y,['#effcff','#c6ecff','#8fd4ff'],1,false,false);
  } else if(rubberEgg){
    e.y += Math.sin(now/34 + e.x*0.03) * 0.18*dt*60;
    e.vx += Math.sin(now/70 + e.y*0.02) * 0.01*dt*60;
  }

  // ── Moon hit detection ────────────────────────────
  const m=S.moon;
  if(!m.falling&&!m.gone&&Math.hypot(e.x-m.x, e.y-m.y)<e.r+m.r){
    m.falling=true; m.vy=1.5;
    stopScream(e);
    addPopup(m.x, m.y-55,'🌕 MOON DOWN!!','#ffe066',true);
    spawnP(m.x,m.y,['#fff8c0','#ffe066','#ffcc00','#ffffff'],28,false,true);
    addShake(18); updateHUD();
    // bounce egg off
    e.vy=Math.abs(e.vy)*-0.6; e.vx*=0.5;
  }

  if(e.y+e.r>=GY){
    const impactSpeed = Math.hypot(e.vx,e.vy);
    e.y=GY-e.r;
    e.vy*=bigEgg ? -0.45 : -.3;
    e.vx*=bigEgg ? 0.78 : .65;
    e.bounces++;
    crackEgg(e.x,e.y,false); stopScream(e); if(!e.ouchedOnce){ playOuch(); e.ouchedOnce=true; } playWoodCrack();
    if(impactSpeed > 8){
      addGroundCrater(e.x, Math.min(bigEgg ? 4.4 : 2.8, impactSpeed/(bigEgg ? 5.2 : 8)));
    }
    if(e.bounces>2||Math.abs(e.vy)<.7){stopScream(e);e.active=false;settle();}
  }
  if(e.x+e.r<0){ e.x=W+e.r; } // wrap left→right
  if(e.x-e.r>W){ e.x=-e.r; } // wrap around!
  if(e.y>H+80){stopScream(e);e.active=false;settle();}

  // ── Flew off top → redirect down onto a caveman ──
  if(e.y < -120 && !e.returning){
    e.returning = true;
    const targets = S.cavemen.filter(c=>c.alive);
    const target  = targets.length > 0
      ? targets[Math.floor(Math.random()*targets.length)]
      : { x: 650, y: GY - 60 };
    // reposition above the target, falling fast
    e.x  = target.x + (Math.random()-0.5)*30;
    e.y  = -60;
    e.vx = (target.x - e.x) * 0.08;
    e.vy = 6 + Math.random()*3;
    e.trail = [];
    addPopup(e.x, 40, '👀 COMING BACK!', '#ff4444', true);
  }

  S.blocks.forEach(b=>{
    if(b.hp<=0) return;
    if(
      b.hitCooldown<=0 &&
      e.x+e.r>b.x &&
      e.x-e.r<b.x+b.w &&
      e.y+e.r>b.y-b.h &&
      e.y-e.r<b.y
    ){
      const spd=Math.hypot(e.vx,e.vy);
      let dmgAmt=spd>20?5:spd>16?4:spd>12?3:spd>8?2:1;
      dmgAmt=Math.max(1,Math.ceil(dmgAmt*powerMult));
      b.hp=Math.max(0,b.hp-dmgAmt); crackEgg(e.x,e.y,true); stopScream(e); if(!e.ouchedOnce){ playOuch(); e.ouchedOnce=true; }
      spawnP(e.x,e.y,fireEgg?['#ffcf66','#ff7a1a','#ff3d10']:iceEgg?['#d8f5ff','#99d8ff','#7cb6f3']:['#c8a060','#8b5a2b'],dmgAmt*5,false,dmgAmt>1);
      b.hitCooldown=4;
      const splashRange = spd>24 ? (bigEgg ? 190 : 130) : spd>18 ? (bigEgg ? 135 : 92) : (bigEgg && spd>12 ? 92 : 0);
      if(splashRange>0){
        const sideDmg = bigEgg ? (spd>24 ? 5 : spd>18 ? 4 : 3) : (spd>24 ? 2 : 1);
        const maxNeighbors = bigEgg ? 3 : ((spd>24) ? 2 : 1);
        const bx = b.x + b.w/2;
        const by = b.y - b.h/2;
        S.blocks
          .filter(n =>
            n!==b &&
            n.hp>0 &&
            n.hitCooldown<=0 &&
            Math.hypot((n.x+n.w/2)-bx, (n.y-n.h/2)-by) <= splashRange
          )
          .sort((n1,n2) =>
            Math.hypot((n1.x+n1.w/2)-bx, (n1.y-n1.h/2)-by) -
            Math.hypot((n2.x+n2.w/2)-bx, (n2.y-n2.h/2)-by)
          )
          .slice(0, maxNeighbors)
          .forEach(n => {
            n.hp = Math.max(0, n.hp - sideDmg);
            n.hitCooldown = 4;
            spawnP(n.x+n.w/2, n.y-n.h/2, ['#c8a060','#8b5a2b'], Math.max(4, sideDmg*3), false, sideDmg>1);
            if(n.hp<=0){
              addPopup(n.x+n.w/2, n.y-n.h-10, SMASH_WORDS[Math.floor(Math.random()*SMASH_WORDS.length)], '#f5a623', true);
              spawnP(n.x+n.w/2, n.y-n.h/2, ['#f5a623','#ffe','#ff8800'], 16, true, true);
            }
          });
      }

      // Very hard shots can punch through a wooden box and tag a caveman behind it.
      if(spd>(bigEgg?7.5:15)){
        S.cavemen.forEach(c=>{
          if(!c.alive || c.hitCooldown>0) return;
          if(eggHitsGnome(e, c, bigEgg?50:28, bigEgg?38:20)){
            c.hp--;
            c.hitDir = e.x < c.x ? 1 : -1;
            c.hitTimer=18;
            c.hitCooldown=6;
            spawnImpact(c.x, c._hitY, c.kind==='gnome' ? '#ffd27a' : '#ff9a6b', 32);
            if(c.hp<=0){
              if(c.kind==='gnome'){
                c.falling = true;
                c.vx = e.vx * 0.22;
                c.vy = -2.8;
                c.hitTimer = 24;
                spawnP(c.x,c.y,['#f5c842','#fff','#ff4444','#f5a623'],22,true,true);
                addShake(16);
                playDeathWail();
              } else {
                c.alive=false;
                spawnP(c.x,c.y,['#f5c842','#fff','#ff4444','#f5a623'],28,true,true);
                S.flashTimer=14;
                S.flashColor='#ff440055';
                addShake(20);
                playDeathWail();
              }
            } else {
              playHitGrunt();
            }
          }
        });
      }

      if(b.hp<=0){
        addPopup(b.x+b.w/2,b.y-b.h-10,SMASH_WORDS[Math.floor(Math.random()*SMASH_WORDS.length)],'#f5a623',true);
        spawnP(b.x+b.w/2,b.y-b.h/2,['#f5a623','#ffe','#ff8800'],22,true,true);
        addShake(10); playUmkh();
      } else { playWoodCrack(); }
      Math.abs(e.x-(b.x+b.w/2))>Math.abs(e.y-(b.y-b.h/2))
        ? (e.vx*=bigEgg?-0.72:-0.5)
        : (e.vy*=bigEgg?-0.62:-0.4);
      updateHUD();
    }
  });

  S.cavemen.forEach(c=>{
    if(!c.alive) return;
    if(c.hitCooldown<=0 && eggHitsGnome(e, c, bigEgg?30:22, bigEgg?22:16)){
      crackEgg(e.x,e.y,true); stopScream(e); if(!e.ouchedOnce){ playOuch(); e.ouchedOnce=true; }
      c.hitDir = e.x < c.x ? 1 : -1;
      c.hitCooldown=6;
      c.hp--;
      c.hitTimer=18;
      if(fireEgg){
        c.burnTimer = 1.4;
        spawnImpact(c.x, c._hitY, '#ff9b52', 34);
      } else if(iceEgg){
        c.frozen = true;
        c.frozenTimer = 1.4;
        spawnImpact(c.x, c._hitY, '#8ed9ff', 34);
      } else {
        spawnImpact(c.x, c._hitY, c.kind==='gnome' ? '#ffd27a' : '#ff9a6b', 32);
      }
      if(c.hp<=0){
        if(c.kind==='gnome'){
          c.falling = true;
          c.vx = e.vx * 0.24;
          c.vy = -3.1;
          c.hitTimer = 24;
          spawnP(c.x,c.y,['#f5c842','#fff','#ff4444','#f5a623'],22,true,true);
          addShake(16);
          playDeathWail();
        } else {
          c.alive=false;
          spawnP(c.x,c.y,['#f5c842','#fff','#ff4444','#f5a623'],28,true,true);
          S.flashTimer=14; S.flashColor='#ff440055';
          addShake(20); playDeathWail();
        }
      } else { playHitGrunt(); }
      e.vx*=bigEgg?-0.15:-0.25;
      e.vy*=bigEgg?-0.18:-0.3;
      updateHUD();
    }
  });
}

function drawTrail(){
  if(!S.egg) return;
  S.egg.trail.forEach((t,i)=>{
    if(t.a<=0) return;
    ctx.save();
    ctx.globalAlpha=t.a*.45;
    ctx.fillStyle=t.color||'#f5e6a0';
    ctx.beginPath();
    ctx.arc(t.x,t.y,t.r||((i/S.egg.trail.length)*7),0,Math.PI*2);
    ctx.fill();
    ctx.restore();
  });
}

// ── TIMER ────────────────────────────────────────────
function updateTimer(dt){
  if(document.getElementById('practiceMode')?.checked)return;
  if(S.phase==='over') return;
  const prev=Math.ceil(S.timeLeft);
  S.timeLeft=Math.max(0,S.timeLeft-dt);
  const cur=Math.ceil(S.timeLeft);
  if(cur<prev&&cur>0) playDrumTick(cur<=8);
  if(S.timeLeft<=0){ S.phase='over'; endGame(false,'⏰ TIME\'S UP!','Time ran out!'); }
}

function tickCombo(){}

// ── OVERLAYS ─────────────────────────────────────────
function endGame(win,title,extra){
  cleanupActiveEggAudio();
  S.phase='over';
  nextLvlFlag=win&&S.lvl<MAX_LEVEL;
  if(win && S.lvl===MAX_LEVEL){
    setTimeout(showEnding,600);
    return;
  }
  const btn=nextLvlFlag?'▶ Next Level!':'🔄 Try Again!';
  const nextLevel=nextLvlFlag?S.lvl+1:null;
  showOverlay(title,extra,btn,nextLevel);
}
function showOverlay(t,tx,b,nextLevel){
  document.getElementById('ovTitle').textContent=t;
  
  // Add next level info if advancing
  let fullHTML = tx;
  if(nextLevel){
    fullHTML = tx + (tx ? '<br><br>' : '') + `<span class="next-level">📍 Next: Level ${nextLevel}</span>`;
  }
  document.getElementById('ovText').innerHTML=fullHTML;
  
  document.getElementById('restartBtn').textContent=b;
  document.getElementById('overlay').classList.add('show');
}
// ── RECIPES (every 5 levels) ─────────────────────────
const RECIPES = {
  5:  { emoji:'🍳', title:'3-Minute Scramble', subtitle:'Quick ADHD-friendly fuel ⚡',
        ingredients:['2 eggs','1 slice bread (toasted)','1 slice cheese','Hot sauce (optional)','Pinch of salt'],
        steps:['Crack eggs into pan on medium heat.','Scramble until eggs are firm; egg dishes should reach 71°C / 160°F. Add salt.','Cheese on top, lid on for 30 sec.','Serve on toast. Done.'] },
  10: { emoji:'🥫', title:'Cave Warrior Tuna Bowl', subtitle:'3 min, no cooking needed 🏆',
        ingredients:['1 pouch tuna (90g)','½ cup instant rice (microwaved)','1 tbsp soy sauce','½ tsp sesame oil','Cucumber slices'],
        steps:['Microwave rice 90 seconds.','Drain tuna, mix with soy + oil.','Put tuna on rice.','Add cucumber. Eat immediately.'] },
  15: { emoji:'🍌', title:'Prehistoric PB Wrap', subtitle:'Zero cooking, pure energy 💪',
        ingredients:['1 tortilla','2 tbsp peanut butter','1 banana','1 tsp honey','Dash of cinnamon'],
        steps:['Spread PB on tortilla.','Lay banana along one edge.','Drizzle honey + cinnamon.','Roll it up. Eat like a caveman.'] },
  20: { emoji:'🎂', title:'2-Minute ADHD Mug Cake', subtitle:'One mug. One microwave. Done. 🍫',
        ingredients:['3 tbsp flour','3 tbsp sugar','2 tbsp cocoa powder','1 egg','3 tbsp milk','3 tbsp vegetable oil','Pinch of salt'],
        steps:['Mix all dry ingredients in a large mug.','Add egg, milk, and oil. Stir well.','Use a microwave-safe mug. Microwave in short bursts until cooked throughout to 71°C / 160°F; raw flour and egg must be fully cooked.','Let stand and cool before eating; the mug and cake will be hot.'] }
};

let recipeCallback=null;

function showRecipe(lvl,onDone){
  const r=RECIPES[lvl]; if(!r){onDone();return;}
  recipeCallback=onDone;
  document.getElementById('recipeEmoji').textContent=r.emoji;
  document.getElementById('recipeTitle').textContent=r.title;
  document.getElementById('recipeSubtitle').textContent=r.subtitle;
  document.getElementById('recipeIngredients').innerHTML=r.ingredients.map(i=>`<li>${i}</li>`).join('');
  document.getElementById('recipeSteps').innerHTML=r.steps.map(s=>`<li>${s}</li>`).join('');
  document.getElementById('recipeOverlay').classList.add('show');
}

function dismissRecipe(){
  document.getElementById('recipeOverlay').classList.remove('show');
  if(recipeCallback){recipeCallback();recipeCallback=null;}
}

// ── LEVEL 20 WIN ENDING ───────────────────────────────
let endingRAF=null, endingStartTime=null;

function showEnding(){
  document.getElementById('endingOverlay').classList.add('show');
  endingStartTime=performance.now();
  const ec=document.getElementById('endingCanvas');
  const ectx=ec.getContext('2d');
  function animateEnding(ts){
    const t=(ts-endingStartTime)/1000;
    drawEndingEgg(ectx,t,ec.width,ec.height);
    endingRAF=requestAnimationFrame(animateEnding);
  }
  endingRAF=requestAnimationFrame(animateEnding);
}

function drawEndingEgg(c,t,w,h){
  c.clearRect(0,0,w,h);
  const cx=w/2-30, cy=h/2+20, r=55;
  const glassAlpha=Math.max(0,1-t/1.0);
  const glassY=-t*50;

  // shell
  const eg=c.createRadialGradient(cx-r*.28,cy-r*.38,r*.08,cx,cy,r*1.08);
  eg.addColorStop(0,'#ffffff'); eg.addColorStop(0.55,'#f4f0e8'); eg.addColorStop(1,'#ddd8cc');
  c.fillStyle=eg; c.beginPath(); c.ellipse(cx,cy,r*.82,r,0,0,Math.PI*2); c.fill();
  c.strokeStyle='rgba(0,0,0,0.10)'; c.lineWidth=1.5;
  c.beginPath(); c.ellipse(cx,cy,r*.82,r,0,0,Math.PI*2); c.stroke();

  // shine
  c.fillStyle='rgba(255,255,255,0.65)';
  c.beginPath(); c.ellipse(cx-r*.28,cy-r*.38,r*.22,r*.13,-.5,0,Math.PI*2); c.fill();

  // eyes wide open looking at player
  c.fillStyle='rgba(245,242,238,0.95)';
  c.beginPath(); c.ellipse(cx-16,cy-10,13,13,0,0,Math.PI*2); c.fill();
  c.beginPath(); c.ellipse(cx+16,cy-10,13,13,0,0,Math.PI*2); c.fill();
  c.fillStyle='rgba(80,105,70,0.92)';
  c.beginPath(); c.arc(cx-16,cy-10,9,0,Math.PI*2); c.fill();
  c.beginPath(); c.arc(cx+16,cy-10,9,0,Math.PI*2); c.fill();
  c.fillStyle='rgba(10,5,5,0.95)';
  c.beginPath(); c.arc(cx-16,cy-10,5,0,Math.PI*2); c.fill();
  c.beginPath(); c.arc(cx+16,cy-10,5,0,Math.PI*2); c.fill();
  c.fillStyle='rgba(255,255,255,0.9)';
  c.beginPath(); c.arc(cx-18,cy-13,2,0,Math.PI*2); c.fill();
  c.beginPath(); c.arc(cx+14,cy-13,2,0,Math.PI*2); c.fill();

  // warm smile
  c.strokeStyle='rgba(80,50,40,0.7)'; c.lineWidth=3; c.lineCap='round';
  c.beginPath(); c.arc(cx,cy+10,12,0.2,Math.PI-0.2); c.stroke();

  // nose
  c.fillStyle='rgba(190,160,135,0.5)';
  c.beginPath(); c.ellipse(cx,cy+2,9,5,0,0,Math.PI*2); c.fill();

  // glasses floating off upward
  if(glassAlpha>0.01){
    c.save(); c.globalAlpha=glassAlpha; c.translate(0,glassY);
    c.strokeStyle='rgba(48,44,42,0.92)'; c.lineWidth=2.5; c.lineJoin='round';
    c.beginPath(); c.roundRect(cx-28,cy-14,25,18,3); c.stroke();
    c.beginPath(); c.roundRect(cx+3,cy-14,25,18,3); c.stroke();
    c.beginPath(); c.moveTo(cx-1,cy-5); c.lineTo(cx+1,cy-5); c.stroke();
    c.beginPath(); c.moveTo(cx-28,cy-7); c.lineTo(cx-42,cy-5); c.stroke();
    c.beginPath(); c.moveTo(cx+28,cy-7); c.lineTo(cx+42,cy-5); c.stroke();
    c.restore();
  }

  // speech bubble (fades in after 1s)
  const bAlpha=Math.min(1,Math.max(0,(t-1.0)/0.7));
  if(bAlpha>0.01){
    c.save(); c.globalAlpha=bAlpha;
    const bx=cx+r*.6+10, by=cy-r*0.9;
    const bw=210, bh=88;
    // bubble
    c.fillStyle='#fffff8'; c.strokeStyle='#999'; c.lineWidth=2;
    c.beginPath(); c.roundRect(bx,by-bh,bw,bh,12); c.fill(); c.stroke();
    // tail
    c.beginPath(); c.moveTo(bx+8,by); c.lineTo(cx+r*.5,cy-r*.4); c.lineTo(bx+28,by);
    c.closePath(); c.fillStyle='#fffff8'; c.fill();
    c.strokeStyle='#999'; c.lineWidth=2;
    c.beginPath(); c.moveTo(bx+8,by); c.lineTo(cx+r*.5,cy-r*.4); c.lineTo(bx+28,by); c.stroke();
    // text
    c.fillStyle='#222'; c.font='bold 14px Boogaloo,cursive'; c.textAlign='left';
    ['Wow! You are probably','the first person ever','to complete this!'].forEach((l,i)=>{
      c.fillText(l,bx+12,by-bh+24+i*20);
    });
    c.restore();
  }
}

function startFromBeginning(){
  cleanupActiveEggAudio();
  document.getElementById('endingOverlay').classList.remove('show');
  if(endingRAF){cancelAnimationFrame(endingRAF);endingRAF=null;}
  initGame(1); startLoop();
}

function nextLevel(){
  cleanupActiveEggAudio();
  document.getElementById('overlay').classList.remove('show');
  unlockAC();
  // on fail: stay on same level. on win: go to next
  const lvl=nextLvlFlag?Math.min(S.lvl+1,MAX_LEVEL):S.lvl;
  initGame(lvl);
  startLoop();
}

function exitGame(){
  // stop sounds and fullscreen before leaving
  try { cleanupActiveEggAudio(); } catch(e) {}
  try { if (isFullscreenActive()) {
    if (document.exitFullscreen) document.exitFullscreen();
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
  } } catch(e) {}
  try { AC.suspend(); } catch(e) {}

  // Back to where the player came from (e.g. the meal tool), otherwise the homepage
  const cameFromSite = document.referrer && new URL(document.referrer).origin === window.location.origin;
  if (cameFromSite && history.length > 1) {
    history.back();
  } else {
    window.location.href = '/';
  }
}

// ── RENDER POPUPS / TIMER BAR ─────────────────────────
function drawPopups(dt){
  S.popups=S.popups.filter(p=>p.life>0);
  S.popups.forEach(p=>{
    p.y+=p.vy*dt*60; p.vy*=Math.pow(0.96, dt*60); p.life-=.010*dt*60;
    ctx.save(); ctx.globalAlpha=Math.min(1,p.life*2);
    ctx.font=`${p.big?'bold 28px':'22px'} 'Boogaloo',cursive`;
    ctx.textAlign='center';
    if(p.big){ ctx.shadowBlur=18; ctx.shadowColor=p.color; }
    ctx.fillStyle='#000'; ctx.fillText(p.text,p.x+2,p.y+2);
    ctx.fillStyle=p.color; ctx.fillText(p.text,p.x,p.y);
    ctx.restore();
  });
}

const LEVEL_HINTS = {
  1:  '🥚 Drag the egg back — release to fire!',
  2:  '🎯 Two towers — try splitting them apart!',
  3:  '🏛️ Hit the lintel to topple everything!',
  4:  '💥 Two arches — one good shot can chain them!',
  5:  '🧱 Aim high — the top block falls hardest!',
  6:  '👑 Watch out — the King Gnome arrives!',
  7:  '🐦 Hit flying birds for bonus eggs!',
  8:  '🌕 Can you knock the moon down?',
  9:  '🦇 Bats give +2 eggs when hit!',
  10: '💀 Gnomes need 2 hits from here on!',
  11: '🦴 The King has 3 lives — keep firing!',
  12: '🔥 Big Egg mode gives huge blast radius!',
  13: '⛓️ Chain reactions score big combos!',
  14: '🐯 Tigers drop bonus eggs when hit!',
  15: '🦖 Level 15 — a T-Rex walks past!',
  16: '👹 Gnomes take 3 hits now — plan ahead!',
  17: '🏰 Skyscraper — aim for the base columns!',
  18: '⚡ Use side-splash to hit multiple blocks!',
  19: '🔱 Twin mega towers — stay patient!',
  20: '🏆 FINAL LEVEL — give it everything!',
};

function drawInfoBubble(){
  if(!S.infoBubble || S.infoBubble.timer <= 0) return;
  const alpha = Math.min(1, S.infoBubble.timer / 0.5) * Math.min(1, S.infoBubble.life - S.infoBubble.timer < 0.4 ? 1 : (S.infoBubble.timer / 0.4));
  
  // Add blinking effect
  let finalAlpha = alpha;
  if(S.infoBubble.blinking){
    const blink = Math.sin((S.infoBubble.life - S.infoBubble.timer) * 8) * 0.5 + 0.5;
    finalAlpha = alpha * (0.4 + blink * 0.6); // blinks between 40-100%
  }
  
  const t = S.infoBubble.text;
  const bx = S.infoBubble.x || W/2;
  const by = S.infoBubble.y || 58;
  const isBig = !!S.infoBubble.big;
  const fontSize = isBig ? 24 : 15;
  const pad = isBig ? 22 : 14;
  const bh = isBig ? 48 : 34;
  ctx.save();
  ctx.globalAlpha = finalAlpha * 0.93;
  ctx.font = `bold ${fontSize}px Boogaloo,cursive`;
  ctx.textAlign = 'center';
  const tw = ctx.measureText(t).width;
  const bw = tw + pad*2;
  // bubble body
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.beginPath(); ctx.roundRect(bx - bw/2, by - bh/2, bw, bh, 10); ctx.fill();
  ctx.strokeStyle = '#f5c842'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(bx - bw/2, by - bh/2, bw, bh, 10); ctx.stroke();
  // tail pointing down toward game area
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.beginPath(); ctx.moveTo(bx-8, by+bh/2); ctx.lineTo(bx, by+bh/2+10); ctx.lineTo(bx+8, by+bh/2); ctx.fill();
  ctx.strokeStyle = '#f5c842'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(bx-8, by+bh/2+1); ctx.lineTo(bx, by+bh/2+10); ctx.lineTo(bx+8, by+bh/2+1); ctx.stroke();
  // text
  ctx.fillStyle = '#fff'; ctx.shadowBlur = 0;
  ctx.fillText(t, bx, by + (isBig ? 8 : 5));
  ctx.restore();
  S.infoBubble.timer = Math.max(0, S.infoBubble.timer - 1/60);
}

function drawStartCountdown(){
  if((S.startCountdown||0) <= 0) return;
  const t = S.startCountdown;
  const label = t > 3 ? '3' : t > 2 ? '3' : t > 1 ? '2' : t > 0 ? '1' : '';
  if(!label) return;
  const pulse = 1 + (1 - (t % 1)) * 0.18;
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.round(88 * pulse)}px Boogaloo,cursive`;
  ctx.fillStyle = '#fff4c0';
  ctx.strokeStyle = '#4a2200';
  ctx.lineWidth = 10;
  ctx.shadowBlur = 24;
  ctx.shadowColor = 'rgba(255,170,60,0.7)';
  ctx.strokeText(label, W/2, H/2 + 18);
  ctx.fillText(label, W/2, H/2 + 18);
  ctx.restore();
}

function drawTimerBar(){
  const frac=S.timeLeft/getLevelTime(S.lvl),bw=200,bh=10,bx=W/2-bw/2,by=H-16;
  ctx.save();
  ctx.fillStyle='#222'; ctx.beginPath(); ctx.roundRect(bx,by,bw,bh,4); ctx.fill();
  const col=frac>.5?'#00cc44':frac>.25?'#ffaa00':'#ff3300';
  if(frac>.02){
    if(S.timeLeft<=8){ ctx.shadowBlur=12; ctx.shadowColor=col; }
    ctx.fillStyle=col; ctx.beginPath(); ctx.roundRect(bx,by,bw*frac,bh,4); ctx.fill();
  }
  ctx.restore();
}

// ── MOON ─────────────────────────────────────────────
function updateMoon(dt){
  const m=S.moon;
  if(!m.falling||m.gone) return;

  // Once cracked fully, just sit still
  if(m.cracked) return;

  m.vy += GRAV*0.6*dt*60;
  m.y  += m.vy*dt*60;
  m.x  += Math.sin(m.y*0.05)*0.8*dt*60;

  // ── Crush blocks directly under the moon ──────────
  S.blocks.forEach(b=>{
    if(b.hp<=0) return;
    if(m.x+m.r > b.x && m.x-m.r < b.x+b.w && m.y+m.r > b.y-b.h){
      b.hp=0;
      spawnP(b.x+b.w/2, b.y-b.h/2, ['#c8a060','#8b5a2b','#f5a623'], 8, true, false);
      updateHUD();
    }
  });

  // ── Crush cavemen directly under the moon ─────────
  S.cavemen.forEach(c=>{
    if(!c.alive) return;
    if(Math.abs(m.x-c.x) < m.r+16 && m.y+m.r > c.y-10){
      c.alive=false;
      addPopup(c.x, c.y-40, '💀 CRUSHED!', '#ff8800', true);
      spawnP(c.x, c.y, ['#f5c842','#ff8800','#fff'], 10, true, false);
      addShake(12); updateHUD();
    }
  });

  // ── Ground bounce ─────────────────────────────────
  if(m.y+m.r >= GY && m.vy > 0){   // only on the way DOWN
    m.y  = GY-m.r;
    m.vy *= -0.28;
    m.crackLevel = Math.min(m.crackLevel+1, 3);
    addShake(m.crackLevel*8);
    spawnP(m.x,GY,['#fff8c0','#ffe066','#e0d090','#ffffff'],m.crackLevel*3,true,false);
    if(m.crackLevel===1) addPopup(m.x,m.y-m.r-20,'CRACK!','#ffe066',true);
    if(m.crackLevel===2) addPopup(m.x,m.y-m.r-20,'SMASH!','#ffaa00',true);
    if(m.crackLevel>=3){
      addPopup(m.x,m.y-m.r-20,'EGGED!','#ff4444',true);
      m.cracked=true;
      spawnP(m.x,m.y,['#f5c430','#ffe066','#d4a000','#fff8c0'],12,true,false);
      addShake(25);
      S.flashTimer=18; S.flashColor='#ffee0044';
      setTimeout(()=>{ m.gone=true; },800);
      return;
    }
    // too little bounce left — just stop
    if(Math.abs(m.vy)<0.8){
      m.vy=0; m.vx=0;
      m.cracked=true; // treat as done, fade out
      setTimeout(()=>{ m.gone=true; },1200);
    }
  }
}

function drawMoon(){
  const m=S.moon;
  if(m.gone) return;
  ctx.save();
  ctx.translate(m.x, m.y);

  // Glow — shadow must be set before the draw call it affects
  if(!m.cracked){
    ctx.shadowBlur=40; ctx.shadowColor='#ffe066';
  }

  // Moon body
  const grad=ctx.createRadialGradient(-m.r*.3,-m.r*.3,m.r*.1, 0,0,m.r);
  if(!m.cracked){
    grad.addColorStop(0,'#ffffff');
    grad.addColorStop(0.5,'#fff8c0');
    grad.addColorStop(1,'#f0d060');
  } else {
    grad.addColorStop(0,'#e8d888');
    grad.addColorStop(0.5,'#c8b040');
    grad.addColorStop(1,'#906820');
  }
  ctx.fillStyle=grad;
  ctx.beginPath(); ctx.arc(0,0,m.r,0,Math.PI*2); ctx.fill();

  // Moon craters
  ctx.fillStyle='rgba(200,180,80,0.35)';
  [[-.3,-.4,.18],[.35,.15,.12],[-.1,.35,.09],[.5,-.2,.08]].forEach(([cx,cy,cr])=>{
    ctx.beginPath(); ctx.arc(cx*m.r,cy*m.r,cr*m.r,0,Math.PI*2); ctx.fill();
  });

  // Crack level 1
  if(m.crackLevel>=1){
    ctx.strokeStyle='#8a7020'; ctx.lineWidth=2.5; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-5,-m.r*.6); ctx.lineTo(8,-m.r*.1); ctx.lineTo(-3,m.r*.5); ctx.stroke();
  }
  // Crack level 2
  if(m.crackLevel>=2){
    ctx.strokeStyle='#6a5010'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(8,-m.r*.1); ctx.lineTo(m.r*.7,m.r*.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8,-m.r*.1); ctx.lineTo(m.r*.3,-m.r*.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3,m.r*.5); ctx.lineTo(-m.r*.6,m.r*.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5,-m.r*.6); ctx.lineTo(-m.r*.5,-m.r*.3); ctx.stroke();
  }
  // Crack level 3 — yolk oozing out
  if(m.crackLevel>=3){
    // yolk drip
    ctx.fillStyle='rgba(245,196,48,0.85)';
    ctx.beginPath(); ctx.ellipse(6,m.r*.6,10,7,0.3,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10,m.r*.85,7,5,0.5,0,Math.PI*2); ctx.fill();
    // big split line
    ctx.strokeStyle='#5a3800'; ctx.lineWidth=3;
    ctx.beginPath();
    ctx.moveTo(-m.r*.9,0); ctx.lineTo(-8,-5); ctx.lineTo(0,4); ctx.lineTo(8,-4); ctx.lineTo(m.r*.9,2);
    ctx.stroke();
  }

  // Shine
  if(!m.cracked){
    ctx.fillStyle='rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-m.r*.35,-m.r*.4,m.r*.25,m.r*.15,-0.5,0,Math.PI*2); ctx.fill();
  }

  ctx.restore();
}
// ═══════════════════════════════════════════════════════
//  BIRD SYSTEM — spawns every 60 seconds
// ═══════════════════════════════════════════════════════
const FLYER_GAP_SECONDS = 10;
let lastBirdSpawnAt = -Infinity;
let lastBatSpawnAt = -Infinity;
let birdSpawnTimer = 55; // first bird at 5s
let bird = null;

// ── SMALL BIRDS ────────────────────────────────────────
let smallBirdSpawnTimer = 2; // first small birds at 2s
let smallBirds = [];
const SMALL_BIRD_SCALE = 0.6; // 60% size of regular birds

function spawnSmallBirds() {
  const numSmall = 2 + Math.floor(Math.random() * 2); // spawn 2-3 small birds
  
  for (let i = 0; i < numSmall; i++) {
    const goRight = Math.random() > 0.5;
    smallBirds.push({
      x:    goRight ? -60 : W + 60,
      y:    80 + i * 60 + Math.random() * 40, // staggered heights
      vx:   goRight ? 2.5 + Math.random() * 0.5 : -(2.5 + Math.random() * 0.5),
      vy:   0,
      wingAngle: 0,
      wingDir:   1,
      turnTimer: 2 + Math.random() * 2,
      turnsLeft: 2,
      alive: true,
      falling: false,
      squish: 0,
      hitTimer: 0,
      spin: 0,
      removeAt: null,
    });
  }
}

function updateSmallBirds(dt) {
  smallBirdSpawnTimer -= dt;
  if (smallBirdSpawnTimer <= 0) {
    spawnSmallBirds();
    smallBirdSpawnTimer = 15; // spawn every 15 seconds
  }

  // Clean up small birds
  smallBirds = smallBirds.filter(b => !b.removeAt || performance.now() < b.removeAt);

  smallBirds.forEach(bird => {
    if (bird.hitTimer > 0) bird.hitTimer -= dt*60;

    if (bird.falling) {
      bird.vy += GRAV * 0.9*dt*60;
      bird.x  += bird.vx * 0.4*dt*60;
      bird.y  += bird.vy*dt*60;
      bird.spin += bird.vx * 0.035*dt*60;
      if (bird.y + 18*SMALL_BIRD_SCALE >= GY) {
        bird.y = GY - 18*SMALL_BIRD_SCALE;
        bird.vy = 0;
        bird.vx = 0;
        if (!bird.removeAt) {
          bird.removeAt = performance.now() + 2000;
          spawnFeathers(bird.x, bird.y, ['#444','#666','#999'], 1);
        }
      }
      return;
    }

    // Flying — flap wings
    bird.wingAngle += 0.18 * bird.wingDir*dt*60;
    if (Math.abs(bird.wingAngle) > 0.7) bird.wingDir *= -1;
    bird.y += Math.sin(now / 400) * 0.4*dt*60; // gentle bob
    
    // Turning behavior
    bird.turnTimer -= dt;
    if (bird.turnsLeft > 0 && bird.turnTimer <= 0) {
      bird.vx *= -1;
      bird.turnsLeft--;
      bird.turnTimer = 1.5 + Math.random() * 2;
    }
    
    bird.x += bird.vx*dt*60;

    // Off screen → remove
    if (bird.x < -100 || bird.x > W + 100) bird.removeAt = 0;

    // Egg collision (smaller hit box)
    const e = S.egg;
    if (e && e.active && bird.alive) {
      if (Math.hypot(e.x - bird.x, e.y - bird.y) < e.r + 15) {
        bird.falling = true;
        bird.alive   = false;
        bird.vx      = e.vx * 0.4;
        bird.vy      = -4;
        bird.hitTimer = 15;
        bird.squish = 8;
        bird.spin = 0;
        S.eggs++;
        spawnImpact(bird.x, bird.y, '#88ddff', 24);
        addPopup(bird.x, bird.y - 30, '🐦 small!', '#88ddff', false);
        addPopup(bird.x + 15, bird.y - 10, '+1 🥚', '#f5c842', false);
        addShake(5);
        updateHUD();
        e.vy *= -0.5; e.vx *= 0.6;
      }
    }
  });
}

function drawSmallBirds() {
  smallBirds.forEach(bird => {
    if (!bird) return;
    ctx.save();
    const sq = bird.squish > 0 ? bird.squish-- / 8 : 0;
    ctx.translate(bird.x, bird.y);
    ctx.scale(CHARACTER_SCALE * SMALL_BIRD_SCALE, CHARACTER_SCALE * SMALL_BIRD_SCALE);
    if (bird.vx < 0) ctx.scale(-1, 1);
    if (bird.falling) {
      ctx.rotate(bird.spin);
    } else if (bird.hitTimer > 0) {
      const hitPulse = Math.min(1, bird.hitTimer / 15);
      ctx.rotate(Math.sin(now/34) * 0.16 * hitPulse);
      ctx.scale(1 + hitPulse * 0.18, 1 - hitPulse * 0.14);
    }

    // ── Wings ─────────────────────────────────────────
    const wa = bird.falling ? 0.6 : bird.wingAngle;
    ctx.fillStyle = '#5599ff';
    ctx.save();
    ctx.rotate(-0.3 - wa);
    ctx.beginPath();
    ctx.ellipse(-12, 4, 20, 7, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.rotate(0.3 + wa * 0.6);
    ctx.beginPath();
    ctx.ellipse(10, 6, 16, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ── Body ──────────────────────────────────────────
    ctx.fillStyle = '#4488dd';
    ctx.beginPath();
    ctx.ellipse(0, 8 + sq * 4, 10, 12 - sq * 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // ── Tail ──────────────────────────────────────────
    ctx.fillStyle = '#2266bb';
    ctx.beginPath();
    ctx.moveTo(-6, 16); ctx.lineTo(-16, 22); ctx.lineTo(-4, 18);
    ctx.closePath(); ctx.fill();

    // ── HEAD ──────────────────────────────────────────
    const headR = 22;
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.beginPath(); ctx.ellipse(3, -10, headR, headR * 0.3, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#5599ff';
    ctx.beginPath(); ctx.arc(0, -headR * 0.4, headR, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#6699ff';
    ctx.beginPath(); ctx.ellipse(-8, -4, 10, 8, -0.4, 0, Math.PI * 2); ctx.fill();

    // eye
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(10, -12, 9, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0066cc';
    ctx.beginPath(); ctx.arc(10, -12, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(11, -12, 3, 0, Math.PI * 2); ctx.fill();

    // beak (orange)
    ctx.fillStyle = '#ff9900';
    ctx.beginPath();
    ctx.moveTo(20, -10); ctx.lineTo(30, -8); ctx.lineTo(20, -5);
    ctx.closePath(); ctx.fill();

    if (bird.falling) {
      ctx.strokeStyle = '#ff2200'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(6,-17); ctx.lineTo(14,-7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14,-17); ctx.lineTo(6,-7); ctx.stroke();
    }

    ctx.restore();
  });
}

// ── FLYING CROCODILE (every 3rd level) ────────────────
let flyingCrocodile = null;

function spawnFlyingCrocodile() {
  const goRight = Math.random() > 0.5;
  flyingCrocodile = {
    x:    goRight ? -120 : W + 120,
    y:    60 + Math.random() * 120,
    vx:   goRight ? 1.8 + Math.random() * 0.4 : -(1.8 + Math.random() * 0.4),
    vy:   0,
    wingAngle: 0,
    wingDir:   1,
    alive: true,
    falling: false,
    squish: 0,
    hitTimer: 0,
    spin: 0,
    removeAt: null,
  };
}

function updateFlyingCrocodile(dt) {
  if (!flyingCrocodile) return;

  if (flyingCrocodile.hitTimer > 0) flyingCrocodile.hitTimer -= dt*60;

  if (flyingCrocodile.falling) {
    flyingCrocodile.vy += GRAV * 0.85*dt*60;
    flyingCrocodile.x  += flyingCrocodile.vx * 0.4*dt*60;
    flyingCrocodile.y  += flyingCrocodile.vy*dt*60;
    flyingCrocodile.spin += flyingCrocodile.vx * 0.025*dt*60;
    if (flyingCrocodile.y + 30 >= GY) {
      flyingCrocodile.y = GY - 30;
      flyingCrocodile.vy = 0;
      flyingCrocodile.vx = 0;
      if (!flyingCrocodile.removeAt) {
        flyingCrocodile.removeAt = performance.now() + 2500;
        spawnFeathers(flyingCrocodile.x, flyingCrocodile.y, ['#228866','#44aa88','#66cc99'], 3);
      }
      if (performance.now() >= flyingCrocodile.removeAt) {
        flyingCrocodile = null;
      }
    }
    return;
  }

  // Flying — smooth horizontal movement
  flyingCrocodile.wingAngle += 0.08 * flyingCrocodile.wingDir*dt*60;
  if (Math.abs(flyingCrocodile.wingAngle) > 0.4) flyingCrocodile.wingDir *= -1;
  flyingCrocodile.y += Math.sin(now / 800) * 0.08*dt*60; // minimal vertical bobbing
  flyingCrocodile.x += flyingCrocodile.vx*dt*60;

  // Off screen → remove
  if (flyingCrocodile.x < -150 || flyingCrocodile.x > W + 150) flyingCrocodile = null;

  // Egg collision
  const e = S.egg;
  if (e && e.active && flyingCrocodile && flyingCrocodile.alive) {
    if (Math.hypot(e.x - flyingCrocodile.x, e.y - flyingCrocodile.y) < e.r + 30) {
      flyingCrocodile.falling = true;
      flyingCrocodile.alive   = false;
      flyingCrocodile.vx      = e.vx * 0.4;
      flyingCrocodile.vy      = -5;
      flyingCrocodile.hitTimer = 20;
      flyingCrocodile.squish = 12;
      flyingCrocodile.spin = 0;
      S.eggs += 2;
      spawnImpact(flyingCrocodile.x, flyingCrocodile.y, '#66dd99', 48);
      addPopup(flyingCrocodile.x, flyingCrocodile.y - 50, '🐊 CROC!', '#44cc88', true);
      addPopup(flyingCrocodile.x + 25, flyingCrocodile.y - 20, '+2 🥚', '#ffff00', false);
      addShake(12);
      updateHUD();
      e.vy *= -0.45; e.vx *= 0.65;
    }
  }
}

function drawFlyingCrocodile() {
  if (!flyingCrocodile) return;
  ctx.save();
  const sq = flyingCrocodile.squish > 0 ? flyingCrocodile.squish-- / 10 : 0;
  ctx.translate(flyingCrocodile.x, flyingCrocodile.y);
  ctx.scale(1.2, 1.1);
  if (flyingCrocodile.vx < 0) ctx.scale(-1, 1);
  if (flyingCrocodile.falling) {
    ctx.rotate(flyingCrocodile.spin);
  } else if (flyingCrocodile.hitTimer > 0) {
    const hitPulse = Math.min(1, flyingCrocodile.hitTimer / 20);
    ctx.rotate(Math.sin(now/34) * 0.12 * hitPulse);
    ctx.scale(1 + hitPulse * 0.12, 1 - hitPulse * 0.1);
  }

  // ── BODY (long, low-slung) ────────────────────────
  ctx.fillStyle = '#3d8b5f';
  ctx.beginPath();
  ctx.ellipse(-2, 6, 24, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // ── TAIL ──────────────────────────────────────────
  ctx.fillStyle = '#2d6b47';
  ctx.beginPath();
  ctx.moveTo(-20, 8);
  ctx.quadraticCurveTo(-35, 6, -40, 12);
  ctx.quadraticCurveTo(-35, 14, -20, 10);
  ctx.closePath();
  ctx.fill();

  // ── HEAD/SNOUT (very long, narrow jaw) ────────────
  // Upper jaw
  ctx.fillStyle = '#3d8b5f';
  ctx.beginPath();
  ctx.moveTo(15, -1);
  ctx.lineTo(40, -2);
  ctx.lineTo(40, 2);
  ctx.lineTo(15, 3);
  ctx.closePath();
  ctx.fill();

  // Lower jaw
  ctx.fillStyle = '#2d6b47';
  ctx.beginPath();
  ctx.moveTo(15, 4);
  ctx.lineTo(40, 3);
  ctx.lineTo(40, 7);
  ctx.lineTo(15, 8);
  ctx.closePath();
  ctx.fill();

  // Head back
  ctx.fillStyle = '#3d8b5f';
  ctx.beginPath();
  ctx.ellipse(-2, -2, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // ── TEETH (simple, bold) ──────────────────────────
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(18 + i*3, -1.5);
    ctx.lineTo(18.5 + i*3, 0.5);
    ctx.stroke();
  }

  // ── EYE (reptile-like, on top) ────────────────────
  ctx.fillStyle = '#ffff00';
  ctx.beginPath();
  ctx.ellipse(5, -6, 5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(6, -5.5, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // ── WINGS/FINS (simple paddles) ───────────────────
  const wa = flyingCrocodile.falling ? 0.4 : flyingCrocodile.wingAngle;
  ctx.fillStyle = '#228866';
  ctx.save();
  ctx.rotate(-0.3 - wa * 0.5);
  ctx.beginPath();
  ctx.ellipse(-10, 8, 12, 8, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  
  ctx.save();
  ctx.rotate(0.3 + wa * 0.5);
  ctx.beginPath();
  ctx.ellipse(10, 9, 11, 7, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (flyingCrocodile.falling) {
    ctx.strokeStyle = '#ff2200'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-2,-8); ctx.lineTo(4,0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4,-8); ctx.lineTo(-2,0); ctx.stroke();
  }

  ctx.restore();
}

function spawnBird() {
  const goRight = Math.random() > 0.5;
  lastBirdSpawnAt = performance.now() / 1000;
  bird = {
    x:    goRight ? -80 : W + 80,
    y:    40 + Math.random() * 160,
    vx:   goRight ? 2.2 + Math.random() : -(2.2 + Math.random()),
    vy:   0,
    wingAngle: 0,
    wingDir:   1,
    alive: true,
    falling: false,
    bounces: 0,
    squish: 0,
    hitTimer: 0,
    spin: 0,
    removeAt: null,
  };
}

function updateBird(dt) {
  birdSpawnTimer -= dt;
  if (birdSpawnTimer <= 0) {
    const nowSec = performance.now() / 1000;
    const waitForBat = FLYER_GAP_SECONDS - (nowSec - lastBatSpawnAt);
    if (waitForBat > 0) {
      birdSpawnTimer = waitForBat;
    } else {
      birdSpawnTimer = 60;
      if (!bird || !bird.alive) spawnBird();
    }
  }

  if (!bird) return;

  if (bird.hitTimer > 0) bird.hitTimer-=dt*60;

  if (bird.falling) {
    bird.vy += GRAV * 0.9*dt*60;
    bird.x  += bird.vx * 0.4*dt*60;
    bird.y  += bird.vy*dt*60;
    bird.spin += bird.vx * 0.035*dt*60;
    if (bird.y + 18 >= GY) {
      bird.y = GY - 18;
      bird.vy = 0;
      bird.vx = 0;

      if (!bird.removeAt) {
        bird.removeAt = performance.now() + 2500;
        spawnFeathers(bird.x, bird.y, ['#444','#666','#999','#bbb'], 2);
      }

      if (performance.now() >= bird.removeAt) {
        bird = null;
      }
    }
    return;
  }

  // Flying — flap wings
  bird.wingAngle += 0.18 * bird.wingDir*dt*60;
  if (Math.abs(bird.wingAngle) > 0.7) bird.wingDir *= -1;
  bird.y += Math.sin(now / 400) * 0.4*dt*60; // gentle bob
  bird.x += bird.vx*dt*60;

  // Off screen → remove
  if (bird.x < -120 || bird.x > W + 120) bird = null;

  // Egg collision
  const e = S.egg;
  if (e && e.active && bird && bird.alive) {
    if (Math.hypot(e.x - bird.x, e.y - bird.y) < e.r + 22) {
      bird.falling = true;
      bird.alive   = false;
      bird.vx      = e.vx * 0.4;
      bird.vy      = -4;
      bird.hitTimer = 18;
      bird.squish = 10;
      bird.spin = 0;
      S.eggs++;
      spawnImpact(bird.x, bird.y, '#8fe7ff', 36);
      addPopup(bird.x, bird.y - 40, '🐦 BIRDIE!', '#00ccff', true);
      addPopup(bird.x + 20, bird.y - 15, '+1 🥚', '#f5c842', false);
      addShake(8);
      updateHUD();
      // bounce egg
      e.vy *= -0.5; e.vx *= 0.6;
    }
  }
}

function drawBird() {
  if (!bird) return;
  ctx.save();
  const sq = bird.squish > 0 ? bird.squish-- / 8 : 0;
  ctx.translate(bird.x, bird.y);
  ctx.scale(CHARACTER_SCALE, CHARACTER_SCALE);
  if (bird.vx < 0) ctx.scale(-1, 1); // face direction of travel
  if (bird.falling) {
    ctx.rotate(bird.spin);
  } else if (bird.hitTimer > 0) {
    const hitPulse = Math.min(1, bird.hitTimer / 18);
    ctx.rotate(Math.sin(now/34) * 0.16 * hitPulse);
    ctx.scale(1 + hitPulse * 0.18, 1 - hitPulse * 0.14);
  }

  // ── Wings ─────────────────────────────────────────
  const wa = bird.falling ? 0.6 : bird.wingAngle;
  ctx.fillStyle = '#444';
  // left wing
  ctx.save();
  ctx.rotate(-0.3 - wa);
  ctx.beginPath();
  ctx.ellipse(-12, 4, 20, 7, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // right wing (other side)
  ctx.save();
  ctx.rotate(0.3 + wa * 0.6);
  ctx.beginPath();
  ctx.ellipse(10, 6, 16, 6, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ── Body ──────────────────────────────────────────
  ctx.fillStyle = '#555';
  ctx.beginPath();
  ctx.ellipse(0, 8 + sq * 4, 10, 12 - sq * 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // ── Tail ──────────────────────────────────────────
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.moveTo(-6, 16); ctx.lineTo(-16, 22); ctx.lineTo(-4, 18);
  ctx.closePath(); ctx.fill();

  // ── BIG HEAD ──────────────────────────────────────
  const headR = 22;
  // head shadow
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath(); ctx.ellipse(3, -10, headR, headR * 0.3, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#666';
  ctx.beginPath(); ctx.arc(0, -headR * 0.4, headR, 0, Math.PI * 2); ctx.fill();

  // cheek fluff
  ctx.fillStyle = '#777';
  ctx.beginPath(); ctx.ellipse(-8, -4, 10, 8, -0.4, 0, Math.PI * 2); ctx.fill();

  // eye white
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(10, -12, 9, 9, 0, 0, Math.PI * 2); ctx.fill();
  // iris
  ctx.fillStyle = '#e8a000';
  ctx.beginPath(); ctx.arc(10, -12, 6, 0, Math.PI * 2); ctx.fill();
  // pupil
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(11, -12, 3.5, 0, Math.PI * 2); ctx.fill();
  // glint
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(9, -14, 1.2, 0, Math.PI * 2); ctx.fill();

  // eyebrow (angry)
  ctx.strokeStyle = '#222'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(4, -20); ctx.lineTo(16, -18); ctx.stroke();

  // beak
  ctx.fillStyle = '#f5a623';
  ctx.beginPath();
  ctx.moveTo(20, -10); ctx.lineTo(32, -8); ctx.lineTo(20, -5);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c07800'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(20, -7.5); ctx.lineTo(30, -7.5); ctx.stroke();

  // head highlight
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.ellipse(-6, -20, 9, 6, -0.6, 0, Math.PI * 2); ctx.fill();

  // dead X eyes when falling
  if (bird.falling) {
    ctx.strokeStyle = '#ff2200'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(6,-17); ctx.lineTo(14,-7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14,-17); ctx.lineTo(6,-7); ctx.stroke();
  }

  ctx.restore();
}

function playSqueak() {
  try {
    const t = AC.currentTime;
    const o = AC.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(900, t);
    o.frequency.exponentialRampToValueAtTime(1600, t + 0.04);
    o.frequency.exponentialRampToValueAtTime(600, t + 0.14);
    const env = AC.createGain();
    env.gain.setValueAtTime(0.22, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(env); connectToOutput(env);
    o.start(t); o.stop(t + 0.18);
  } catch(e) {}
}

// ── FEATHERS ──────────────────────────────────────────
let feathers = [];

function spawnFeathers(x, y, colors, n) {
  for (let i = 0; i < n; i++) {
    feathers.push({
      x, y,
      vx: (Math.random() - 0.5) * 1.8,
      vy: -1 - Math.random() * 2,
      rot: Math.random() * Math.PI * 2,
      rotV: (Math.random() - 0.5) * 0.12,
      len: 8 + Math.random() * 10,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1,
      decay: 0.004 + Math.random() * 0.004,
    });
  }
  if (feathers.length > 120) {
    feathers.splice(0, feathers.length - 120);
  }
}

function updateDrawFeathers(dt) {
  feathers = feathers.filter(f => f.life > 0);
  feathers.forEach(f => {
    f.vy += 0.04*dt*60;             // gentle gravity
    f.vx *= Math.pow(0.995, dt*60);            // drift
    f.vy *= Math.pow(0.995, dt*60);
    f.x  += f.vx*dt*60;
    f.y  += f.vy*dt*60;
    f.rot += f.rotV*dt*60;
    f.life -= f.decay*dt*60;
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    // feather shape: central quill + two arcs
    ctx.beginPath(); ctx.moveTo(0, -f.len/2); ctx.lineTo(0, f.len/2); ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -f.len*0.1); ctx.quadraticCurveTo(f.len*0.4, 0, 0, f.len*0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -f.len*0.1); ctx.quadraticCurveTo(-f.len*0.4, 0, 0, f.len*0.4); ctx.stroke();
    ctx.restore();
  });
}


let neckBirdTimer = 22; // first one at ~8s
let neckBird = null;

function spawnNeckBird() {
  const goRight = Math.random() > 0.5;
  neckBird = {
    x:    goRight ? -120 : W + 120,
    y:    60 + Math.random() * 120,
    vx:   goRight ? 1.4 + Math.random()*0.6 : -(1.4 + Math.random()*0.6),
    vy:   0,
    neckWobble: 0,
    neckDir: 1,
    alive: true,
    falling: false,
    bounces: 0,
    squish: 0,
    hitTimer: 0,
    spin: 0,
    blinkTimer: 0,
    removeAt: null,
  };
}

function updateNeckBird(dt) {
  neckBirdTimer -= dt;
  if (neckBirdTimer <= 0) {
    neckBirdTimer = 30;
    if (!neckBird || !neckBird.alive) spawnNeckBird();
  }

  if (!neckBird) return;

  if (neckBird.hitTimer > 0) neckBird.hitTimer-=dt*60;

  if (neckBird.falling) {
    neckBird.vy += GRAV * 0.85*dt*60;
    neckBird.x  += neckBird.vx * 0.35*dt*60;
    neckBird.y  += neckBird.vy*dt*60;
    neckBird.spin += neckBird.vx * 0.028*dt*60;
    if (neckBird.y + 24 >= GY) {
      neckBird.y = GY - 24;
      neckBird.vy = 0;
      neckBird.vx = 0;

      if (!neckBird.removeAt) {
        neckBird.removeAt = performance.now() + 2500;
        spawnFeathers(neckBird.x, neckBird.y, ['#7aaa33','#557722','#a8cc66','#88bb44'], 2);
      }

      if (performance.now() >= neckBird.removeAt) {
        neckBird = null;
      }
    }
    return;
  }

  // lazy neck wobble
  neckBird.neckWobble += 0.04 * neckBird.neckDir*dt*60;
  if (Math.abs(neckBird.neckWobble) > 0.18) neckBird.neckDir *= -1;
  // slow blink
  neckBird.blinkTimer = (neckBird.blinkTimer + dt) % 4;
  // drift & slow bob
  neckBird.y += Math.sin(now / 700) * 0.25*dt*60;
  neckBird.x += neckBird.vx*dt*60;

  if (neckBird.x < -160 || neckBird.x > W + 160) neckBird = null;

  // Egg collision — bigger hit box due to long neck
  const e = S.egg;
  if (e && e.active && neckBird && neckBird.alive) {
    if (Math.hypot(e.x - neckBird.x, e.y - neckBird.y) < e.r + 32) {
      neckBird.falling = true;
      neckBird.alive   = false;
      neckBird.vx      = e.vx * 0.35;
      neckBird.vy      = -3.5;
      neckBird.hitTimer = 18;
      neckBird.squish = 12;
      neckBird.spin = 0;
      S.eggs++;
      spawnImpact(neckBird.x, neckBird.y, '#d8ff88', 40);
      addPopup(neckBird.x, neckBird.y - 60, '🦢 BONK!', '#aaff44', true);
      addPopup(neckBird.x + 20, neckBird.y - 35, '+1 🥚', '#f5c842', false);
      addShake(7);
      updateHUD();
      e.vy *= -0.4; e.vx *= 0.7;
    }
  }
}

function drawNeckBird() {
  if (!neckBird) return;
  ctx.save();
  const sq = neckBird.squish > 0 ? neckBird.squish-- / 10 : 0;
  ctx.translate(neckBird.x, neckBird.y);
  ctx.scale(CHARACTER_SCALE, CHARACTER_SCALE);
  // always flip so neck points in direction of travel
  if (neckBird.vx < 0) ctx.scale(-1, 1);
  if (neckBird.falling) {
    ctx.rotate(neckBird.spin);
  } else if (neckBird.hitTimer > 0) {
    const hitPulse = Math.min(1, neckBird.hitTimer / 18);
    ctx.rotate(Math.sin(now/30) * 0.14 * hitPulse);
    ctx.scale(1 + hitPulse * 0.16, 1 - hitPulse * 0.12);
  }

  const nw = neckBird.neckWobble;          // gentle vertical sway
  const blink = neckBird.blinkTimer > 3.7;

  // ── Tail feathers (behind body) ────────────────────
  ctx.fillStyle = '#557722';
  ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(-28, -6); ctx.lineTo(-14, 2);  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14,  2); ctx.lineTo(-26,  8); ctx.lineTo(-14, 6);  ctx.closePath(); ctx.fill();

  // ── Wings ──────────────────────────────────────────
  const wf = neckBird.falling ? 0.5 : Math.sin(now/280)*0.35;
  ctx.fillStyle = '#7aaa33';
  ctx.save(); ctx.rotate(-wf);
  ctx.beginPath(); ctx.ellipse(0, -6, 16, 6, -0.15, 0, Math.PI*2); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.rotate(wf*0.7);
  ctx.beginPath(); ctx.ellipse(0,  8, 14, 5,  0.15, 0, Math.PI*2); ctx.fill();
  ctx.restore();

  // ── Body ───────────────────────────────────────────
  ctx.fillStyle = '#6a9a2a';
  ctx.beginPath(); ctx.ellipse(0, 0+sq*4, 14, 12-sq*3, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#a8cc66';  // belly
  ctx.beginPath(); ctx.ellipse(2, 3+sq*2, 8, 7-sq*2, 0.1, 0, Math.PI*2); ctx.fill();

  // legs dangling when falling
  if (neckBird.falling) {
    ctx.fillStyle = '#cc8833';
    ctx.beginPath(); ctx.roundRect(-4, 10, 4, 10, 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(3,  10, 4, 10, 2); ctx.fill();
  }

  // ── LONG NECK — horizontal, stretching forward ─────
  // Neck starts from front of body, curves gently up/down with wobble
  const neckLen = 48;
  const sag = nw * 14;   // vertical sag of the lazy neck

  ctx.strokeStyle = '#7aaa33'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12, -2);
  ctx.bezierCurveTo(22, -2+sag, 38, 0+sag*1.4, 12+neckLen, -2+sag*0.6);
  ctx.stroke();
  // highlight strip
  ctx.strokeStyle = '#a8cc66'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(13, -5);
  ctx.bezierCurveTo(23, -5+sag*0.7, 38, -3+sag*1.1, 13+neckLen, -5+sag*0.4);
  ctx.stroke();

  // ── HEAD at the tip of the neck ─────────────────────
  const hx = 12 + neckLen;
  const hy = -2 + sag * 0.6;

  ctx.fillStyle = '#6a9a2a';
  ctx.beginPath(); ctx.arc(hx, hy, 11, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#88bb44';  // cheek
  ctx.beginPath(); ctx.ellipse(hx-3, hy+3, 7, 5, -0.2, 0, Math.PI*2); ctx.fill();

  // ── LAZY EYE ───────────────────────────────────────
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(hx+3, hy-1, 6, 6, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#d4cc44';
  ctx.beginPath(); ctx.arc(hx+3, hy-1, 4.5, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#222';
  // pupil looks slightly down — lazy
  ctx.beginPath(); ctx.arc(hx+3.5, hy+1, 2.8, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(hx+2.2, hy-0.2, 1, 0, Math.PI*2); ctx.fill();

  // heavy drooping eyelid
  const lidDrop = neckBird.falling ? 1.0 : (blink ? 0.9 : 0.6);
  ctx.fillStyle = '#6a9a2a';
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(hx+3, hy-1-6*(1-lidDrop), 6.5, 6*lidDrop, 0, Math.PI, Math.PI*2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#446622'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(hx-4, hy-1-6*(1-lidDrop)); ctx.lineTo(hx+10, hy-1-6*(1-lidDrop));
  ctx.stroke();

  // beak — pointing forward (right)
  ctx.fillStyle = '#ccaa22';
  ctx.beginPath();
  ctx.moveTo(hx+11, hy-1); ctx.lineTo(hx+22, hy+1); ctx.lineTo(hx+11, hy+4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#997700'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(hx+11, hy+1.5); ctx.lineTo(hx+20, hy+1.5); ctx.stroke();

  // X eyes when dead
  if (neckBird.falling) {
    ctx.strokeStyle = '#ff3300'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx-2, hy-6); ctx.lineTo(hx+8, hy+4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx+8, hy-6); ctx.lineTo(hx-2, hy+4); ctx.stroke();
  }

  ctx.restore();
}

// ── SABER-TOOTH TIGER ────────────────────────────────
// BAT SYSTEM — spawns often and can change direction mid-flight
let batSpawnTimer = 55;
let bat = null;

function spawnBat() {
  lastBatSpawnAt = performance.now() / 1000;
  bat = {
    x: -90,
    y: 55 + Math.random() * 130,
    vx: 2.8 + Math.random() * 0.8,
    vy: 0,
    wingAngle: 0,
    wingDir: 1,
    turnTimer: 1.8 + Math.random() * 2.2,
    turnsLeft: 2,
    alive: true,
    falling: false,
    squish: 0,
    removeAt: null,
  };
}

function updateBat(dt) {
  batSpawnTimer -= dt;
  if (batSpawnTimer <= 0) {
    const nowSec = performance.now() / 1000;
    const waitForBird = FLYER_GAP_SECONDS - (nowSec - lastBirdSpawnAt);
    if (waitForBird > 0) {
      batSpawnTimer = waitForBird;
    } else {
      batSpawnTimer = 55;
      if (!bat || !bat.alive) spawnBat();
    }
  }

  if (!bat) return;

  if (bat.falling) {
    bat.vy += GRAV * 0.95*dt*60;
    bat.x += bat.vx * 0.35*dt*60;
    bat.y += bat.vy*dt*60;
    if (bat.y + 14 >= GY) {
      bat.y = GY - 14;
      bat.vy = 0;
      bat.vx = 0;
      if (!bat.removeAt) {
        bat.removeAt = performance.now() + 2500;
        spawnFeathers(bat.x, bat.y, ['#111','#222','#333','#555'], 2);
      }
      if (performance.now() >= bat.removeAt) {
        bat = null;
      }
    }
    return;
  }

  bat.wingAngle += 0.34 * bat.wingDir*dt*60;
  if (Math.abs(bat.wingAngle) > 0.95) bat.wingDir *= -1;
  bat.y += Math.sin(now / 180) * 0.55*dt*60;
  bat.turnTimer -= dt;
  if (bat.turnsLeft > 0 && bat.turnTimer <= 0) {
    bat.vx *= -1;
    bat.turnsLeft--;
    bat.turnTimer = 1.6 + Math.random() * 2.6;
    addPopup(bat.x, bat.y - 18, '🦇', '#bb99ff', false);
  }
  bat.x += bat.vx*dt*60;

  if (bat.x < -140 || bat.x > W + 140) bat = null;

  const e = S.egg;
  if (e && e.active && bat && bat.alive) {
    if (Math.hypot(e.x - bat.x, e.y - bat.y) < e.r + 18) {
      bat.falling = true;
      bat.alive = false;
      bat.vx = e.vx * 0.45;
      bat.vy = -4.2;
      S.eggs += 2;
      addPopup(bat.x, bat.y - 35, '🦇 BAT!', '#bb99ff', true);
      addPopup(bat.x + 18, bat.y - 10, '+2 🥚', '#f5c842', false);
      updateHUD();
      addShake(6);
      e.vy *= -0.45;
      e.vx *= 0.65;
    }
  }
}

function drawBat() {
  if (!bat) return;
  ctx.save();
  const sq = bat.squish > 0 ? bat.squish-- / 8 : 0;
  ctx.translate(bat.x, bat.y);
  ctx.scale(CHARACTER_SCALE, CHARACTER_SCALE);
  if (bat.vx < 0) ctx.scale(-1, 1);

  const wa = bat.falling ? 0.5 : bat.wingAngle;

  ctx.fillStyle = '#181018';
  ctx.save();
  ctx.rotate(-0.15 - wa);
  ctx.beginPath();
  ctx.moveTo(-2, 0);
  ctx.quadraticCurveTo(-22, -22, -34, -4);
  ctx.quadraticCurveTo(-22, 2, -10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.rotate(0.15 + wa);
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.quadraticCurveTo(22, -22, 34, -4);
  ctx.quadraticCurveTo(22, 2, 10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#241824';
  ctx.beginPath(); ctx.ellipse(0, 4 + sq * 3, 9, 11 - sq * 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -6, 8, 0, Math.PI * 2); ctx.fill();

  ctx.beginPath(); ctx.moveTo(-5, -10); ctx.lineTo(-1, -19); ctx.lineTo(1, -9); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(5, -10); ctx.lineTo(1, -19); ctx.lineTo(-1, -9); ctx.closePath(); ctx.fill();

  if (bat.falling) {
    ctx.strokeStyle = '#ff3355';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-5,-9); ctx.lineTo(-1,-5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1,-9); ctx.lineTo(-5,-5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1,-9); ctx.lineTo(5,-5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5,-9); ctx.lineTo(1,-5); ctx.stroke();
  } else {
    ctx.fillStyle = '#ff5555';
    ctx.beginPath(); ctx.arc(-3, -7, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -7, 1.7, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
}

let tigerSpawnTimer = 115; // first tiger at ~5s
let tiger = null;

function updateTRex(dt){
  const t = S.trex;
  if(!t) return;

  if(t.delay > 0){
    t.delay -= dt;
    return;
  }

  if(t.dying){
    t.dyingT += dt;
    t.vy += GRAV * 0.75*dt*60;
    t.y += t.vy*dt*60;
    t.x += t.vx * 0.35*dt*60;
    t.rot += 0.055*dt*60;
    if(t.y > H + 180 || t.dyingT > 1.8){
      S.trex = null;
    }
    return;
  }

  const e = S.egg;
  if(!t.hitTriggered && e && e.active){
    const dx = e.x - (t.x + 118);
    const dy = e.y - (t.y - 104);
    if(Math.hypot(dx, dy) < e.r + 44){
      t.hitTriggered = true;
      t.dying = true;
      t.dyingT = 0;
      t.vy = -5.6;
      t.rot = 0;
      t.vx = 1.4;
      playTRexRoar();
      addPopup(t.x + 40, t.y - 120, '🦖 ROAR!', '#ff7766', true);
      addShake(18);
      addGroundCrater(t.x + 40, 2.4);
      e.vx *= -0.35;
      e.vy = -Math.abs(e.vy) * 0.45;
    }
  }
  t.x += t.vx*dt*60;
  t.footprintStep = (t.footprintStep||0) + Math.abs(t.vx)*dt*60;
  if(t.footprintStep > 30){
    t.footprintStep = 0;
    addTrexFootprint(t.x - 10);
  }

  if(t.x > W + 260){
    S.trex = null;
  }
}

function drawTRex(){
  const t = S.trex;
  if(!t) return;
  if(t.delay > 0) return;

  ctx.save();
  ctx.translate(t.x, t.y);
  if(t.dying){
    ctx.rotate(t.rot);
    ctx.globalAlpha = Math.max(0,1 - t.dyingT*0.45);
  }
  ctx.scale(1.34 * CHARACTER_SCALE, 1.34 * CHARACTER_SCALE);

  const step = Math.sin(now/120);
  const jawDrop = (t.hitTriggered || t.dying) ? 28 : 10;

  ctx.fillStyle='rgba(0,0,0,0.26)';
  ctx.beginPath(); ctx.ellipse(0,34,156,18,0,0,Math.PI*2); ctx.fill();

  // tail
  ctx.fillStyle='#6d4528';
  ctx.beginPath();
  ctx.moveTo(-78,-20);
  ctx.quadraticCurveTo(-150,-72,-258,-24);
  ctx.quadraticCurveTo(-190,-10,-104,0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle='rgba(255,220,170,0.16)';
  ctx.beginPath();
  ctx.moveTo(-106,-18);
  ctx.quadraticCurveTo(-162,-48,-228,-22);
  ctx.quadraticCurveTo(-168,-16,-116,-8);
  ctx.closePath();
  ctx.fill();

  // torso
  ctx.fillStyle='#7b5030';
  ctx.beginPath();
  ctx.moveTo(-74,-26);
  ctx.quadraticCurveTo(-42,-118,34,-134);
  ctx.quadraticCurveTo(96,-122,118,-86);
  ctx.quadraticCurveTo(88,-18,18,8);
  ctx.quadraticCurveTo(-44,12,-74,-26);
  ctx.closePath();
  ctx.fill();

  // belly highlight
  ctx.fillStyle='#b9855a';
  ctx.beginPath();
  ctx.moveTo(-18,-12);
  ctx.quadraticCurveTo(36,-42,82,-70);
  ctx.quadraticCurveTo(78,-20,22,2);
  ctx.quadraticCurveTo(-4,2,-18,-12);
  ctx.closePath();
  ctx.fill();

  // neck
  ctx.fillStyle='#7b5030';
  ctx.beginPath();
  ctx.moveTo(78,-88);
  ctx.quadraticCurveTo(112,-132,142,-154);
  ctx.quadraticCurveTo(130,-108,102,-70);
  ctx.closePath();
  ctx.fill();

  // head
  ctx.fillStyle='#835433';
  ctx.beginPath();
  ctx.moveTo(118,-170);
  ctx.quadraticCurveTo(170,-198,236,-172);
  ctx.quadraticCurveTo(254,-154,242,-134);
  ctx.quadraticCurveTo(206,-124,150,-130);
  ctx.quadraticCurveTo(122,-136,118,-170);
  ctx.closePath();
  ctx.fill();

  // upper snout
  ctx.fillStyle='#956240';
  ctx.beginPath();
  ctx.moveTo(148,-146);
  ctx.quadraticCurveTo(202,-156,248,-140);
  ctx.quadraticCurveTo(206,-134,158,-136);
  ctx.closePath();
  ctx.fill();

  // lower jaw
  ctx.fillStyle='#5a2d21';
  ctx.beginPath();
  ctx.moveTo(160,-132);
  ctx.lineTo(248,-138);
  ctx.lineTo(184,-104 + jawDrop);
  ctx.quadraticCurveTo(154,-112 + jawDrop,160,-132);
  ctx.closePath();
  ctx.fill();

  // teeth
  ctx.fillStyle='#fff9ef';
  for(let i=0;i<7;i++){
    const x = 176 + i*10;
    ctx.beginPath();
    ctx.moveTo(x,-136);
    ctx.lineTo(x+3,-122);
    ctx.lineTo(x+7,-136);
    ctx.closePath();
    ctx.fill();
  }

  // eye / brow
  ctx.strokeStyle='#3b2414';
  ctx.lineWidth=5;
  ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(160,-178); ctx.lineTo(186,-176); ctx.stroke();
  ctx.fillStyle='#fff';
  ctx.beginPath(); ctx.ellipse(178,-170,10,8,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#111';
  ctx.beginPath(); ctx.arc(181,-170,4,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#3b2414';
  ctx.beginPath(); ctx.ellipse(214,-156,5,3,-0.2,0,Math.PI*2); ctx.fill();

  // arms
  ctx.fillStyle='#634023';
  ctx.beginPath(); ctx.roundRect(56,-84,10,28,4); ctx.fill();
  ctx.beginPath(); ctx.roundRect(72,-92,10,24,4); ctx.fill();

  // legs
  ctx.fillStyle='#603c22';
  ctx.beginPath(); ctx.roundRect(-12,-6 + step*3,24,94-step*5,9); ctx.fill();
  ctx.beginPath(); ctx.roundRect(42,-12 - step*3,26,100+step*5,9); ctx.fill();
  ctx.fillStyle='#452816';
  ctx.beginPath(); ctx.ellipse(0,90 + step*1.2,28,10,0,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(58,94 - step*1.2,30,11,0,0,Math.PI*2); ctx.fill();

  // back ridges
  ctx.fillStyle='#c89a6c';
  [[-54,-120],[-24,-136],[10,-142],[44,-136],[76,-120]].forEach(([x,y])=>{
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(x+12,y-14);
    ctx.lineTo(x+24,y);
    ctx.closePath();
    ctx.fill();
  });

  ctx.restore();
}

function spawnTiger(){
  tiger={
    x: -120, y: GY-38,
    vx: 1.2+Math.random()*0.5,
    walkCycle: 0,
    alive: true,
    dying: false, dyingT: 0,
    squish: 0,
  };
}

function updateTiger(dt){
  tigerSpawnTimer-=dt;
  if(tigerSpawnTimer<=0){ tigerSpawnTimer=120; if(!tiger||!tiger.alive) spawnTiger(); }
  if(!tiger) return;

  if(tiger.dying){
    tiger.dyingT+=dt;
    tiger.y+=4*dt*60; // fall down
    if(tiger.dyingT>1.2){ tiger=null; }
    return;
  }

  tiger.walkCycle+=tiger.vx*0.08*dt*60;
  tiger.x+=tiger.vx*dt*60;
  if(tiger.x>W+150){
    tiger=null;
    return;
  }

  // egg collision
  const e=S.egg;
  if(e&&e.active&&tiger.alive){
    if(Math.abs(e.x-tiger.x)<55 && Math.abs(e.y-tiger.y)<40){
      tiger.alive=false; tiger.dying=true;
      S.eggs=Math.min(S.eggs+1,99);
      addPopup(tiger.x,tiger.y-60,'🐯 TIGER DOWN!','#ff8800',true);
      addPopup(tiger.x,tiger.y-35,'+1 EGG 🥚','#f5c842',false);
      spawnP(tiger.x,tiger.y,['#e8a020','#fff','#cc6600'],18,true,true);
      addShake(14); updateHUD();
      e.vy*=-0.5; e.vx*=0.4;
    }
  }
}

function drawTiger(){
  if(!tiger) return;
  ctx.save();
  ctx.translate(tiger.x, tiger.y);
  ctx.scale(CHARACTER_SCALE, CHARACTER_SCALE);
  if(tiger.dying){ ctx.rotate(tiger.dyingT*2); ctx.globalAlpha=Math.max(0,1-tiger.dyingT); }

  const wc=tiger.walkCycle;
  const sq=tiger.squish;

  // shadow
  ctx.fillStyle='rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0,14,38,8,0,0,Math.PI*2); ctx.fill();

  // TAIL — long curving behind
  ctx.strokeStyle='#c8601a'; ctx.lineWidth=7; ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(-32,0);
  ctx.bezierCurveTo(-55,-10+Math.sin(wc)*8,-65,-30+Math.sin(wc)*10,-55,-50+Math.sin(wc)*12);
  ctx.stroke();
  ctx.strokeStyle='#e8903a'; ctx.lineWidth=4;
  ctx.beginPath();
  ctx.moveTo(-32,0);
  ctx.bezierCurveTo(-55,-10+Math.sin(wc)*8,-65,-30+Math.sin(wc)*10,-55,-50+Math.sin(wc)*12);
  ctx.stroke();
  // tail tuft
  ctx.fillStyle='#f5d080';
  ctx.beginPath(); ctx.ellipse(-55,-52+Math.sin(wc)*12,8,6,0.4,0,Math.PI*2); ctx.fill();

  // LEGS — walking animation
  const legColors=['#c8601a','#b85010'];
  [[-20,1],[-5,-1],[10,1],[25,-1]].forEach(([lx,phase],i)=>{
    const swing=Math.sin(wc+i*1.57)*10;
    ctx.fillStyle=legColors[i%2];
    ctx.beginPath(); ctx.roundRect(lx-4,4+Math.abs(swing*0.3),8,20+swing,3); ctx.fill();
    // paw
    ctx.fillStyle='#e87040';
    ctx.beginPath(); ctx.ellipse(lx,24+swing*0.5,7,5,0,0,Math.PI*2); ctx.fill();
  });

  // BODY
  const bodyG=ctx.createLinearGradient(-35,-20,35,10);
  bodyG.addColorStop(0,'#e8902a'); bodyG.addColorStop(1,'#c8601a');
  ctx.fillStyle=bodyG;
  ctx.beginPath(); ctx.ellipse(0,0,38,22,0,0,Math.PI*2); ctx.fill();

  // STRIPES on body
  ctx.strokeStyle='rgba(60,20,0,0.35)'; ctx.lineWidth=3; ctx.lineCap='round';
  [[-15,-18,-18,12],[0,-22,0,14],[15,-20,18,12]].forEach(([x1,y1,x2,y2])=>{
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  });

  // BELLY lighter patch
  ctx.fillStyle='rgba(255,220,160,0.45)';
  ctx.beginPath(); ctx.ellipse(5,6,20,12,0,0,Math.PI*2); ctx.fill();

  // NECK
  ctx.fillStyle='#d87020';
  ctx.beginPath(); ctx.ellipse(28,-10,16,18,0.4,0,Math.PI*2); ctx.fill();

  // BIG HEAD
  const headG=ctx.createRadialGradient(35,-25,5,35,-22,28);
  headG.addColorStop(0,'#f0a040'); headG.addColorStop(1,'#c86018');
  ctx.fillStyle=headG;
  ctx.beginPath(); ctx.ellipse(35,-22,24,20,0,0,Math.PI*2); ctx.fill();

  // ears
  ctx.fillStyle='#c86018';
  ctx.beginPath(); ctx.moveTo(22,-38); ctx.lineTo(14,-52); ctx.lineTo(30,-40); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(46,-38); ctx.lineTo(52,-52); ctx.lineTo(40,-40); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#ff9060';
  ctx.beginPath(); ctx.moveTo(23,-38); ctx.lineTo(18,-48); ctx.lineTo(29,-40); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(45,-38); ctx.lineTo(49,-48); ctx.lineTo(41,-40); ctx.closePath(); ctx.fill();

  // head stripes
  ctx.strokeStyle='rgba(60,20,0,0.3)'; ctx.lineWidth=2;
  [[22,-38,24,-18],[35,-42,35,-22],[48,-38,46,-18]].forEach(([x1,y1,x2,y2])=>{
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  });

  // EYES
  ctx.fillStyle='#fff';
  ctx.beginPath(); ctx.ellipse(28,-26,7,7,0,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(42,-26,7,7,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#d4a000'; // amber iris
  ctx.beginPath(); ctx.arc(28,-26,5,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(42,-26,5,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#111';
  ctx.beginPath(); ctx.arc(29,-26,2.8,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(43,-26,2.8,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#fff';
  ctx.beginPath(); ctx.arc(27,-27.5,1.1,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(41,-27.5,1.1,0,Math.PI*2); ctx.fill();
  // angry brow
  ctx.strokeStyle='#3d1a00'; ctx.lineWidth=2.5; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(21,-33); ctx.lineTo(33,-30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(49,-33); ctx.lineTo(37,-30); ctx.stroke();

  // NOSE
  ctx.fillStyle='#cc5533';
  ctx.beginPath(); ctx.ellipse(35,-19,7,5,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#aa2200';
  ctx.beginPath(); ctx.ellipse(33,-19,2,1.5,0,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(37,-19,2,1.5,0,0,Math.PI*2); ctx.fill();

  // MOUTH
  ctx.strokeStyle='#7a2800'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(35,-14); ctx.lineTo(30,-10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(35,-14); ctx.lineTo(40,-10); ctx.stroke();

  // SABER TEETH — long white fangs
  ctx.fillStyle='#fffff0';
  ctx.strokeStyle='#ccc'; ctx.lineWidth=1;
  // left fang
  ctx.beginPath();
  ctx.moveTo(28,-14); ctx.lineTo(24,-14); ctx.lineTo(25,6); ctx.lineTo(28,6); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // right fang
  ctx.beginPath();
  ctx.moveTo(42,-14); ctx.lineTo(46,-14); ctx.lineTo(45,6); ctx.lineTo(42,6); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // fang tips slight curve
  ctx.fillStyle='#e0e0d0';
  ctx.beginPath(); ctx.ellipse(26.5,5,2,2.5,0,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(43.5,5,2,2.5,0,0,Math.PI*2); ctx.fill();

  // whiskers — from cheeks at nose level (35, -17)
  ctx.strokeStyle='rgba(255,240,200,0.75)'; ctx.lineWidth=1.2; ctx.lineCap='round';
  // left cheek whiskers
  ctx.beginPath(); ctx.moveTo(28,-17); ctx.lineTo(6,-14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(28,-19); ctx.lineTo(6,-20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(28,-15); ctx.lineTo(8,-10); ctx.stroke();
  // right cheek whiskers
  ctx.beginPath(); ctx.moveTo(42,-17); ctx.lineTo(64,-14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(42,-19); ctx.lineTo(64,-20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(42,-15); ctx.lineTo(62,-10); ctx.stroke();

  // dead X when dying
  if(tiger.dying){
    ctx.strokeStyle='#ff2200'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(22,-32); ctx.lineTo(34,-20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34,-32); ctx.lineTo(22,-20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36,-32); ctx.lineTo(48,-20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(48,-32); ctx.lineTo(36,-20); ctx.stroke();
  }

  ctx.restore();
}


function startLoop(){ if(raf)cancelAnimationFrame(raf); lastTick=performance.now(); raf=requestAnimationFrame(tick); }

function tick(ts){
  if(typeof gamePaused !== 'undefined' && gamePaused){lastTick=ts;raf=null;return;}
  const dt=Math.min((ts-lastTick)/1000,.1); lastTick=ts;
  now=ts; // cache for all draw calls this frame
  if(S.phase==='over'){
    raf=null;
    return;
  }
  if(typeof reducedMotion !== 'function' || !reducedMotion())updateWeird(dt);
  if((S.startCountdown||0) > 0){
    S.startCountdown = Math.max(0, S.startCountdown - dt);
  }

  shakeX=(Math.random()-.5)*shakeMag;
  shakeY=(Math.random()-.5)*shakeMag;
  shakeMag=Math.max(0, shakeMag * Math.pow(0.72, dt*60)); if(shakeMag<.3)shakeMag=0;

  ctx.save();
  ctx.translate(shakeX,shakeY);
  ctx.clearRect(-20,-20,W+40,H+40);

  drawBG();
  drawMoon();
  updateMoon(dt);
  updateBird(dt);
  drawBird();
  updateSmallBirds(dt);
  drawSmallBirds();
  updateNeckBird(dt);
  drawNeckBird();
  updateBat(dt);
  drawBat();
  updateTRex(dt);
  drawTRex();
  updateTiger(dt);
  drawTiger();
  updateFlyingCrocodile(dt);
  drawFlyingCrocodile();
  updateDrawFeathers(dt);
  updateAimReactions();
  S.blocks.forEach(b=>{ if(b.hitCooldown>0) b.hitCooldown--; });
  S.cavemen.forEach(c=>{ if(c.hitCooldown>0) c.hitCooldown--; });

  // Full-screen impact flashes are omitted for photosensitivity.
  S.flashTimer=0;

  // ── Update caveman state (physics, timers, falling) ─────
  S.cavemen.forEach(c=>{
    if(c.hitTimer>0) c.hitTimer--;
    if(c.burnTimer>0) c.burnTimer=Math.max(0,c.burnTimer-dt);
    if(c.frozen){
      c.frozenTimer = Math.max(0, (c.frozenTimer||0) - dt);
      if(c.frozenTimer===0){
        c.frozen = false;
      }
    }
    if(c.alive && !c.falling){
      c.blinkTimer=(c.blinkTimer||0)+dt;
      if(c.blinkTimer>5.2) c.blinkTimer=0;
      if(c.kind==='gnome' || c.kind==='bossgnome'){
        c.noseScratchTimer=(c.noseScratchTimer||0)+dt;
        if(c.noseScratchTimer>15) c.noseScratchTimer=0;
      }
      if(c.kind==='bossgnome'){
        c.laughTimer=(c.laughTimer||0)+dt;
        if((c.missTimer||0) > 0){
          c.missTimer = Math.max(0, (c.missTimer||0) - dt);
          c.laughPulse = 1.5;
          c.missPopupTimer = (c.missPopupTimer||0) - dt;
          if(c.missTimer>0 && c.missPopupTimer<=0){
            addPopup(c.x, c.y-80, 'HA!', '#ffe08a', true);
            c.missPopupTimer = 0.8;
          }
        } else {
          c.laughPulse=Math.max(0,(c.laughPulse||0)-dt*1.2);
        }
        c.patrolTimer=(c.patrolTimer||0)-dt;
        c.homeX = c.homeX ?? c.x;
        c.homeY = c.homeY ?? c.y;
        c.hoverPhase = (c.hoverPhase||0) + dt * 3.8;
        c.driftPhase = (c.driftPhase||0) + dt * 2.1;

        if((c.patrolTimer||0) <= 0){
          c.patrolDir = (c.patrolDir||1) * -1;
          c.patrolTimer = 0.7 + Math.random()*1.1;
        }

        const patrolTarget = c.homeX + (c.patrolDir||1) * (c.patrolRange||30);
        const dx = patrolTarget - c.x;
        if(Math.abs(dx) > 2){
          c.x += Math.sign(dx) * (c.patrolSpeed||14) * dt;
        }
        c.x += Math.cos(c.driftPhase||0) * (c.driftAmp||24) * dt;
        c.y = c.homeY +
          Math.sin(c.hoverPhase||0) * (c.hoverAmp||18) +
          Math.sin((c.hoverPhase||0) * 0.55 + 1.1) * ((c.hoverAmp||18) * 0.42);

        if(c.laughTimer>15){
          c.laughTimer=0;
          c.laughPulse=1.2;
          addPopup(c.x,c.y-70,'Ha ha ha','#ffe08a',true);
        }
      }
    }

    // check if caveman still has something solid under them
    if(c.alive && !c.falling){
      const supported =
        c.y >= GY - 50 || // on the ground already
        S.blocks.some(b =>
          b.hp > 0 &&
          c.x >= b.x && c.x <= b.x + b.w &&           // feet must be directly over the block
          c.y + 35 >= b.y - b.h &&                    // feet reach the top surface
          c.y + 40 <= b.y - b.h + 10                  // allow the original standing offset
        );
      if(!supported && c.kind!=='bossgnome'){
        c.falling = true;
        c.vy = 0;
        c.vx = (Math.random() - 0.5) * 2;
      }
    }
    if(c.alive && c.falling){
      c.vy = (c.vy||0) + GRAV;
      c.x += (c.vx||0);
      c.y += c.vy;

      const crushed = S.cavemen.find(o =>
        o !== c &&
        o.alive &&
        !o.falling &&
        c.vy > 0 &&
        c.y < o.y &&
        Math.abs(c.x - o.x) < 22 &&
        c.y + 34 >= o.y - 18
      );
      if(crushed){
        if(crushed.kind!=='bossgnome'){
          crushed.alive = false;
          crushed.hitTimer = 32;
          addPopup(crushed.x, crushed.y-42, 'SPLAT!', '#ff8800', true);
          spawnFeathers(crushed.x, crushed.y, ['#c8905a','#8b6010','#d4a06a'], 3);
          addShake(8);
          updateHUD();
        }
      }

      if(c.y >= GY - 40){
        c.y = GY - 40;
        c.falling = false; c.vy = 0; c.vx = 0;
        c.hitTimer = 32;
        if(c.alive && c.kind!=='bossgnome'){
          c.alive = false;
          addPopup(c.x, c.y-50, 'SPLAT!', '#ff8800', true);
          spawnFeathers(c.x, c.y, ['#c8905a','#8b6010','#d4a06a'], 3);
          addShake(8); updateHUD();
        }
      }
    }
  });

  // ── Draw: blocks first, gnomes in front (never behind) ──
  S.blocks.forEach(drawBlock);
  S.cavemen.forEach(drawCaveman);
  drawTrajectory(); drawSlingshot(); drawTrail();

  if(S.phase==='aim'){
    const pulse=.5+.5*Math.sin(now/200);
    ctx.save(); ctx.globalAlpha=.18*pulse; ctx.fillStyle='#fff';
    ctx.beginPath(); ctx.arc(S.pullX,S.pullY,34+pulse*8,0,Math.PI*2); ctx.fill(); ctx.restore();
    drawEgg(S.pullX,S.pullY,0,false,getEggRadius(),getNextEggType());
  } else if(S.egg){
    if(S.egg.active) updateEgg(dt);
    drawEgg(S.egg.x,S.egg.y,S.egg.cracks,S.egg.shakeTmr>0,S.egg.r,S.egg.powerType);
  }

  S.particles=S.particles.filter(p=>p.life>0);
  S.particles.forEach(p=>{
    p.x+=p.vx*dt*60; p.y+=p.vy*dt*60; p.vy+=.13*dt*60; p.vx*=Math.pow(0.97, dt*60); p.life-=p.decay*dt*60;
    ctx.save(); ctx.globalAlpha=Math.max(0,p.life); ctx.fillStyle=p.color;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill(); ctx.restore();
  });

  drawImpacts(dt);
  drawPopups(dt);
  drawWeirdBanner();
  
  // Handle next hint (drag hint after welcome)
  if(S.nextHint && (S.startCountdown||0) <= (getLevelTime(S.lvl) - S.nextHint.showAt)){
    S.infoBubble = { 
      text: S.nextHint.text, 
      timer: Math.min(S.nextHint.duration, getLevelTime(S.lvl) - (S.startCountdown||0)),
      life: S.nextHint.duration,
      big: false,
      blinking: true,
      x: SX,
      y: SY - 50
    };
    S.nextHint = null; // show once
  }
  
  drawInfoBubble();
  drawStartCountdown();
  drawTimerBar();
  ctx.restore();

  updateTimer(dt);
  tickCombo();
  const timerSecond=Math.ceil(S.timeLeft);
  if(timerSecond!==lastHudSecond){
    lastHudSecond=timerSecond;
    updateHUD();
  }

  if(S.phase==='over'){
    raf=null;
    return;
  }

  if(S.phase==='settle'){
    S.settleTimer--;
    if(S.settleTimer<=0){
      const alive=S.cavemen.filter(c=>c.alive).length;
      if(alive===0){ endGame(true,'🎉 LEVEL CLEAR!','All garden gnomes smashed!'); return; }
      else if(S.eggs<=0){ endGame(false,'💀 OUT OF EGGS!',`${alive} garden gnome survived...`); return; }
      else { S.phase='aim'; S.pullX=SX; S.pullY=SY; S.egg=null; S.bandAnim=null; }
    }
  }

  raf=requestAnimationFrame(tick);
}

// ── INPUT ─────────────────────────────────────────────
function getXY(e){
  const r=canvas.getBoundingClientRect(),scx=W/r.width,scy=H/r.height;
  const s=e.touches?e.touches[0]:e;
  return{x:(s.clientX-r.left)*scx,y:(s.clientY-r.top)*scy};
}
canvas.addEventListener('mousedown',e=>{
  unlockAC(); if(S.phase!=='aim' || (S.startCountdown||0)>0)return;
  const{x,y}=getXY(e); if(Math.hypot(x-S.pullX,y-S.pullY)<44)S.dragging=true;
});
canvas.addEventListener('touchstart',e=>{
  e.preventDefault(); unlockAC(); if(S.phase!=='aim' || (S.startCountdown||0)>0)return;
  const{x,y}=getXY(e); if(Math.hypot(x-S.pullX,y-S.pullY)<44)S.dragging=true;
},{passive:false});
function onMove(e){
  if(!S.dragging)return; if(e.cancelable)e.preventDefault();
  const{x,y}=getXY(e),d=Math.hypot(x-SX,y-SY),cl=Math.min(d,MAXPULL),a=Math.atan2(y-SY,x-SX);
  S.pullX=SX+Math.cos(a)*cl; S.pullY=SY+Math.sin(a)*cl;
}
canvas.addEventListener('mousemove',onMove);
canvas.addEventListener('touchmove',onMove,{passive:false});
function onRelease(){
  if((S.startCountdown||0)>0){ S.dragging=false; return; }
  if(!S.dragging)return; S.dragging=false;
  const dx=SX-S.pullX,dy=SY-S.pullY;
  const dist=Math.hypot(dx,dy);
  if(dist>12){
    const t=dist/MAXPULL;                      // 0..1
    const powerScale=(0.17+t*0.13)*0.75;  // linear: starts strong, tapers at full pull
    launchEgg((dx/dist)*dist*powerScale,(dy/dist)*dist*powerScale);
  } else{S.pullX=SX;S.pullY=SY;}
}
canvas.addEventListener('mouseup',onRelease);
canvas.addEventListener('touchend',onRelease);
const overlayEl = document.getElementById('overlay');
overlayEl.addEventListener('click', e => {
  if(!overlayEl.classList.contains('show')) return;
  if(e.target.closest('#restartBtn')) return;
  nextLevel();
});
document.addEventListener('fullscreenchange', refreshFullscreenButton);
document.addEventListener('webkitfullscreenchange', refreshFullscreenButton);

// ── BOOT ─────────────────────────────────────────────
initGame(1);
refreshFullscreenButton();
refreshSoundButton();
startLoop();

// Audited integration: replace inline handlers for the site's CSP.
for (const [id,handler] of Object.entries({fsBtnIn:toggleFullscreen,soundBtnIn:toggleSound,exitBtnIn:exitGame,restartBtn:nextLevel,endingBtn:startFromBeginning,recipeDismiss:dismissRecipe})) document.getElementById(id).addEventListener('click',handler);
canvas.addEventListener('keydown',event=>{
 if((typeof gamePaused !== 'undefined' && gamePaused)||S.phase!=='aim'||(S.startCountdown||0)>0)return;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
  event.preventDefault();S.dragging=true;const dx=event.key==='ArrowLeft'?-10:event.key==='ArrowRight'?10:0;const dy=event.key==='ArrowUp'?-10:event.key==='ArrowDown'?10:0;
  const x=S.pullX+dx-SX,y=S.pullY+dy-SY,d=Math.hypot(x,y),scale=d>MAXPULL?MAXPULL/d:1;S.pullX=SX+x*scale;S.pullY=SY+y*scale;
 }else if(event.key===' '||event.key==='Enter'){event.preventDefault();onRelease();}
});
