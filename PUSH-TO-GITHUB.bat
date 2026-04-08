@echo off
echo ================================================
echo  Brand Protection System — Push to GitHub
echo ================================================
echo.
echo This will commit and push all new files to:
echo github.com/marcusmcnau/brand-protection-system
echo.
echo Press any key to continue, or close to cancel.
pause > nul

cd /d "%~dp0"

echo.
echo [1/3] Staging all new files...
git add .

echo.
echo [2/3] Committing...
git commit -m "Phase 2 — Auth + Admin Shell + Cases"

echo.
echo [3/3] Pushing to GitHub...
git push

echo.
echo ================================================
echo  Done! Phase 2 is live on GitHub.
echo  https://github.com/marcusmcnau/brand-protection-system
echo ================================================
echo.
pause
