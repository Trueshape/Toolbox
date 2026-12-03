# Toolbox

Strumenti quotidiani (calcoli, convertitori, produttività, utilità), in un'unica pagina.

- Sito pubblico: https://trueshape.github.io/Toolbox/

## Avvio in locale

1. Installa Node.js (versione LTS).
2. Nella cartella del progetto: `npm install`.
3. Avvia: doppio clic su `Avvia Toolbox.bat` (oppure `npm run dev`), poi apri http://localhost:5182/Toolbox/.
4. Controlli prima di pubblicare: `npm run lint` (tipi) e `npm test` (test della logica).

## Pubblicazione

Il workflow `.github/workflows/pages.yml` pubblica la versione statica a ogni push su `main`.

## Dati salvati

Il sito non ha server né database. Quello che ricorda (preferiti, nomi personalizzati degli strumenti, lingua, stile, ultimi valori dei campi, tabelloni, segnapunti, font a mano, calibrazione del righello) sta nel `localStorage` del browser, sotto le chiavi `utilita365_*`, `tool:*` e `screen-ruler-calibration`. Non c'è backup: svuotando i dati del sito nel browser si riparte da zero. È una scelta voluta (vedi `decisions.md`).
