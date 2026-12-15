# I termosifoni si rubano

- **Chi:** XVII, con Claude
- **Ramo:** `termosifoni` (sopra `sputnik-blender`)
- **Cosa cambia per chi gioca:** sotto le finestre delle case ci sono i termosifoni di ghisa (nove elementi, crema
  scrostata, la valvola col volantino rosso, i piedi). Per staccarli serve la **chiave a tubo** alla cintura (o
  essere l'Autista, che con la chiave fa prima): si tiene E 3,5 secondi, con un po' di rumore. Poi si portano come il
  televisore: a braccia, pesanti (30 kg), 85 lei dallo Zio Tolea [proposta]. Restano i due tubi che escono dal muro.
  Il server controlla la chiave: senza, il termosifone non si stacca.
- **Come:** `rollApartment` tira due termosifoni per casa, con un numero suo dopo il resto (gli altri oggetti restano
  com'erano); `apartment.ts` mette un posto `termosifone` sotto ogni finestra libera (non la portafinestra, non dove
  c'è un mobile, un posto chiuso, il telefono), con gli attacchi al muro; `loot.ts` ci mette i termosifoni, e se in
  casa ci sono meno posti quelli in più non ci sono. Su 76 case: 39 termosifoni, 19 case senza (finestre occupate).
- **File toccati:** `shared/src/items.ts`, `client/src/world/apartments/apartment.ts` e `apartmentPlans.ts` (tipo
  di posto), `client/src/items/loot.ts`, `client/src/items/grab.ts` (peso), `client/src/game/night.ts` (tieni E),
  `server/src/room.ts` (`pick`: la chiave), `shared/src/gear.ts` (`RADIATOR`, `canUnbolt`), `catalog/oggetti/bottino.ts`,
  `catalog/casa/casa.ts` (`attacchi-termosifone`), `blender/bottino-termosifone/`, `docs/assets.md`.
- **Lavoro di altri:** `apartment.ts` e `loot.ts` di Phil: un blocco e poche righe.
- **Provato:** typecheck, build, `npm run piante` (tutto a posto); di notte in una casa: il termosifone sotto la
  finestra; da Forte (senza chiave) il server non lo lascia prendere, da Autista sì, e si trascina a braccia.
