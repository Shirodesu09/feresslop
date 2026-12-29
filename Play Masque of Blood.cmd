@echo off
cd /d "%~dp0"
if not exist dist\index.html call npm.cmd run build
py -3.14 preview.py --open
if errorlevel 1 pause
