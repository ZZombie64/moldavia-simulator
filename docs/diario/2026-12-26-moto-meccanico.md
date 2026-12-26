# La moto col sidecar da Ponchutov

- **Chi:** Phil, con Claude
- **Ramo:** `moto-meccanico`
- **Cosa cambia per chi gioca:** se il colpo in banca riesce con la preparazione della moto già fatta, Ponchutov vende alla banda
  una moto col sidecar per 5.000 lei (scheda AUTO). Sta fuori dal garage e la guida chiunque, di giorno e di notte
- **File toccati:** `shared/src/mechanic.ts` (`GANG_MOTO`, `motoUnlocked`), `shared/src/heist.ts` (`HeistPrep.moto`),
  `server/src/garage.ts`, `server/src/room/bikes.ts` (`own`), `server/src/room/job.ts`, `client/src/vehicles/gangMoto.ts` (nuovo),
  `client/src/garage/workshop.ts`, `client/src/game/night/` (salire, mirare, guidare), `server/test/moto.test.ts` (nuovo)
- **Lavoro di altri:** nessuno
- **Da sapere:** i colpi riusciti prima di oggi non contano, perché il salvataggio non diceva se la moto era pronta. Nel colpo la
  moto comprata resta a casa: in cinque va sempre rubata l'altra, come per l'auto della fuga
- **Provato:** nel gioco: la scheda di Ponchutov chiusa e aperta, l'acquisto, un giro di giorno e uno di notte
- **Non provato:** un inseguimento della milizia sulla moto comprata; due persone vere; in Discord; un colpo vero giocato fino in
  fondo (lo sblocco lo provano i test del server)
