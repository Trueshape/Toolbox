@echo off
rem Avvia la versione locale del sito (Vite, porta 5182). Doppio clic per usarlo.
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Serve Node.js per avviare il sito in locale, e non risulta installato.
  echo Scarica la versione LTS da https://nodejs.org/ , installala e poi riapri questo file.
  start "" https://nodejs.org/
  pause
  goto fine
)

if not exist node_modules (
  echo Prima installazione delle dipendenze...
  call npm install
  if errorlevel 1 goto errore
)

echo Sito in avvio su http://localhost:5182/Toolbox/
echo Per fermarlo chiudi questa finestra oppure premi Ctrl+C.
call npm run dev -- --open
if errorlevel 1 goto errore
goto fine

:errore
echo.
echo Avvio non riuscito: leggi l'errore sopra.
pause

:fine
