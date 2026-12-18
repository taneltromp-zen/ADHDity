/* global S, SX, SY, W, MAXPULL, onRelease, startLoop, masterGain, soundEnabled, raf, cleanupActiveEggAudio */
// Native controls complement the original pointer and keyboard game.
let gamePaused = false;
const pauseControl = document.getElementById('pauseGame');
const practiceControl = document.getElementById('practiceMode');
const gameStatus = document.getElementById('gameStatus');
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.lessMotion === 'true';
try { document.documentElement.dataset.lessMotion = String(JSON.parse(localStorage.getItem('adhdity_support_v1') || '{}').lessMotion === true); } catch { /* Optional storage. */ }
function pauseGame(next) {
  gamePaused = next;
  pauseControl.textContent = next ? 'Resume game' : 'Pause game';
  pauseControl.setAttribute('aria-pressed', String(next));
  masterGain.gain.value = next ? 0 : soundEnabled ? .35 : 0;
  if (next) { cancelAnimationFrame(raf); cleanupActiveEggAudio(); }
  else startLoop();
  gameStatus.textContent = next ? 'Game paused. Your timer and position are held.' : 'Game resumed.';
}
pauseControl.addEventListener('click', () => pauseGame(!gamePaused));
document.addEventListener('visibilitychange', () => { if (document.hidden && !gamePaused) pauseGame(true); });
practiceControl.addEventListener('change', () => {
  gameStatus.textContent = practiceControl.checked ? 'Untimed practice on. There is no countdown limit.' : 'Timed play on.';
});
const angle = document.getElementById('aimAngle');
const strength = document.getElementById('aimStrength');
function aimFromControls() {
  document.getElementById('angleValue').value = angle.value + ' degrees';
  document.getElementById('strengthValue').value = strength.value + '%';
  if (S.phase !== 'aim' || gamePaused) return;
  const radians = Number(angle.value) * Math.PI / 180;
  const distance = Number(strength.value) / 100 * MAXPULL;
  S.dragging = true;
  S.pullX = SX + Math.cos(radians) * distance;
  S.pullY = SY + Math.sin(radians) * distance;
}
angle.addEventListener('input', aimFromControls);
strength.addEventListener('input', aimFromControls);
document.getElementById('launchControl').addEventListener('click', () => {
  if (gamePaused) { gameStatus.textContent = 'Resume the game before launching.'; return; }
  if (S.phase !== 'aim' || S.startCountdown > 0) { gameStatus.textContent = 'Wait for the current shot or opening countdown to finish.'; return; }
  aimFromControls(); onRelease();
});
let previousState = '';
setInterval(() => {
  const targets = (S.cavemen || []).filter(c => c.alive);
  const state = JSON.stringify([S.lvl,S.eggs,targets.length,S.phase]);
  if (state !== previousState && !gamePaused) {
    previousState = state;
    const positions = targets.map(c => Math.round(c.x / W * 100) + '% from the left').join(', ');
    const message = `Level ${S.lvl}. ${S.eggs} eggs left. ${targets.length} targets remaining${positions ? ', at ' + positions : ''}. ${S.phase === 'aim' ? 'Ready to aim.' : S.phase === 'over' ? 'Round finished.' : 'Shot in motion.'}`;
    gameStatus.textContent = message;
    document.getElementById('boardDescription').textContent = message + ' The launcher is on the right. Shots travel left; obstacles may block the path.';
  }
}, 500);
const overlays = [...document.querySelectorAll('#overlay,#endingOverlay,#recipeOverlay')];
let activeOverlay = null;
function syncOverlay() {
  const next = overlays.find(el => el.classList.contains('show')) || null;
  if (next === activeOverlay) return;
  activeOverlay = next;
  document.getElementById('gameHud').inert = Boolean(next);
  document.getElementById('gameCanvas').inert = Boolean(next);
  document.getElementById('gameAccessibility').inert = Boolean(next);
  if (next) next.querySelector('button')?.focus();
  else document.getElementById('gameCanvas').focus({preventScroll:true});
}
for (const el of overlays) {
  el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true');
  const heading=el.querySelector('h2'); if (!heading.id) heading.id=el.id+'Heading';
  el.setAttribute('aria-labelledby',heading.id);
  new MutationObserver(syncOverlay).observe(el,{attributes:true,attributeFilter:['class']});
}
document.addEventListener('keydown', event => {
  if (activeOverlay && event.key === 'Tab') { event.preventDefault(); activeOverlay.querySelector('button')?.focus(); }
  if (event.target.id === 'gameCanvas' && event.key.toLowerCase() === 'p') { event.preventDefault(); pauseGame(!gamePaused); }
});
