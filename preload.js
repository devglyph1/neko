// ============================================================
// NEKO — Preload (secure IPC bridge)
// ============================================================
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('neko', {
  // ── Send ──────────────────────────────────────────────────
  setClickthrough: (enabled) => ipcRenderer.send('set-clickthrough', enabled),
  moveWindow:      (x, y)    => ipcRenderer.send('move-window', x, y),
  expandWindow:    (open)    => ipcRenderer.send('expand-window', open),
  action:          (a, p)    => ipcRenderer.send('action', a, p),
  requestWalk:     ()        => ipcRenderer.send('request-walk'),

  // ── Sync read ─────────────────────────────────────────────
  getPosition:   () => ipcRenderer.sendSync('get-position'),
  getScreenSize: () => ipcRenderer.sendSync('get-screen-size'),

  // ── Listen ────────────────────────────────────────────────
  on: (channel, fn) => {
    const allowed = [
      'stats', 'keyboard', 'password-field',
      'active-app', 'walk-start', 'walk-end', 'action-done',
    ];
    if (allowed.includes(channel)) {
      const wrapper = (_, ...args) => fn(...args);
      ipcRenderer.on(channel, wrapper);
      return () => ipcRenderer.removeListener(channel, wrapper);
    }
  },
});
