# Il colpo più duro: cercapersone, guardie, ondate, banca

- **Chi:** Phil, con Claude (un agente per l'assalto e la banca)
- **Ramo:** `colpo-duro`
- **Cosa cambia per chi gioca:** al cercapersone si risponde tre volte (prima due). Le guardie non si arrendono più: chi si
  vede puntare un'arma chiama subito; di spalle non se ne accorge, e da dietro si prendono come prima.
- **File toccati:** `shared/src/heist.ts`, `server/src/heist.ts`, `server/src/assalto.ts`, `client/src/heist/` (`bank.ts`,
  `guardAnim.ts`, `guardTalk.ts`), `server/test/colpo.test.ts`.
- **Lavoro di altri:** nessuno. Le mani alzate dei civili (abitanti, uffici) sono rimaste come erano.
- **Provato:** prove automatiche (quattro cercapersone di fila, l'arma puntata davanti e di spalle).
- **Non provato:** a più giocatori veri.
