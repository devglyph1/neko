#!/bin/bash
# ============================================================
# NEKO — Setup & Launch Script
# ============================================================
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo "  /\\_____/\\"
echo " (  o   o  )"
echo "  \\  ___  /"
echo "   \\  U  /"
echo "    \\___/"
echo ""
echo "  🐱  NEKO — Desktop Cat Companion"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# ── Check Node.js ──────────────────────────────────────────
if ! command -v node &>/dev/null; then
  echo "❌  Node.js is required. Install it from https://nodejs.org"
  exit 1
fi
echo "✅  Node.js $(node --version)"

# ── Check npm ─────────────────────────────────────────────
if ! command -v npm &>/dev/null; then
  echo "❌  npm not found. Install Node.js from https://nodejs.org"
  exit 1
fi
echo "✅  npm $(npm --version)"

# ── Install npm deps ───────────────────────────────────────
if [ ! -d "node_modules" ]; then
  echo ""
  echo "📦  Installing dependencies (electron, systeminformation)…"
  npm install
  echo "✅  Dependencies installed"
else
  echo "✅  Dependencies already installed"
fi

# ── Check Python 3 ────────────────────────────────────────
echo ""
if command -v python3 &>/dev/null; then
  echo "✅  Python $(python3 --version)"

  # Install pynput for keyboard monitoring
  if ! python3 -c "import pynput" &>/dev/null; then
    echo "📦  Installing pynput for keyboard monitoring…"
    pip3 install pynput --quiet --break-system-packages 2>/dev/null || pip3 install pynput --quiet
    echo "✅  pynput installed"
  else
    echo "✅  pynput already installed"
  fi

  echo ""
  echo "⚠️   KEYBOARD MONITORING — ACTION REQUIRED:"
  echo "    For the cat to react to your typing speed & password fields,"
  echo "    macOS needs Accessibility permission for Terminal (or your shell)."
  echo ""
  echo "    Go to: System Settings → Privacy & Security → Accessibility"
  echo "    → Add Terminal / iTerm2 (whichever you use) → enable the toggle."
  echo ""
else
  echo "⚠️   Python 3 not found — keyboard reactions will be disabled."
  echo "    Install Python from https://python.org if you want that feature."
fi

# ── Launch ─────────────────────────────────────────────────
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🚀  Launching Neko…"
echo ""
echo "    📸 Double-click the cat → quick action menu"
echo "    💖 Single click the cat → pet it!"
echo "    🖱️  Drag anywhere else   → move the cat"
echo ""
npm start
