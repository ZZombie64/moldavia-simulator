# I fari della macchina e le villette

- **Chi:** Davide, con Claude
- **Ramo:** `villette-fari` (lavoro 17, colpo 3 delle villette)
- **Cosa cambia per chi gioca:** in macchina chi guida accende e spegne i fari con L (scritto fra i comandi del
  posto di guida e nella tabella dei comandi). Di notte i fari accesi puntati sulla facciata di una villetta, entro
  16 m per un secondo e mezzo, svegliano il padre: grida, sale l'allarme, la famiglia si alza a catena.
- **Come:** `dark` nello stato della macchina (`CarState` e messaggio `car` in `shared/src/index.ts`, tenuto da
  `room.driveCar`); `vehicles/car.ts` spegne i fari se `dark` (di chi guida, o dallo stato per gli altri) ed espone
  `lampsOn`. Chi guida controlla in `night.ts` (`headlightsOnVillas`, raggio sulla facciata contro i muri) e manda
  `headlights`; `room.headlights` controlla che sia lui al volante coi fari accesi e sveglia il padre con
  `setResident`.
- **Lavoro di altri:** `vehicles/car.ts` (Phil): il tasto L, `dark` e la riga dei fari; con L mai premuto tutto come
  prima. `client/index.html`: L nella tabella dei comandi. In `night.ts` la macchina è nei `debug` per le prove.
- **Provato:** typecheck, build. Nel gioco: macchina messa davanti a una villetta coi fari accesi, il padre si
  sveglia; con L i fari si spengono e davanti a un'altra villetta non si sveglia nessuno.
- **Non provato:** due schede (i fari spenti visti dagli altri), con la macchina guidata davvero fino lì.
