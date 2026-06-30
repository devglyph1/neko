// ============================================================
// NEKO — Desktop Cat Companion — Main Process
// ============================================================
'use strict';

const { app, BrowserWindow, ipcMain, screen, shell } = require('electron');
const si = require('systeminformation');
const { exec, spawn } = require('child_process');
const path = require('path');

let win;
let keyMonitor;
let walkIntervalId;
let walkTick = null;   // active walk interval — only one walk at a time

// ─── App Bootstrap ────────────────────────────────────────
app.whenReady().then(() => {
  createWindow();
  startSystemMonitor();
  startKeyboardMonitor();
  startActiveAppMonitor();
  scheduleRandomWalk();
});

app.on('window-all-closed', () => {
  if (keyMonitor) keyMonitor.kill();
  if (walkIntervalId) clearInterval(walkIntervalId);
  app.quit();
});

// ─── Window ───────────────────────────────────────────────
function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  win = new BrowserWindow({
    width: 180,
    height: 260,
    x: width - 200,
    y: height - 280,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    focusable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // screen-saver level survives macOS Spaces swipe transitions
  win.setAlwaysOnTop(true, 'screen-saver', 1);
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile('index.html');

  // Reassert always-on-top every 4s — macOS can quietly demote it after
  // permission dialogs, Mission Control gestures, or fullscreen transitions
  setInterval(() => {
    if (win && !win.isDestroyed()) {
      win.setAlwaysOnTop(true, 'screen-saver', 1);
    }
  }, 4000);

  // Start click-through; renderer tells us when to turn it off
  win.setIgnoreMouseEvents(true, { forward: true });

  // ── IPC handlers ──
  ipcMain.on('set-clickthrough', (_, enabled) => {
    if (!win.isDestroyed()) win.setIgnoreMouseEvents(enabled, { forward: true });
  });

  ipcMain.on('move-window', (_, x, y) => {
    if (!win.isDestroyed()) win.setPosition(Math.round(x), Math.round(y));
  });

  // Expand / collapse window UPWARD for the quick-action menu
  ipcMain.on('expand-window', (_, open) => {
    if (win.isDestroyed()) return;
    const [x, y] = win.getPosition();
    const [w, h] = win.getSize();
    if (open) {
      const expand = 215;
      win.setSize(w, 260 + expand);
      win.setPosition(x, Math.max(0, y - expand));
    } else {
      const shrink = h - 260;
      win.setSize(w, 260);
      win.setPosition(x, Math.min(screen.getPrimaryDisplay().workAreaSize.height - 260, y + shrink));
    }
  });

  ipcMain.on('action', (_, action, payload) => handleAction(action, payload));

  ipcMain.on('get-position', (event) => {
    const pos = win.getPosition();
    event.returnValue = { x: pos[0], y: pos[1] };
  });

  ipcMain.on('get-screen-size', (event) => {
    const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;
    event.returnValue = { width: sw, height: sh };
  });

  ipcMain.on('request-walk', () => triggerRandomWalk());
}

// ─── System Monitor ───────────────────────────────────────
function startSystemMonitor() {
  const poll = async () => {
    try {
      const [load, battery, mem] = await Promise.all([
        si.currentLoad(),
        si.battery(),
        si.mem(),
      ]);
      if (win && !win.isDestroyed()) {
        win.webContents.send('stats', {
          cpu:      Math.round(load.currentLoad),
          battery:  Math.round(battery.percent),
          charging: battery.isCharging,
          ram:      Math.round((mem.used / mem.total) * 100),
        });
      }
    } catch (_) {}
  };
  poll();
  setInterval(poll, 6000);
}

// ─── Keyboard Monitor (Python subprocess) ─────────────────
function startKeyboardMonitor() {
  const pyScript = path.join(__dirname, 'keyboard_monitor.py');
  try {
    keyMonitor = spawn('python3', [pyScript], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let buf = '';
    keyMonitor.stdout.on('data', (data) => {
      buf += data.toString();
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const evt = JSON.parse(line);
          if (win && !win.isDestroyed()) win.webContents.send('keyboard', evt);
        } catch (_) {}
      }
    });

    keyMonitor.on('exit', () => {
      keyMonitor = null;
      setTimeout(startKeyboardMonitor, 6000);
    });
  } catch (_) {
    // Python or pynput not available — keyboard reactions disabled
  }
}

// ─── Active App / Password Field Monitor ──────────────────
function startActiveAppMonitor() {
  let lastApp = '';
  let lastPwField = false;

  const poll = () => {
    // Active app name
    exec(
      `osascript -e 'tell application "System Events" to get name of first process whose frontmost is true'`,
      (err, stdout) => {
        if (!err) {
          const appName = stdout.trim();
          if (appName !== lastApp) {
            lastApp = appName;
            if (win && !win.isDestroyed())
              win.webContents.send('active-app', appName);
          }
        }
      }
    );

    // Password field detection
    exec(
      `osascript -e 'tell application "System Events"\ntry\nset r to role of focused UI element of first window of (first process whose frontmost is true)\nreturn r\nend try\nend tell'`,
      (err, stdout) => {
        const isPw = stdout.trim() === 'AXSecureTextField';
        if (isPw !== lastPwField) {
          lastPwField = isPw;
          if (win && !win.isDestroyed())
            win.webContents.send('password-field', isPw);
        }
      }
    );
  };

  poll();
  setInterval(poll, 900);
}

// ─── Random Walk Scheduler ────────────────────────────────
function scheduleRandomWalk() {
  const next = () => {
    const delay = 120_000 + Math.random() * 180_000; // 2–5 min
    setTimeout(() => { triggerRandomWalk(); next(); }, delay);
  };
  next();
}

function triggerRandomWalk() {
  if (!win || win.isDestroyed()) return;
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const margin = 60;
  const tx = margin + Math.random() * (width  - 180 - margin * 2);
  const ty = margin + Math.random() * (height - 260 - margin * 2);
  walkTo(tx, ty);
}

function walkTo(targetX, targetY) {
  if (!win || win.isDestroyed()) return;

  // Cancel any walk already in progress
  if (walkTick) { clearInterval(walkTick); walkTick = null; }

  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;

  // Clamp target to valid screen area
  targetX = Math.max(0, Math.min(sw - 180, targetX));
  targetY = Math.max(0, Math.min(sh - 260, targetY));

  const [startX, startY] = win.getPosition();
  const dist = Math.hypot(targetX - startX, targetY - startY);
  if (dist < 10) return;

  // ~160 px/s walking speed
  const duration  = Math.min(Math.max((dist / 160) * 1000, 1500), 10000);
  const direction = targetX > startX ? 'right' : 'left';
  const startTime = Date.now();

  win.webContents.send('walk-start', { direction, duration });

  walkTick = setInterval(() => {
    if (!win || win.isDestroyed()) { clearInterval(walkTick); walkTick = null; return; }
    const p    = Math.min(1, (Date.now() - startTime) / duration);
    const ease = p < 0.5 ? 2 * p * p : -1 + (4 - 2 * p) * p;
    win.setPosition(
      Math.round(startX + (targetX - startX) * ease),
      Math.round(startY + (targetY - startY) * ease)
    );
    if (p >= 1) {
      clearInterval(walkTick);
      walkTick = null;
      if (win && !win.isDestroyed()) win.webContents.send('walk-end');
    }
  }, 16);
}

// ─── Quick Actions ────────────────────────────────────────
function handleAction(action, _payload) {
  switch (action) {
    case 'screenshot':
      exec(
        `screencapture -x ~/Desktop/neko_$(date +%Y%m%d_%H%M%S).png`,
        () => { if (win) win.webContents.send('action-done', 'screenshot'); }
      );
      break;

    case 'lock':
      exec('/System/Library/CoreServices/Menu\\ Extras/User.menu/Contents/Resources/CGSession -suspend');
      break;

    case 'volume-up':
      exec('osascript -e "set volume output volume ((output volume of (get volume settings)) + 10)"');
      break;

    case 'volume-down':
      exec('osascript -e "set volume output volume ((output volume of (get volume settings)) - 10)"');
      break;

    case 'mute':
      exec('osascript -e "set volume output muted (not (output muted of (get volume settings)))"');
      break;

    case 'play-pause':
      // Try Spotify then Music
      exec('osascript -e \'tell application "Spotify" to playpause\'', (err) => {
        if (err) exec('osascript -e \'tell application "Music" to playpause\'');
      });
      break;

    case 'empty-trash':
      exec('osascript -e \'tell application "Finder" to empty trash\'');
      break;

    case 'show-desktop':
      exec('osascript -e \'tell application "System Events" to keystroke "h" using {command down, option down}\'');
      break;

    case 'open-activity':
      exec('open -a "Activity Monitor"');
      break;

    case 'walk':
      triggerRandomWalk();
      break;
  }
}
