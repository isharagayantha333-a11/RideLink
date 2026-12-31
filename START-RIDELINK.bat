@echo off
cd /d "%~dp0"
title RideLink - Start All Services
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-all.ps1"
