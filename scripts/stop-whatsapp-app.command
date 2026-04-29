#!/bin/bash
# Stop the WhatsApp Bulk Sender app
# Double-click this file in Finder to stop the server.

APP_DIR="/Users/sathish.eathurajgaincredit.com/Desktop/People & Comms/WhatsApp"

echo "=========================================="
echo "  WhatsApp Bulk Sender — Stopping"
echo "=========================================="
echo

# Kill the node server on port 3000
PIDS=$(lsof -ti:3000 -sTCP:LISTEN 2>/dev/null || true)
if [ -n "$PIDS" ]; then
  echo "Killing node server (PIDs: $PIDS)..."
  echo "$PIDS" | xargs kill -9 2>/dev/null || true
else
  echo "No server running on port 3000."
fi

# Kill Puppeteer Chrome
echo "Killing Chrome for Testing processes..."
pkill -9 -f "wwebjs_auth" 2>/dev/null || true
pkill -9 -f "Chrome for Testing" 2>/dev/null || true

# Remove lock files
echo "Cleaning lock files..."
rm -f "$APP_DIR/.wwebjs_auth/session/SingletonLock" \
      "$APP_DIR/.wwebjs_auth/session/SingletonSocket" \
      "$APP_DIR/.wwebjs_auth/session/SingletonCookie" 2>/dev/null || true

echo
echo "App stopped."
echo
read -p "Press Enter to close this window..."
