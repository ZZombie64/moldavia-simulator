# Ponchutov, il meccanico

- **Chi:** Phil, con Claude
- **Ramo:** `ponchutov`
- **Cosa cambia per chi gioca:** il meccanico della villetta 136 si chiama Ponchutov, ha un'officina rifatta da capo (la «P»
  sulla mappa) e ci lavora davvero: gira fra motore, banco e porta, e beve il tè. Di giorno si comprano da lui i pezzi
  dell'auto, l'auto della fuga, la riparazione del furgone e i suoi pezzi, agli stessi prezzi: la macchina va portata sul
  piazzale, il furgone trascinato fin lì da Navi. Al garage restano vernice, materasso, rimontare i pezzi già comprati e lo
  scambio d'auto. Nuove le lamiere per il colpo, facoltative: 600 lei, o gratis portandogli di notte un samovar rubato;
  l'auto della fuga prende il 25% di danni in meno, e si vedono sulle fiancate. Da lui non si ruba più. Sul retro c'è
  un'auto piantata nel muro, solo da ridere. Quello già comprato resta.
  **I commessi hanno da fare:** Filipp allo Sputnik (senza più baffi) batte i conti, pesa, sistema lo scaffale, dà la caccia
  a una mosca e si addormenta in piedi; Franciscu piega maglie, fa i conti, si guarda allo specchio e balla. Quando arrivi
  tornano al bancone e ti parlano. **I vestiti si provano prima di comprarli:** si clicca un pezzo e il pupazzo ce l'ha
  addosso, anche più pezzi insieme e anche quelli ancora bloccati.
- **File toccati:** `shared/src/mechanic.ts` (nuovo), `extras.ts`, `heist.ts`, `items.ts`, `annexes.ts`; `server/src/garage.ts`,
  `fuga.ts`, `room/shops.ts`, `room/van.ts`; `client/src/world/city/ponchutov.ts` e `npc/ponchutov.ts` (nuovi),
  `npc/rounds.ts` e `npc/clerks.ts` (nuovi: il giro di chi lavora), `market/clothes.ts`, `market/shop.ts`,
  `garage/workshop.ts`, `garage/parked.ts`, `vehicles/car/shell.ts`, `game/night/actions/`, `game/mapModel.ts`,
  `ui/heistBoard.ts`; modelli in `blender/ponchutov/ponchutov.py` e `blender/gente/gente.py`. Tolta la vecchia
  `officina-villa`.
- **Lavoro di altri:** nessuno
- **Provato:** prove automatiche (acquisti solo da lui, macchina sul piazzale, furgone, lamiere a pagamento e col samovar,
  danni, casa sua mai aperta). Nel gioco: officina di giorno e di notte, auto nel muro, Ponchutov e il suo pannello con
  l'auto davanti, garage della banda, mappa, lamiere montate sull'auto del colpo (accese a mano), i gesti dei due commessi uno per uno, vestiti provati, girati, comprati e tolti.
- **Non provato:** trascinare il furgone da Navi fino a lui, consegnare un samovar di persona, un colpo intero con le
  lamiere, più giocatori veri, il controller.
