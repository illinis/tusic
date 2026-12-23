@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" main.py %*
) else (
    where py >nul 2>nul
    if errorlevel 1 (
        python main.py %*
    ) else (
        py -3 main.py %*
    )
)
if errorlevel 1 (
    echo To run this copy, install Python 3 or open https://illinis.com/plusic/ online.
    pause
    exit /b 1
)
