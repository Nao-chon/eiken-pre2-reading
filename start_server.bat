@echo off
chcp 65001 >nul
cd /d "%~dp0"

for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
  set "IP=%%a"
  goto :found
)
:found
set "IP=%IP: =%"

echo ==================================================
echo   英検準2級 読解練習 サーバー起動中
echo ==================================================
echo.
echo   PCから開く    : http://localhost:8000
echo   スマホから開く: http://%IP%:8000
echo.
echo   ※スマホとPCは同じWi-Fiに接続してください。
echo   ※終了するときはこのウィンドウを閉じてください。
echo ==================================================
echo.

python -m http.server 8000 --bind 0.0.0.0
pause
