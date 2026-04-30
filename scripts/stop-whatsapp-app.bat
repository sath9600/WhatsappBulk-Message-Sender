@echo off
REM Stop the WhatsApp Bulk Sender app on Windows.
REM Double-click this file to stop the server.

setlocal EnableDelayedExpansion

set "SCRIPT_DIR=%~dp0"
set "APP_DIR=%SCRIPT_DIR%.."
if not exist "%APP_DIR%\server-whatsapp-web.js" set "APP_DIR=%SCRIPT_DIR%"

echo ==========================================
echo   WhatsApp Bulk Sender - Stopping
echo ==========================================
echo.

REM ---- Find PID(s) listening on port 3000 ----
set "PIDS="
for /f "tokens=5" %%P in ('netstat -ano ^| findstr :3000 ^| findstr LISTENING') do (
  if not defined PIDS (
    set "PIDS=%%P"
  ) else (
    set "PIDS=!PIDS! %%P"
  )
)

if defined PIDS (
  echo Killing node server PIDs: !PIDS!
  for %%P in (!PIDS!) do taskkill /F /PID %%P >nul 2>&1
) else (
  echo No server running on port 3000.
)

echo Killing Chrome for Testing processes...
taskkill /F /IM "chrome.exe" /FI "WINDOWTITLE eq Chrome for Testing*" >nul 2>&1
taskkill /F /IM "chrome_for_testing.exe" >nul 2>&1

echo Cleaning lock files...
if exist "%APP_DIR%\.wwebjs_auth\session\SingletonLock" del /q "%APP_DIR%\.wwebjs_auth\session\SingletonLock" >nul 2>&1
if exist "%APP_DIR%\.wwebjs_auth\session\SingletonSocket" del /q "%APP_DIR%\.wwebjs_auth\session\SingletonSocket" >nul 2>&1
if exist "%APP_DIR%\.wwebjs_auth\session\SingletonCookie" del /q "%APP_DIR%\.wwebjs_auth\session\SingletonCookie" >nul 2>&1

echo.
echo App stopped.
echo.
pause
exit /b 0
