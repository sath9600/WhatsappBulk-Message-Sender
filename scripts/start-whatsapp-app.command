#!/bin/bash
# Start the WhatsApp Bulk Sender app.
# Double-click in Finder to launch.
# Auto-recovers from corrupted session crashes (Puppeteer ProtocolError).

APP_DIR="/Users/sathish.eathurajgaincredit.com/Desktop/People & Comms/WhatsApp"
NODE_BIN="/Users/sathish.eathurajgaincredit.com/.local/node/bin"
LOG_FILE="$APP_DIR/whatsapp-app.log"

export PATH="$NODE_BIN:$PATH"

echo "=========================================="
echo "  WhatsApp Bulk Sender — Starting"
echo "=========================================="
echo

# Already running? Done.
if lsof -ti:3000 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "App is already running on port 3000."
  echo "Open: http://localhost:3000"
  echo
  read -p "Press Enter to close this window..."
  exit 0
fi

cleanup_processes() {
  echo "Cleaning stale processes..."
  pkill -9 -f "wwebjs_auth" 2>/dev/null || true
  pkill -9 -f "Chrome for Testing" 2>/dev/null || true
  rm -f "$APP_DIR/.wwebjs_auth/session/SingletonLock" \
        "$APP_DIR/.wwebjs_auth/session/SingletonSocket" \
        "$APP_DIR/.wwebjs_auth/session/SingletonCookie" 2>/dev/null || true
}

start_server() {
  cleanup_processes
  cd "$APP_DIR"
  : > "$LOG_FILE"
  echo "Starting server..."
  nohup node server-whatsapp-web.js > "$LOG_FILE" 2>&1 &
  SERVER_PID=$!
  echo "Server PID: $SERVER_PID"
}

# Wait up to 30s for the server to either become ready or crash.
# Returns:
#   0 = ok (port listening, no ProtocolError)
#   1 = crashed (process died, or ProtocolError in log)
wait_for_ready() {
  for i in {1..30}; do
    if grep -q "ProtocolError" "$LOG_FILE" 2>/dev/null; then
      return 1
    fi
    if ! kill -0 "$SERVER_PID" 2>/dev/null; then
      return 1
    fi
    if lsof -ti:3000 -sTCP:LISTEN >/dev/null 2>&1; then
      # Give Puppeteer a couple of seconds to crash if it's going to.
      sleep 2
      if grep -q "ProtocolError" "$LOG_FILE" 2>/dev/null || ! kill -0 "$SERVER_PID" 2>/dev/null; then
        return 1
      fi
      return 0
    fi
    sleep 1
  done
  return 0
}

start_server
if wait_for_ready; then
  STATUS="ok"
else
  STATUS="crashed"
fi

# Auto-recover from corrupted session
if [ "$STATUS" = "crashed" ]; then
  echo
  echo "Detected startup crash (likely corrupted WhatsApp session)."
  echo "Clearing session and retrying..."
  pkill -9 -f "wwebjs_auth" 2>/dev/null || true
  pkill -9 -f "Chrome for Testing" 2>/dev/null || true
  rm -rf "$APP_DIR/.wwebjs_auth" "$APP_DIR/.wwebjs_cache"
  start_server
  if wait_for_ready; then
    STATUS="ok"
    echo "Recovery successful — scan the new QR code in your browser."
  fi
fi

echo
if [ "$STATUS" = "ok" ]; then
  echo "=========================================="
  echo "  Open: http://localhost:3000"
  echo "  Scan the QR code if prompted."
  echo "=========================================="
else
  echo "=========================================="
  echo "  Failed to start. Check log:"
  echo "  $LOG_FILE"
  echo "=========================================="
fi
echo
echo "To stop the app, double-click: stop-whatsapp-app.command"
echo
read -p "Press Enter to close this window..."
