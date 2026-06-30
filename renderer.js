// ============================================================
// NEKO — Renderer v3  ✦  SVG Ragdoll Cat + CSS Animations
// ============================================================
'use strict';

// ─── States ───────────────────────────────────────────────
const STATES = {
  IDLE:'idle', SLEEPING:'sleeping', WALKING:'walking', RUNNING:'running',
  TYPING_SLOW:'typing_slow', TYPING_FAST:'typing_fast', PASSWORD:'password',
  SURPRISED:'surprised', STRESSED:'stressed', CELEBRATING:'celebrating',
  FOCUSED:'focused', PETTING:'petting', LOW_BATTERY:'low_battery',
};

const APP_MOODS = {
  'Terminal':'stressed','iTerm':'stressed','iTerm2':'stressed',
  'Xcode':'focused','Code':'focused','Cursor':'focused','Zed':'focused',
  'Spotify':'celebrating','Music':'celebrating',
  'Netflix':'low_battery','YouTube':'idle',
  'Chess':'surprised','Photos':'petting','Figma':'focused',
};

// ─── SVG Cat Controller ───────────────────────────────────
class SVGCatController {
  constructor() {
    this.svg       = document.getElementById('neko-cat');
    this.sitPose   = document.getElementById('pose-sitting');
    this.walkPose  = document.getElementById('pose-walking');
    this.sleepPose = document.getElementById('pose-sleeping');

    this.currentPose         = 'sitting';
    this.currentEyeVarClass  = 'eyes-normal';
    this.isBlinking          = false;
    this._blinkTimer         = null;
    this._schedBlink();
  }

  // ── Public ──────────────────────────────────────────────

  setState(state) {
    // Swap state CSS class
    const prefix = 's-';
    [...this.svg.classList].filter(c => c.startsWith(prefix))
      .forEach(c => this.svg.classList.remove(c));
    this.svg.classList.add(`s-${state}`);

    const newPose = this._poseFor(state);
    if (newPose !== this.currentPose) this._switchPose(newPose);

    this._applyExpression(state);
  }

  setDirection(dir) {
    dir === 'left'
      ? this.svg.classList.add('face-left')
      : this.svg.classList.remove('face-left');
  }

  updateEyeDir(dx, dy) {
    if (this.currentPose !== 'sitting') return;
    const S  = 2.2;
    const pl = document.getElementById('pupil-l');
    const pr = document.getElementById('pupil-r');
    if (pl) pl.setAttribute('transform', `translate(${(dx*S).toFixed(2)},${(dy*S).toFixed(2)})`);
    if (pr) pr.setAttribute('transform', `translate(${(dx*S).toFixed(2)},${(dy*S).toFixed(2)})`);
  }

  setCheeks(show) {
    this.svg.querySelectorAll('.cheek')
      .forEach(el => { el.style.opacity = show ? '1' : '0'; });
  }

  destroy() { clearTimeout(this._blinkTimer); }

  // ── Private ─────────────────────────────────────────────

  _poseFor(state) {
    if (state === STATES.SLEEPING || state === STATES.LOW_BATTERY) return 'sleeping';
    if (state === STATES.WALKING  || state === STATES.RUNNING)     return 'walking';
    return 'sitting';
  }

  _switchPose(pose) {
    // Must use 'block' not '' — CSS sets #pose-walking/sleeping to display:none
    // and setting style.display='' just removes the inline style, letting CSS win
    this.sitPose.style.display   = pose === 'sitting'  ? 'block' : 'none';
    this.walkPose.style.display  = pose === 'walking'  ? 'block' : 'none';
    this.sleepPose.style.display = pose === 'sleeping' ? 'block' : 'none';
    this.currentPose = pose;
  }

  _applyExpression(state) {
    let eyeClass = 'eyes-normal';
    switch (state) {
      case STATES.SURPRISED:   eyeClass = 'eyes-wide';  break;
      case STATES.TYPING_FAST: eyeClass = 'eyes-wide';  break;
      case STATES.PETTING:     eyeClass = 'eyes-happy'; break;
      case STATES.CELEBRATING: eyeClass = 'eyes-happy'; break;
      case STATES.LOW_BATTERY: eyeClass = null;         break;
      case STATES.SLEEPING:    eyeClass = null;         break;
      default: break;
    }
    this._showEyeVariant(eyeClass);

    const showCheeks = state === STATES.PETTING || state === STATES.CELEBRATING;
    this.setCheeks(showCheeks);

    const pwPaws = document.getElementById('pw-paws');
    const sweat  = document.getElementById('sweat-drop');
    const shock  = document.getElementById('shock-mark');
    if (pwPaws) pwPaws.style.display = state === STATES.PASSWORD  ? '' : 'none';
    if (sweat)  sweat.style.display  = state === STATES.STRESSED  ? '' : 'none';
    if (shock)  shock.style.display  = state === STATES.SURPRISED ? '' : 'none';
  }

  _showEyeVariant(cls) {
    this.svg.querySelectorAll('.eyes-variant')
      .forEach(el => { el.style.display = 'none'; });
    if (cls) {
      const el = this.svg.querySelector('.' + cls);
      if (el) el.style.display = '';
    }
    this.currentEyeVarClass = cls;
  }

  _schedBlink() {
    const delay = 2600 + Math.random() * 3400;
    this._blinkTimer = setTimeout(() => {
      this._doBlink();
      this._schedBlink();
    }, delay);
  }

  _doBlink() {
    if (this.isBlinking || this.currentPose !== 'sitting') return;
    if (!this.currentEyeVarClass) return;

    const activeEyeEl = this.svg.querySelector('.' + this.currentEyeVarClass);
    const blinkL = document.getElementById('blink-l');
    const blinkR = document.getElementById('blink-r');
    if (!blinkL || !blinkR) return;

    this.isBlinking = true;
    if (activeEyeEl) activeEyeEl.style.display = 'none';
    blinkL.style.display = '';
    blinkR.style.display = '';

    setTimeout(() => {
      blinkL.style.display = 'none';
      blinkR.style.display = 'none';
      if (activeEyeEl) activeEyeEl.style.display = '';
      this.isBlinking = false;
    }, 130);
  }
}

// ─── Particle System ─────────────────────────────────────
class Particle {
  constructor(x, y, emoji) {
    this.x = x; this.y = y; this.emoji = emoji;
    this.vx    = (Math.random() - 0.5) * 3.5;
    this.vy    = -(Math.random() * 3.5 + 1.5);
    this.life  = 1;
    this.decay = 0.013 + Math.random() * 0.008;
    this.size  = 14 + Math.random() * 8;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotSpd   = (Math.random() - 0.5) * 0.09;
  }
  update() {
    this.x += this.vx; this.y += this.vy;
    this.vy += 0.09;
    this.life -= this.decay;
    this.rotation += this.rotSpd;
  }
  draw(ctx) {
    if (this.life <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.life);
    ctx.font = `${this.size}px serif`;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.fillText(this.emoji, -this.size / 2, this.size / 2);
    ctx.restore();
  }
  get dead() { return this.life <= 0; }
}

// ─── Cat Brain (state machine) ───────────────────────────
class CatBrain {
  constructor() {
    this.state       = STATES.IDLE;
    this.particles   = [];
    this.typingSpeed = 0;
    this.lastKeyTime = 0;
    this.idleTime    = 0;
    this.isWalking   = false;
    this.isPassword  = false;
    this.lastStats   = { cpu:0, battery:100, charging:false, ram:0 };
  }

  go(s) {
    if (!this.isWalking || s === STATES.WALKING || s === STATES.RUNNING)
      this.state = s;
  }

  goTemp(s, ms) {
    const prev = this.state;
    this.state = s;
    setTimeout(() => { if (this.state === s) this.state = prev; }, ms);
  }

  update() {
    const now = Date.now();

    // Typing speed decay
    if (now - this.lastKeyTime > 1800)
      this.typingSpeed = Math.max(0, this.typingSpeed - 0.6);

    // Idle → sleeping after 5 min
    if (!this.isWalking && this.state === STATES.IDLE) {
      this.idleTime += 16;
      if (this.idleTime > 300_000) { this.state = STATES.SLEEPING; this.idleTime = 0; }
    }

    // Typing reactions
    if (!this.isWalking && !this.isPassword) {
      if (this.typingSpeed > 18)
        this.state = STATES.TYPING_FAST;
      else if (this.typingSpeed > 5)
        this.state = STATES.TYPING_SLOW;
      else if (this.typingSpeed <= 1 &&
        (this.state === STATES.TYPING_FAST || this.state === STATES.TYPING_SLOW))
        this.state = STATES.IDLE;
    }

    // Particle update
    this.particles = this.particles.filter(p => { p.update(); return !p.dead; });
  }

  onKey(speed) {
    this.idleTime = 0;
    this.typingSpeed = speed;
    this.lastKeyTime = Date.now();
    if (this.state === STATES.SLEEPING) this.state = STATES.IDLE;
  }

  onPasswordField(active) {
    this.isPassword = active;
    if (active  && this.state !== STATES.PASSWORD) this.state = STATES.PASSWORD;
    if (!active && this.state === STATES.PASSWORD)  this.state = STATES.IDLE;
  }

  onStats(s) {
    this.lastStats = s;
    if (this.isWalking || this.isPassword) return;
    if ([STATES.CELEBRATING, STATES.PETTING, STATES.SURPRISED].includes(this.state)) return;

    if (s.cpu > 88)
      this.state = STATES.STRESSED;
    else if (s.battery < 12 && !s.charging)
      this.state = STATES.LOW_BATTERY;
    else if (s.charging && (this.state === STATES.LOW_BATTERY || this.state === STATES.SLEEPING))
      this.goTemp(STATES.CELEBRATING, 3000);
    else if (this.state === STATES.STRESSED  && s.cpu > 60)  return;
    else if (this.state === STATES.STRESSED  && s.cpu < 60)  this.state = STATES.IDLE;
    else if (this.state === STATES.LOW_BATTERY && s.battery > 25) this.state = STATES.IDLE;
  }

  onActiveApp(name) {
    if (this.isWalking || this.isPassword) return;
    const mood = APP_MOODS[name];
    if (mood) {
      const key = mood.toUpperCase().replace('-','_');
      this.goTemp(STATES[key] || STATES.IDLE, 5000);
    }
  }

  onPet() {
    this.idleTime = 0;
    this.state = STATES.PETTING;
    this.spawnParticles('❤️', 4);
    this.spawnParticles('✨', 2);
    setTimeout(() => { if (this.state === STATES.PETTING) this.state = STATES.IDLE; }, 4000);
  }

  onWalkStart() { this.isWalking = true;  this.state = STATES.WALKING; }
  onWalkEnd()   { this.isWalking = false; this.state = STATES.IDLE; }

  spawnParticles(emoji, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push(new Particle(
        66 + Math.random() * 32,
        55 + Math.random() * 24,
        emoji
      ));
    }
  }

  startPomodoro()  { this.state = STATES.FOCUSED; }
  pomodoroBreak()  { this.state = STATES.SLEEPING; }
  pomodoroComplete() {
    this.state = STATES.CELEBRATING;
    this.spawnParticles('🎉', 3);
    this.spawnParticles('⭐', 3);
    setTimeout(() => { if (this.state === STATES.CELEBRATING) this.state = STATES.IDLE; }, 5000);
  }
}

// ─── Pomodoro Timer ──────────────────────────────────────
class PomodoroTimer {
  constructor(brain) {
    this.brain    = brain;
    this.running  = false; this.onBreak = false;
    this.elapsed  = 0;     this.total   = 25 * 60;
    this.breakLen = 5 * 60; this.lastTick = null;
    this.hud      = document.getElementById('pomodoro-hud');
    this.timeEl   = document.getElementById('pomodoro-time');
    this.labelEl  = document.getElementById('pomodoro-label');
    this.hud.addEventListener('click', () => {
      this.running ? this.pause() : this.resume();
    });
  }
  start() {
    this.elapsed = 0; this.onBreak = false; this.total = 25 * 60;
    this.running = true; this.lastTick = Date.now();
    this.hud.classList.add('visible');
    this.brain.startPomodoro();
    this._upd();
  }
  pause()  { this.running = false; }
  resume() {
    if (this.hud.classList.contains('visible')) {
      this.running = true; this.lastTick = Date.now();
    } else { this.start(); }
  }
  stop() {
    this.running = false;
    this.hud.classList.remove('visible');
    this.brain.state = STATES.IDLE;
  }
  tick() {
    if (!this.running) return;
    const now = Date.now();
    this.elapsed += (now - this.lastTick) / 1000;
    this.lastTick = now;

    if (this.elapsed >= this.total) {
      if (!this.onBreak) {
        this.onBreak = true; this.elapsed = 0; this.total = this.breakLen;
        this.brain.pomodoroComplete();
        showSpeech('Work done! Take a break 🎉');
        this.labelEl.textContent = 'Break';
      } else {
        this.onBreak = false; this.elapsed = 0; this.total = 25 * 60;
        this.brain.startPomodoro();
        showSpeech('Break over! Back to work 💪');
        this.labelEl.textContent = 'Focus';
      }
    }
    this._upd();
    if (!this.onBreak && this.brain.state === STATES.SLEEPING)
      this.brain.state = STATES.FOCUSED;
    else if (this.onBreak && this.brain.state === STATES.FOCUSED)
      this.brain.pomodoroBreak();
  }
  _upd() {
    const rem = Math.max(0, this.total - this.elapsed);
    const m = Math.floor(rem / 60), s = Math.floor(rem % 60);
    this.timeEl.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }
}

// ─── Speech Bubble ───────────────────────────────────────
let _speechT;
function showSpeech(txt, ms = 2500) {
  const el = document.getElementById('speech-bubble');
  el.textContent = txt;
  el.classList.add('visible');
  clearTimeout(_speechT);
  _speechT = setTimeout(() => el.classList.remove('visible'), ms);
}

// ─── Quick Menu ──────────────────────────────────────────
class QuickMenu {
  constructor(brain) {
    this.brain   = brain;
    this.el      = document.getElementById('quick-menu');
    this.visible = false;
  }
  show() {
    if (this.visible) return;
    this.visible = true;
    window.neko.expandWindow(true);
    _setClickthrough(false);
    setTimeout(() => this.el.classList.add('visible'), 30);
  }
  hide() {
    if (!this.visible) return;
    this.visible = false;
    this.el.classList.remove('visible');
    setTimeout(() => {
      window.neko.expandWindow(false);
      _setClickthrough(true);
    }, 200);
  }
  toggle() { this.visible ? this.hide() : this.show(); }
  handle(action) {
    switch (action) {
      case 'close-menu':   this.hide(); break;
      case 'pomodoro':     pomodoro.resume(); this.hide(); break;
      case 'stats-toggle': statsHud.toggle(); this.hide(); break;
      default:
        window.neko.action(action);
        this.hide();
        brain.spawnParticles('✨', 3);
    }
  }
}

// ─── Stats HUD ───────────────────────────────────────────
class StatsHUD {
  constructor() {
    this.el = document.getElementById('stats-hud');
    this.visible = false;
  }
  toggle() {
    this.visible = !this.visible;
    this.el.classList.toggle('visible', this.visible);
  }
  update(s) {
    document.getElementById('stat-cpu').textContent = `${s.cpu}%`;
    document.getElementById('stat-ram').textContent = `${s.ram}%`;
    document.getElementById('stat-bat').textContent = `${s.battery}%${s.charging ? '⚡' : ''}`;
    document.getElementById('stat-cpu').style.color = s.cpu > 80     ? '#F66' : '#7DF';
    document.getElementById('stat-bat').style.color = s.battery < 20 ? '#F66' : '#7DF';
  }
}

// ─── Init ────────────────────────────────────────────────
const svgCat   = new SVGCatController();
const brain    = new CatBrain();
const pomodoro = new PomodoroTimer(brain);
const menu     = new QuickMenu(brain);
const statsHud = new StatsHUD();

// Particle canvas (2× HiDPI)
const pCanvas = document.getElementById('particle-canvas');
const pCtx    = pCanvas.getContext('2d');
pCtx.scale(2, 2);

// Bind menu buttons
document.getElementById('quick-menu').querySelectorAll('.menu-btn')
  .forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    menu.handle(btn.dataset.action);
  }));

// ─── Interaction ─────────────────────────────────────────
const catWrap  = document.getElementById('cat-wrap');
let clientX = 0, clientY = 0;
let dragActive = false, didDrag = false;
let dragStart  = null, winStart = null;

// Debounce setClickthrough — only IPC when state changes to avoid render glitches
let _ctState = true;
function _setClickthrough(val) {
  if (val !== _ctState) {
    _ctState = val;
    window.neko.setClickthrough(val);
  }
}

// Mouse tracking + hover-based click-through toggle
window.addEventListener('mousemove', e => {
  clientX = e.clientX; clientY = e.clientY;

  if (!menu.visible && !dragActive) {
    const rect   = catWrap.getBoundingClientRect();
    const inside = e.clientX >= rect.left && e.clientX <= rect.right &&
                   e.clientY >= rect.top  && e.clientY <= rect.bottom;
    _setClickthrough(!inside);
  }

  // Window drag
  if (dragActive && dragStart && winStart) {
    const moveX = e.screenX - dragStart.x;
    const moveY = e.screenY - dragStart.y;
    if (Math.abs(moveX) > 3 || Math.abs(moveY) > 3) {
      didDrag = true;
      window.neko.moveWindow(winStart.x + moveX, winStart.y + moveY);
    }
  }
});

// Drag start
catWrap.addEventListener('mousedown', e => {
  if (e.button !== 0) return;
  if (menu.visible) { menu.hide(); return; }
  _setClickthrough(false);
  dragActive = true;
  didDrag    = false;
  dragStart  = { x: e.screenX, y: e.screenY };
  winStart   = window.neko.getPosition();
  e.preventDefault();
});

// Drag end / click
window.addEventListener('mouseup', e => {
  if (!dragActive) return;
  dragActive = false;
  if (!didDrag) {
    brain.onPet();
    showSpeech(rndMsg('pet'), 2200);
  }
  didDrag = false;
  if (!menu.visible) _setClickthrough(true);
});

// Right-click = quick menu
catWrap.addEventListener('contextmenu', e => {
  e.preventDefault();
  e.stopPropagation();
  menu.toggle();
});

// ─── IPC listeners ───────────────────────────────────────
window.neko.on('keyboard',       evt    => brain.onKey(evt.speed));
window.neko.on('password-field', active => brain.onPasswordField(active));
window.neko.on('active-app',     name   => brain.onActiveApp(name));
window.neko.on('stats',          s      => { brain.onStats(s); statsHud.update(s); });
window.neko.on('walk-start', data => {
  brain.onWalkStart();
  svgCat.setDirection((data && data.direction) || 'right');
  if (data && data.duration < 3000) brain.state = STATES.RUNNING;
});
window.neko.on('walk-end', () => {
  brain.onWalkEnd();
  svgCat.setDirection('right');
  showSpeech(rndMsg('walk'), 2000);
  brain.spawnParticles('🐾', 2);
});
window.neko.on('action-done', act => {
  if (act === 'screenshot') showSpeech('📸 Screenshot saved!', 2500);
});

// ─── Messages ────────────────────────────────────────────
const MSGS = {
  pet:  ['Purrr~ 😸','More please!','(=^･ω･^=)','nyaa~','So comfy!','♡','I love you!','Meow~ ❤️'],
  walk: ['I explored!','Nice stretch~','🐾 All done!','New view!','Back home!'],
  idle: ['Watching you 👀','…meow?','Right-click me~','Tap me!','Thinking…','…zzzz'],
};
function rndMsg(t) {
  const a = MSGS[t] || MSGS.idle;
  return a[Math.floor(Math.random() * a.length)];
}

// Occasional idle speech
setInterval(() => {
  if (brain.state === STATES.IDLE && Math.random() < 0.07)
    showSpeech(rndMsg('idle'), 2200);
}, 16000);

// Time-based mood on startup
setTimeout(() => {
  const h = new Date().getHours();
  if (brain.state !== STATES.IDLE) return;
  if (h >= 23 || h < 6)
    { brain.goTemp(STATES.LOW_BATTERY, 8000); showSpeech("It's late… 🌙", 3000); }
  else if (h >= 6 && h < 9)
    { brain.spawnParticles('☀️', 3); showSpeech('Good morning! 🌅', 3000); }
}, 3500);

// ─── Eye tracking ────────────────────────────────────────
const SVG_SCALE = 164 / 124;
const EYE_SVG_X = 62;
const EYE_SVG_Y = 51;

function updateEyes() {
  if (svgCat.currentPose !== 'sitting') return;
  const rect     = catWrap.getBoundingClientRect();
  const eyeCliX  = rect.left + EYE_SVG_X * SVG_SCALE;
  const eyeCliY  = rect.top  + EYE_SVG_Y * SVG_SCALE;
  const dx = clientX - eyeCliX;
  const dy = clientY - eyeCliY;
  const dist = Math.hypot(dx, dy) || 1;
  const factor = Math.min(1, dist / 130);
  svgCat.updateEyeDir(
    dist < 6 ? 0 : (dx / dist) * factor,
    dist < 6 ? 0 : (dy / dist) * factor
  );
}

// ─── Main loop ───────────────────────────────────────────
let lastState   = null;
let lastPomTick = 0;

function loop(ts) {
  brain.update();

  if (brain.state !== lastState) {
    svgCat.setState(brain.state);
    lastState = brain.state;
  }

  updateEyes();

  pCtx.clearRect(0, 0, 164, 204);
  brain.particles.forEach(p => p.draw(pCtx));

  if (ts - lastPomTick > 1000) { pomodoro.tick(); lastPomTick = ts; }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
