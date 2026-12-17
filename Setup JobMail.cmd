@echo off
title JobMail - Gmail setup
set "PY=%~dp0runtime\python.exe"
if not exist "%PY%" set "PY=python"
"%PY%" "%~dp0jobmail.py" --setup
if errorlevel 1 pause
