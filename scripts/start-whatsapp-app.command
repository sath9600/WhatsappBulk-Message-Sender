#!/bin/bash
# Start the WhatsApp Bulk Sender app
# Double-click this file in Finder to launch.

set -e

APP_DIR="/Users/sathish.eathurajgaincredit.com/Desktop/People & Comms/WhatsApp"
NODE_BIN="/Users/sathish.eathurajgaincredit.com/.local/node/bin"
LOG_FILE="$APP_DIR/whatsapp-app.log"

export PATH="$NODE_BIN:$PATH"

echo "=========================================="
echo "  WhatsApp Bulk Sender — Starting"
echo "=========================================="
echo

# Check if already running
if lsof -ti:3000 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "App is already running on port 3000."
  echo "Open: http://localhost:3000"
  echo
  read -p "Press Enter to close this window..."
  exit 0
fi

# Clean stale Chrome / lock files
echo "Cleaning stale processes..."
pkill -9 -f "wwebjs_auth" 2>/dev/null || true
pkill -9 -f "Chrome for Testing" 2>/dev/null || true
rm -f "$APP_DIR/.wwebjs_auth/session/SingletonLock" \
      "$APP_DIR/.wwebjs_auth/session/SingletonSocket" \
      "$APP_DIR/.wwebjs_auth/session/SingletonCookie" 2>/dev/null || true

cd "$APP_DIR"

# Start in background, detach from terminal
echo "Starting server..."
nohup node server-whatsapp-web.js > "$LOG_FILE" 2>&1 &
SERVER_PID=$!
echo "Server PID: $SERVER_PID"
echo "Log file:   $LOG_FILE"
echo

# Wait for server to be ready
echo "Waiting for server..."
for i in {1..20}; do
  if lsof -ti:3000 -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Server is up!"
    break
  fi
  sleep 1
done

echo
echo "=========================================="
echo "  Open: http://localhost:3000"
echo "  Scan the QR code if prompted."
echo "=========================================="
echo
echo "To stop the app, double-click: stop-whatsapp-app.command"
echo
read -p "Press Enter to close this window..."
