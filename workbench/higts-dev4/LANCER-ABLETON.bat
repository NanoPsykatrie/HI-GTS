@echo off
setlocal
cd /d "%~dp0"
echo ==========================================
echo HI-GTS - PREVIEW MIDI POUR ABLETON LIVE 12
echo ==========================================
where node >nul 2>nul
if errorlevel 1 (
  echo ERREUR : Node.js est introuvable dans PATH.
  echo Installe Node.js puis relance ce fichier.
  pause
  exit /b 1
)
echo [1/2] Reconstruction du candidat depuis src...
node build.js
if errorlevel 1 (
  echo ERREUR : build.js a echoue. Le serveur ne demarre pas.
  pause
  exit /b 1
)
echo [2/2] Demarrage du serveur local...
echo Ouvre Chrome ou Edge sur http://127.0.0.1:8765/
echo Garde cette fenetre ouverte. Ctrl+C pour arreter.
node serve-local.js --open
pause
