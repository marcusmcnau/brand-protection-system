@echo off
echo ================================================
echo  Brand Protection System — Push to GitHub
echo ================================================
echo.
echo This will initialize git and push all project files
echo to github.com/marcusmcnau/brand-protection-system
echo.
echo Press any key to continue, or close this window to cancel.
pause > nul

cd /d "%~dp0"

echo.
echo [1/5] Initializing git repository...
git init -b main

echo.
echo [2/5] Staging all files...
git add .

echo.
echo [3/5] Creating initial commit...
git commit -m "Initial project scaffold — Phase 1 foundation"

echo.
echo [4/5] Adding GitHub remote...
git remote add origin https://github.com/marcusmcnau/brand-protection-system.git

echo.
echo [5/5] Pushing to GitHub...
git push -u origin main

echo.
echo ================================================
echo  Done! Your project is now on GitHub.
echo  Visit: https://github.com/marcusmcnau/brand-protection-system
echo ================================================
echo.
echo You can now delete this file (PUSH-TO-GITHUB.bat)
echo.
pause
