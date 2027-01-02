# Le richieste di Filipp allo Sputnik

- **Chi:** Phil, con Claude
- **Ramo:** `richieste-filipp` (sopra `caricamento-leggero`)
- **Cosa cambia per chi gioca:** certe mattine Filipp cerca una cosa pesante precisa e la paga una volta e mezzo il suo
  valore, entro tre notti. Il biglietto sta alla stash e alla cassa dello Sputnik; lavagna e cartina dicono in che casa si
  trova stanotte. Scrive al massimo una volta a settimana, mai il primo giorno. Il biglietto lo porta lui al garage in una
  scenetta che si salta con un tasto, poi lo si vede tornare a piedi allo Sputnik: è pigro e si lamenta di tutto.
- **File toccati:** `shared/src/wish.ts` (le regole), `shared/src/items.ts` (i palazzi che si aprono: prima li sapeva solo
  il client, `OPEN_BLOCKS`), `server/src/room/depot.ts`, `dawn.ts` e `job.ts`, `client/src/garage/wishNote.ts` (i
  biglietti), `client/src/game/map/tips.ts` (dove si trova), scritte in `base.ts`, `homes.ts`, `market.ts`, `screens.ts`,
  `server/test/filipp.test.ts` (nuovo). Per la scenetta: `client/src/game/filippVisit.ts`, `client/src/npc/filippWalk.ts`,
  `server/src/room/visit.ts` (quando se ne va), agganci in `main.ts`, `life.ts`, `night.ts`, `remotePlayers.ts`
- **Lavoro di altri:** `openTonight` di `world/city/plan.ts` spostata in `shared`, stesse case di prima
- **Provato:** prove automatiche (quanto spesso scrive, mai cose che quella notte non ci sono, scadenza, prezzo pieno una
  volta sola); nel gioco nei tre garage, in due allo Sputnik, di notte la cartina e la scritta sull'oggetto
- **Provata la scenetta:** dall'alba vera nei tre garage; in due, uno la salta e uno la guarda: Filipp aspetta fuori, poi
  cammina nello stesso punto per tutti e due, senza muri in mezzo, e torna a vendere. Corretto il biglietto del box, che
  affondava nel muro
- **Non provato:** dentro Discord; una settimana intera di gioco vero per sentire se i soldi sono giusti
