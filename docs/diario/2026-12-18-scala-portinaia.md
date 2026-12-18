# La scala con la portinaia (palazzo 10)

- **Chi:** Davide, con Claude
- **Ramo:** `scala-portinaia` (lavoro 18 della lista di Davide, il primo dei tre tipi di scala)
- **Cosa cambia per chi gioca:** nel palazzo 10, le notti che è aperto, c'è la guardiola a vetri con la portinaia ai
  piedi della scala. Fa un giro di 75 s: 25 sveglia, 50 che sonnecchia. Se ti vede sveglia (ingresso, portone, piede
  della prima rampa; chinati ti nota solo da vicino) alza la cornetta e dopo 9 s arriva la chiamata alla milizia.
- **File:** `pianta.json` (`"scala": "portinaia"` sul palazzo a8, il numero 10), `world/city/plan.ts` (il tipo di
  scala, `StairKind`), `world/city/building.ts` (la guardiola e dove guarda), `game/porters.ts` (nuovo),
  `game/night.ts` (la crea, la aggiorna, il messaggio), `shared/src/index.ts` (messaggi `porter`),
  `server/src/game.ts` e `room.ts` (`porter`, la chiamata dopo `PORTER_PHONE_MS`).
- **Lavoro di altri:** `world/city/` è della mappa di Phil: solo un campo in più nella pianta e in `plan.ts`, e in
  `building.ts` la guardiola per i palazzi con la portinaia. I modelli di fred usati come sono.
- **Provato:** typecheck, build, piante. Nel gioco (palazzo 10 aperto con `city.setNight` sulla mia scheda): sveglia,
  entrando dal portone mi vede, alza la cornetta e dopo 9 s la milizia è in arrivo; mentre sonnecchia (testa giù) passo
  dal portone al piede della scala senza che mi veda.
- **Due schede:** l'altro giocatore riceve «la portinaia ha visto Dav», la chiamata e di chi è la colpa, e vede la
  portinaia con la cornetta.
- **Non fatto:** colpirla (non è ancora un bersaglio), la radio, entrare dal balcone basso.
