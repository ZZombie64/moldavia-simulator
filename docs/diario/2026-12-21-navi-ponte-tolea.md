# Il ponte di Navi si alza, e lo Zio Tolea lo fa abbassare

- **Chi:** Phil, con Claude
- **Ramo:** `navi-ponte-tolea`
- **Cosa cambia per chi gioca:** di notte il ponte di Navi è alzato. Per averlo giù si paga di giorno al bancone dello Zio
  Tolea: 500 lei, dal grado «Pezzi da novanta». Alle 4:10 suona la sirena, alle 4:30 il ponte si alza. Chi resta di là
  torna a nuoto e perde quello che ha in mano e nelle borse. La macchina lasciata a Navi costa 200 lei. Di giorno il
  ponte è giù come prima.
- **File toccati:**
  - `shared/src/bridge.ts` (nuovo): prezzi, orari, quanto è alzato; `shared/src/index.ts`: `GangState.bridge`,
    `NightSummary.tow`, i messaggi `bridge` e `sink`;
  - `server/src/room.ts`: `payBridge`, `sink`, la macchina a fine notte;
  - `client/src/game/bridge.ts` (nuovo) e `game/night.ts`: le campate che si muovono, la corrente, il nuoto, gli avvisi;
  - `client/src/world/navi/`: la campata non è più cotta nella città; il catalogo ha la variante `fermo`;
  - `client/src/ui/screens.ts`: il pulsante al bancone e la riga nel resoconto; `vehicles/car.ts`: nel lago il motore si
    spegne; `items/inventory.ts`: `bagged`; `audio/sfx.ts`: la sirena.
- **Lavoro di altri:** il ponte e Navi sono di Davide, il levatoio di fred: stesse misure e stesso modello.
- **Scelte da confermare:** di giorno il ponte è giù, se no l'ufficio NAVI non si raggiunge; la macchina torna sempre, per
  quello che c'è in cassa.
- **Provato** in locale, da soli: di giorno si attraversa; di notte senza pagare è alzato e la corrente ferma; pagamento
  (1500 → 1000 lei); sirena e alzata; un barattolo nel borsone perso a nuoto e non più ripescabile; la macchina a Navi,
  fatta pagare a fine notte.
- **Non provato:** in due giocatori; in macchina sopra il ponte mentre si alza; la macchina guidata nel lago.
