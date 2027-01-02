# La milizia: auto con un peso, vicini per palazzo, «Chi è là?»

- **Chi:** Phil, con Claude
- **Ramo:** `milizia-auto`
- **Cosa cambia per chi gioca:**
  - Le volanti hanno un peso: tamponano senza lanciare in aria, sbandano, si ammaccano. Un mezzo vuoto non si attraversa.
  - Ogni palazzo ha la sua barra dei vicini. Si accende una finestra, uno si affaccia e va al telefono: otto secondi per
    stare zitti e farlo tornare a letto. Chi ha chiamato se lo ricorda per due notti.
  - Gli agenti prima di inseguire dicono «Chi è là?», con il punto di domanda a schermo.
  - Contano il buio, i lampioni e i fari spenti. Chi cambia mezzo senza farsi vedere guadagna tempo.
  - Sulla cartina c'è l'ultimo posto dove vi hanno visti.
- **File toccati:**
  - `client/src/npc/militia/`: `carBody.ts` e `doubt.ts` nuovi, `patrols.ts`, `eyes.ts`, `walking.ts`, `driving.ts`
  - `client/src/world/physics.ts`: chi tocca chi
  - `server/src/room/alarm.ts` e `shared/src/blocks.ts`: il conto per palazzo
  - `client/src/npc/wakers.ts`: le finestre
  - `client/src/game/map/sheet.ts`: il segno sulla cartina
- **Lavoro di altri:** la barra dell'arresto e gli armadi di Davide sono rimasti com'erano. La guida di `pursuit.ts` è la
  stessa: ha solo in più i mezzi vuoti da scansare.
- **Provato:**
  - Prove nuove `volanti`, `vicini` e `occhi`.
  - In partita: la finestra accesa con la persona e il telefono, visti dal secondo giocatore; una volante che scansa
    l'auto vuota in viale; «Chi è là?», l'inseguimento a piedi e il segno sulla cartina.
  - La fuga dalla banca saltando alle fasi: la caccia a Navi in due, il quartiere da soli, e da soli la piazza,
    la caccia e il ponte di fila. L'auto resta a terra. Le
    volanti si incastrano quanto nella versione di prima (6% del tempo contro 7–14%, poche prove).
- **Non provato:** il colpo in banca giocato di fila dall'inizio alla fine; il ponte abbassato dalla garitta e attraversato; cinque giocatori veri;
  fari spenti, buio e cambio di mezzo in partita (solo nelle prove automatiche).
