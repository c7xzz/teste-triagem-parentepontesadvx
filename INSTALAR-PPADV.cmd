@echo off
chcp 65001 >nul
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-ppadv.ps1"
if errorlevel 1 (
  echo.
  echo A instalacao foi interrompida. Leia a mensagem de erro acima.
)
echo.
pause
