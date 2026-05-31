#!/usr/bin/env bash
# Simple helper to capture adb logs to ~/Downloads/errorlogs.txt and ./logs/errorlogs.txt
# Usage: ./scripts/capture_logs.sh [seconds]

SET_SEC=${1:-30}
OUT_DIR="$(pwd)/logs"
mkdir -p "$OUT_DIR"

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
OUT_LOCAL="$OUT_DIR/errorlogs_$TIMESTAMP.txt"
OUT_DOWNLOADS="$HOME/Downloads/errorlogs_$TIMESTAMP.txt"

echo "Capturing adb logs for ${SET_SEC}s..."
echo "Local file: $OUT_LOCAL"
echo "Downloads file: $OUT_DOWNLOADS"

# Run adb logcat for a little while and save to both locations
adb logcat -v time | tee "$OUT_LOCAL" > "$OUT_DOWNLOADS" &
PID=$!
sleep "$SET_SEC"
kill $PID 2>/dev/null || true
echo "Captured logs to: $OUT_LOCAL and $OUT_DOWNLOADS"
