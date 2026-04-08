@echo off
echo ================================================
echo  Brand Protection System — Ruflo Build
echo ================================================
echo.
echo Ruflo will spin up multiple Claude agents in
echo parallel to build the next phase automatically.
echo.
echo Press any key to start, or close to cancel.
pause > nul

cd /d "%~dp0"

echo.
echo [1/2] Checking Claude Code...
where claude >nul 2>&1
if %errorlevel% neq 0 (
  echo.
  echo ERROR: Claude Code not found.
  echo Install it: npm install -g @anthropic-ai/claude-code
  echo Then login: claude login
  echo.
  pause
  exit /b 1
)
echo OK - Claude Code found.

echo.
echo [2/2] Launching Ruflo multi-agent build...
echo.
echo Ruflo will read CLAUDE.md + PROJECT_STATUS.md +
echo .ruflo\phase3.md and build Phase 3 in parallel.
echo This may take several minutes.
echo.

claude --dangerously-skip-permissions "Read CLAUDE.md, PROJECT_STATUS.md, and .ruflo/phase3.md in this project directory. Then build everything listed in .ruflo/phase3.md completely. Use the Ruflo MCP tools available to you to spawn multiple agents and work in parallel for speed. Follow every rule in CLAUDE.md — especially: never skip pending_review state transitions, always write to case_status_history AND audit_logs on every state change, enforce org membership checks on all API routes, use TypeScript strict mode throughout."

echo.
echo ================================================
echo  Build complete! Review new files in src/
echo  then double-click PUSH-TO-GITHUB.bat to save.
echo ================================================
echo.
pause
