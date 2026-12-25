# Il colpo in silenzio: non vi vedono più appena entrate

- **Chi:** Phil, con Claude
- **Ramo:** `stealth-piu-giusto`
- **Cosa cambia per chi gioca:** entrando in banca non c'è più una guardia ad aspettarvi, e tutte ci mettono di più a
  riconoscervi. C'è una guardia in meno. Se avete fotografato una telecamera, o preso le piante, le telecamere accese sono
  sempre segnate, anche attraverso i muri.
- **File toccati:** `server/src/heist.ts` (`startOf`, `NOTICE_S`, `ENTER_MS`), `shared/src/heistPlan.ts` (numero di guardie),
  `shared/src/heist.ts` (`heistCams`), `client/src/heist/hud.ts`, `style.css`. Prove in `colpo.test.ts`; in `assalto.test.ts` le
  guardie rimaste si contano alla fine della calma, non mentre si ritirano.
- **Lavoro di altri:** nessuno toccato di proposito.
- **Provato:** 200 banche simulate, uno in piedi fermo sulla porta di strada: una guardia nell'atrio nel 100% dei casi prima,
  nel 3% adesso; chiamavano entro 2 secondi nel 31%, adesso mai; entro 8 secondi dal 76% al 3%. Nel gioco vero, da soli: 9
  secondi fermi all'ingresso senza essere notati, telecamere segnate.
- **Non provato:** un colpo intero in silenzio fino all'oro, e in più persone.
