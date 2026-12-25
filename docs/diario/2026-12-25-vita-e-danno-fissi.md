# Guardie e militi: vita e danno uguali in quanti si è

- **Chi:** Phil, con Claude
- **Ramo:** `vita-e-danno-fissi`
- **Cosa cambia per chi gioca:** in più persone le guardie e i militi non hanno più vita né fanno più male: valgono sempre i
  numeri di chi gioca da solo. In tanti ne arrivano comunque di più e più in fretta. Da soli non cambia niente.
- **File toccati:** `shared/src/heist.ts` (`FOE_DMG` e `BANK_DMG` fissi, via `foeHp`), `server/src/heist.ts`, `server/src/fuga.ts`,
  `client/src/npc/militia/squad.ts`, `scripts/partite.ts`. Prova in `colpo.test.ts`.
- **Lavoro di altri:** nessuno toccato di proposito.
- **Provato:** partite simulate con l'allarme, 24 per numero di giocatori, gruppo medio. All'oro prima non arrivava nessuno; adesso
  0% da soli e in due, 4% in tre, 8% in quattro, 0% in cinque. Si resiste di più: in cinque da 82 a 228 secondi. Con un gruppo
  più bravo (16 partite per numero): 0%, 0%, 31%, 44%, 44%.
- **Non provato:** con persone vere. Resta lontano dal «una volta su due» deciso prima: da soli e in due è il punto più duro.
