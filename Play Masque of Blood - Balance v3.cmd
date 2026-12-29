@echo off
cd /d "%~dp0"
if not exist dist\index.html call npm.cmd run build
if errorlevel 1 exit /b 1
py -3.14 preview.py --balance-v3 --open
if errorlevel 1 pause
