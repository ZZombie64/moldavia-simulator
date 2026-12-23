# Municipio, mercato e chiesa di Navi aperti

- **Chi:** Phil, con Claude
- **Ramo:** `navi-aperta`
- **Cosa cambia per chi gioca:** a Navi si entra nel **municipio** (atrio, anagrafe, ufficio del sindaco, sala del consiglio), nella
  **chiesa** (iconostasi, candelabri, altare) e nella baracca della cassa del **mercato**. Di giorno sono aperti e c'è gente: la fila
  all'anagrafe, il prete e le vecchie, i venditori coi banchi pieni. Di notte la porta si scassina e ognuno ha il suo furto: la
  cassaforte del sindaco, gli argenti dietro l'iconostasi, la cassetta dei soldi del mercato. Quattro oggetti nuovi: candeliere
  d'argento, calice, timbri, cassetta dei soldi. In ogni posto un custode sonnecchia e si sveglia: se ti vede arriva la milizia.
- **File toccati:** `shared/src/places.ts` (nuovo), `shared/src/{items,index}.ts`, `server/src/{room,game}.ts`,
  `client/src/npc/places.ts` e `world/navi/interni.ts` (nuovi), `game/{porters,night}.ts`, `items/loot.ts`, `main.ts`,
  `assets/catalog/navi/{citta,banca}.ts`, `blender/navi/interni.py` (nuovo).
- **Scelte da confermare:** i prezzi (candeliere 170, calice 260, timbri 140, cassetta 420) e le serrature. La milizia non segue
  dentro municipio e chiesa: aspetta fuori. Ai piani di sopra del municipio non si sale.
- **Provato:** le tre porte e la cassaforte scassinate in una notte vera; niente si prende a porta o cassaforte chiusa; ogni oggetto
  si riesce a puntare; i passaggi sono liberi; i custodi addormentati non vedono, svegli chiamano; foto di giorno e di notte.
- **Non provato:** in due.
