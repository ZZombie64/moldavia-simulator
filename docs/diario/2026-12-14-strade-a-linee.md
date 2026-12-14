# Strade come linee

- **Chi:** Phil, con Claude
- **Ramo:** `strade-a-linee`
- **Cosa cambia per chi gioca:** quasi niente. La città è identica; auto di passaggio e passanti fanno le stesse cose, ma
  ognuno è toccato a un'altra strada o a un altro marciapiede.
- **Cosa c'è di nuovo:** `world/city/roads.ts`. Le strade sono linee di punti, anche storte; `roadNet` dice la più vicina,
  gli incroci, le uscite, i marciapiedi e la via più breve. È il primo passo di `docs/mappa/README.md`.
- **File toccati:** `world/city/plan.ts` (`ROADS`, `TRAFFIC`; i vecchi numeri ora sono `AXES`), `terrain.ts`, `city.ts`,
  `streets.ts` (solo il nome), `world/nav.ts`, `npc/militia.ts`, `npc/life.ts`, `game/mapModel.ts`; nuovo
  `scripts/impronta-citta.ts`.
- **Lavoro di altri:** niente di XVII.
- **Provato:** vertici, urti, 120 percorsi e quote del terreno uguali a prima; accosti e uscite della milizia uguali su 20.000
  punti a caso; due schede, stesse auto. Con due strade curve messe per prova: il traffico resta in corsia, la milizia arriva
  e scende, la mappa di carta le disegna.
- **Non provato:** un inseguimento in macchina giocato davvero; dentro Discord.
- **Da sapere:** con le strade curve la milizia taglia le curve sull'erba: `nav.ts` deve preferire l'asfalto. Si fa con la
  pianta nuova. L'asfalto curvo non si disegna ancora.
