# 🐱 Neko — Desktop Cat Companion for macOS

A fluffy ragdoll cat that lives on your macOS desktop. She reacts to everything you do — typing speed, passwords, active apps, system load, battery level — and comes with a polished quick-action panel for everyday tasks.

![Neko cat on desktop](https://img.shields.io/badge/platform-macOS-lightgrey?style=flat-square&logo=apple)
![Electron](https://img.shields.io/badge/built%20with-Electron-47848F?style=flat-square&logo=electron)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

---

## ✨ Features

### 🐾 Cat Reactions
| Trigger | Reaction |
|---|---|
| Typing slowly | Curious head tilt |
| Typing fast | Wide excited eyes |
| Password field focused | Paws cover eyes |
| CPU > 88% | Stressed shake + sweat drop |
| Battery < 12% | Sleepy / low battery mode |
| Plugged in while low | Celebration jump |
| Idle for 5 min | Falls asleep |
| Terminal / iTerm open | Stressed |
| Spotify / Music open | Dancing celebration |
| Xcode / VS Code / Cursor | Focused |
| Petted (click) | Happy eyes + heart particles |

### 🎛️ Quick Action Menu (right-click)
- 📸 Screenshot to Desktop
- ⏱ Pomodoro focus timer (25 min work / 5 min break)
- ⏯ Play / Pause music (Spotify or Apple Music)
- 🔊🔇🔉 Volume controls
- 🔒 Lock screen
- 🖥 Show desktop
- 🗑 Empty trash
- 📊 Live CPU / RAM / Battery HUD
- 🐾 Trigger a random walk

### 🖱️ Interactions
- **Click** — pet the cat (heart particles!)
- **Drag** — move her anywhere on screen
- **Right-click** — open quick action menu
- Stays visible across all Spaces and full-screen apps
- Eyes follow your cursor

---

## 🚀 Getting Started

### Prerequisites
- macOS 12+
- Node.js 18+ — [nodejs.org](https://nodejs.org)
- Python 3 + pynput (for global keyboard monitoring)

```bash
pip3 install pynput
```

### Install & Run

```bash
git clone https://github.com/devglyph1/neko.git
cd neko
npm install
npm start
```

### macOS Permissions Required
On first launch macOS will prompt for:
- **Accessibility** — needed for global keyboard monitoring and active-app detection
- **Screen Recording** — needed for screenshot action

Grant both in **System Settings → Privacy & Security**.

---

## 🏗️ Architecture

```
neko/
├── main.js              # Electron main process
│   ├── Transparent frameless always-on-top window
│   ├── screen-saver window level (survives Spaces swipes)
│   ├── System monitor (CPU / RAM / battery via systeminformation)
│   ├── Active app + password field polling (osascript)
│   ├── Global keyboard monitor (Python pynput subprocess)
│   └── Random walk scheduler + smooth eased movement
│
├── index.html           # Renderer UI
│   ├── Ragdoll SVG cat (3 poses: sitting / walking / sleeping)
│   ├── SVG feTurbulence displacement filters for fluffy fur edges
│   ├── Pure CSS keyframe animations (compositor-thread, 60fps)
│   └── Glassmorphism quick-action menu card
│
├── renderer.js          # Renderer logic
│   ├── SVGCatController — pose switching, eye tracking, blink scheduler
│   ├── CatBrain — state machine (13 states)
│   ├── Particle system (emoji particles)
│   ├── PomodoroTimer
│   └── Drag, hover click-through, IPC listeners
│
├── preload.js           # Secure contextBridge IPC bridge
└── keyboard_monitor.py  # Python pynput global key listener
```

---

## 🎨 Cat Design

The cat is a **pure SVG ragdoll** — no image assets required:
- Cream-white body (`#FDFAF5`) with blue-gray colorpoints (`#8A94A8`)
- Large blue eyes with radial gradient iris (`#4898C8`)
- `feTurbulence` + `feDisplacementMap` SVG filters for fuzzy fur edges
- Three distinct pose geometries (front-sitting, side-walking, curled-sleeping)
- CSS animations running on the GPU compositor thread

---

## ⌨️ Keyboard Monitoring

Global keyboard speed is monitored via a Python `pynput` subprocess. Keystrokes are counted per second and sent to the Electron renderer as JSON over stdout. If `pynput` is not installed, the cat still works — keyboard reactions are simply disabled.

---

## 📦 Dependencies

| Package | Purpose |
|---|---|
| `electron` | Desktop app shell |
| `systeminformation` | CPU / RAM / battery stats |
| `pynput` (Python) | Global keyboard monitoring |

---

## 🛠️ Development

```bash
# Run in dev mode
npm start

# The cat window is transparent + always-on-top.
# Open DevTools via main.js by uncommenting:
# win.webContents.openDevTools({ mode: 'detach' })
```

---

## 📄 License

MIT — do whatever you like with it.

---

*Made with ❤️ and lots of cat energy.*
