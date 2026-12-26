# La quota dello Zio Tolea nel riepilogo

- **Chi:** Phil, con Claude
- **Ramo:** `quota-tolea`
- **Cosa cambia per chi gioca:** a fine notte, sopra al totale, c'è scritto quanto valeva la roba, quanto vale in meno quella
  che lo Zio Tolea ha già visto e quanto si tiene lui (40%). I soldi che si prendono sono quelli di prima.
- **File toccati:** `shared/src/index.ts` (`NightSummary.worth`), `server/src/room/dawn.ts`, `server/test/notte.test.ts`,
  `client/src/ui/screens.ts`, `style.css`
- **Lavoro di altri:** nessuno
- **Provato:** il riepilogo nel gioco, con dati messi a mano: con e senza roba già vista, con la cauzione
- **Non provato:** in Discord; una notte intera giocata fino all'alba
