# Scripts

One-click start/stop scripts for the WhatsApp Bulk Sender app.

## macOS

- **`start-whatsapp-app.command`** — double-click in Finder to start the server.
- **`stop-whatsapp-app.command`** — double-click to stop it.

The start script auto-recovers from a corrupted WhatsApp session (Puppeteer
`ProtocolError` during init): it detects the crash, wipes `.wwebjs_auth/`
and `.wwebjs_cache/`, and restarts. You'll need to scan a fresh QR code
in that case.

> First run: macOS may block `.command` files. Right-click → **Open** once
> to approve, then double-click works after that.

The macOS scripts assume:
- Project lives at `/Users/sathish.eathurajgaincredit.com/Desktop/People & Comms/WhatsApp`
- Node is at `/Users/sathish.eathurajgaincredit.com/.local/node/bin`

Edit `APP_DIR` and `NODE_BIN` at the top of `start-whatsapp-app.command`
if those paths differ on your machine.

## Windows

- **`start-whatsapp-app.bat`** — double-click to start.
- **`stop-whatsapp-app.bat`** — double-click to stop.

Same auto-recovery behaviour as the macOS version.

The Windows scripts auto-detect the project folder when placed inside
the project's `scripts\` subfolder. They assume `node` is on your PATH
(install Node.js from https://nodejs.org if needed).

If you keep the `.bat` files somewhere else (e.g. on your Desktop),
edit `APP_DIR` near the top of `start-whatsapp-app.bat` to point at
your project folder.

## What the start script does

1. Checks if port 3000 is already in use — exits early if so.
2. Cleans stale Chrome / Puppeteer processes and singleton lock files.
3. Launches `node server-whatsapp-web.js` in the background, output to
   `whatsapp-app.log` in the project folder.
4. Waits up to ~30s for the server to bind to port 3000 *and* not crash
   on Puppeteer init.
5. If a `ProtocolError` is detected, wipes the auth session and retries
   once.
