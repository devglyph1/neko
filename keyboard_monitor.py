#!/usr/bin/env python3
"""
NEKO — Global keyboard monitor
Sends JSON events to stdout for the Electron main process to consume.
Requires: pip install pynput
On macOS you also need to grant Accessibility permissions to Terminal/your app.
"""
import sys
import json
import time
from collections import deque

try:
    from pynput import keyboard
except ImportError:
    print(json.dumps({"error": "pynput not installed. Run: pip3 install pynput"}), flush=True)
    sys.exit(1)

# Rolling window of key press timestamps (last 3 seconds)
key_times = deque()
WINDOW = 3.0  # seconds

def emit(obj):
    print(json.dumps(obj), flush=True)

def on_press(key):
    now = time.time()
    key_times.append(now)

    # Purge old entries outside the window
    while key_times and now - key_times[0] > WINDOW:
        key_times.popleft()

    speed = len(key_times)  # keystrokes in the last 3 seconds

    # Stringify key safely
    try:
        key_str = key.char if hasattr(key, 'char') and key.char else str(key)
    except Exception:
        key_str = str(key)

    emit({
        "type":  "key_press",
        "speed": speed,
        "key":   key_str,
    })

def on_release(key):
    # Could emit key_release events if needed
    pass

if __name__ == '__main__':
    emit({"type": "started", "speed": 0})

    try:
        with keyboard.Listener(on_press=on_press, on_release=on_release) as listener:
            listener.join()
    except Exception as e:
        emit({"error": str(e), "type": "crash"})
        sys.exit(1)
