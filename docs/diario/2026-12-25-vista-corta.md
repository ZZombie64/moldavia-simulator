# Telecamere e guardie vedono meno lontano e più piano

- **Chi:** Phil, con Claude
- **Ramo:** `vista-corta`
- **Cosa cambia per chi gioca:** nel colpo in silenzio le guardie vedono fino a 6,5 metri (erano 12,5), 3,5 da accovacciati, e ci
  mettono quasi il triplo a riconoscere qualcuno. Le telecamere arrivano a 5,5 metri (erano 10), ci mettono 3,5 secondi (era 1,1)
  e il ventaglio per terra è più corto. Anche corpi, sacchi, trapano e telecamere rotte si notano solo da più vicino.
- **File toccati:** `server/src/heist.ts` (`SIGHT`, `NOTICE_S`, `FIND`), `shared/src/heist.ts` (`CAM`).
- **Lavoro di altri:** nessuno.
- **Provato:** 120 banche simulate, uno solo che va dritto dalla strada alla blindata: passava il 9% delle volte camminando e il
  6% accovacciato, ora l'82% e il 68%. Le prove del server passano.
- **Non provato:** a mano nel gioco.
