@echo off
chcp 65001 >nul
set "PORT=5174"
set "URL=http://localhost:%PORT%/"
set "APPDIR=C:\Users\samsung\chongmu-note"

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing '%URL%' -TimeoutSec 2; if ($r.StatusCode -ge 200) { exit 0 } else { exit 1 } } catch { exit 1 }"
if errorlevel 1 (
  echo ??? ??? ?????...
  start "??? ??" cmd /k "cd /d %APPDIR% && npm run dev -- --port %PORT% --host 127.0.0.1"
  timeout /t 4 /nobreak >nul
)

start "" "%URL%"
