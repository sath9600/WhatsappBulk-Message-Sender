@echo off
REM Start the WhatsApp Bulk Sender app on Windows.
REM Double-click this file to launch.
REM Auto-recovers from corrupted session crashes (Puppeteer ProtocolError).
REM
REM SETUP: place this file inside the project folder, or set APP_DIR below.

setlocal EnableDelayedExpansion

REM ---- Locate the project directory ----
REM If this script lives in <project>\scripts\, use the parent dir.
REM Otherwise, set APP_DIR explicitly to the folder containing server-whatsapp-web.js.
set "SCRIPT_DIR=%~dp0"
set "APP_DIR=%SCRIPT_DIR%.."
if not exist "%APP_DIR%\server-whatsapp-web.js" (
  REM Fallback: assume the script is in the project root
  set "APP_DIR=%SCRIPT_DIR%"
)
if not exist "%APP_DIR%\server-whatsapp-web.js" (
  echo ERROR: Could not find server-whatsapp-web.js
  echo Edit this script and set APP_DIR to your project folder.
  pause
  exit /b 1
)

set "LOG_FILE=%APP_DIR%\whatsapp-app.log"

echo ==========================================
echo   WhatsApp Bulk Sender - Starting
echo ==========================================
echo.

REM ---- Check if already running on port 3000 ----
netstat -ano | findstr :3000 | findstr LISTENING >nul
if %errorlevel% equ 0 (
  echo App is already running on port 3000.
  echo Open: http://localhost:3000
  echo.
  pause
  exit /b 0
)

call :cleanup_processes
call :start_server
call :wait_for_ready
if "!STATUS!"=="ok" goto :success

REM ---- Auto-recover from corrupted session ----
echo.
echo Detected startup crash (likely corrupted WhatsApp session).
echo Clearing session and retrying...
call :cleanup_processes
if exist "%APP_DIR%\.wwebjs_auth" rmdir /s /q "%APP_DIR%\.wwebjs_auth"
if exist "%APP_DIR%\.wwebjs_cache" rmdir /s /q "%APP_DIR%\.wwebjs_cache"
call :start_server
call :wait_for_ready
if "!STATUS!"=="ok" (
  echo Recovery successful - scan the new QR code in your browser.
  goto :success
)

echo.
echo ==========================================
echo   Failed to start. Check log:
echo   %LOG_FILE%
echo ==========================================
echo.
pause
exit /b 1

:success
echo.
echo ==========================================
echo   Open: http://localhost:3000
echo   Scan the QR code if prompted.
echo ==========================================
echo.
echo To stop the app, double-click: stop-whatsapp-app.bat
echo.
pause
exit /b 0


REM ===============================================
REM Functions
REM ===============================================
:cleanup_processes
echo Cleaning stale processes...
taskkill /F /IM "chrome.exe" /FI "WINDOWTITLE eq Chrome for Testing*" >nul 2>&1
taskkill /F /IM "chrome_for_testing.exe" >nul 2>&1
if exist "%APP_DIR%\.wwebjs_auth\session\SingletonLock" del /q "%APP_DIR%\.wwebjs_auth\session\SingletonLock" >nul 2>&1
if exist "%APP_DIR%\.wwebjs_auth\session\SingletonSocket" del /q "%APP_DIR%\.wwebjs_auth\session\SingletonSocket" >nul 2>&1
if exist "%APP_DIR%\.wwebjs_auth\session\SingletonCookie" del /q "%APP_DIR%\.wwebjs_auth\session\SingletonCookie" >nul 2>&1
exit /b 0

:start_server
echo Starting server...
pushd "%APP_DIR%"
type nul > "%LOG_FILE%"
REM Run node detached, redirecting both streams to the log file.
start "WhatsApp Server" /B cmd /c "node server-whatsapp-web.js >> "%LOG_FILE%" 2>&1"
popd
exit /b 0

:wait_for_ready
set "STATUS=crashed"
set /a count=0
:wait_loop
set /a count+=1
if !count! gtr 30 (
  set "STATUS=ok"
  exit /b 0
)
findstr /C:"ProtocolError" "%LOG_FILE%" >nul 2>&1
if !errorlevel! equ 0 (
  set "STATUS=crashed"
  exit /b 0
)
netstat -ano | findstr :3000 | findstr LISTENING >nul
if !errorlevel! equ 0 (
  REM Wait 2s in case Puppeteer is about to crash, then re-check
  timeout /t 2 /nobreak >nul
  findstr /C:"ProtocolError" "%LOG_FILE%" >nul 2>&1
  if !errorlevel! equ 0 (
    set "STATUS=crashed"
    exit /b 0
  )
  set "STATUS=ok"
  exit /b 0
)
timeout /t 1 /nobreak >nul
goto :wait_loop
