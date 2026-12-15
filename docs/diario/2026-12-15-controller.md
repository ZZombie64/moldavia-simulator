# Il controller

- **Chi:** Davide, con Claude
- **Ramo:** `controller`, dalla lista di Phil in `docs/mappa/davide.md` (punto 5)
- **Cosa cambia per chi gioca:** si gioca anche col controller (Xbox, PlayStation o altri col layout standard del
  browser), a piedi e in macchina. I tasti sono in `docs/design.md`, «Controller», e in breve nella schermata dei
  comandi.
- **Come:** `client/src/ui/gamepad.ts` legge il controller con la Gamepad API a ogni fotogramma (lo chiama `main.ts`) e
  manda gli stessi eventi della tastiera e del clic: così inventario, E tenuto, accucciarsi col colpetto, pausa e il
  resto funzionano senza toccare nulla. Le cose analogiche le leggono direttamente: `player.ts` (camminare piano o
  forte, guardarsi intorno) e `vehicles/car.ts` (gas e freno quanto si premono i grilletti, sterzo con la levetta).
  `night.ts` lascia sparare anche senza il mouse catturato, ma solo per i clic che vengono dal controller.
- **File di altri toccati:** `characters/player.ts`, `vehicles/car.ts`, `game/night.ts`, `main.ts`, `client/index.html`
  (una riga nei comandi): solo aggiunte; con la tastiera e il mouse non cambia niente.
- **Provato** (con un controller finto nella pagina, al posto di `navigator.getGamepads`): levetta tutta avanti 3,2 m
  al secondo, piegata poco 0,9; levetta premuta di corsa 5,6 m/s, che finisce quando la si lascia; levetta destra
  2,6 rad/s; A salta; Y apre e chiude l'inventario; Start mette in pausa e A rientra; in macchina RT parte, la levetta
  sterza, LT frena e, da fermi con l'automatico, va in retro, con gli stessi numeri di W e S; di notte, col mouse non
  catturato, RB tira fuori la pistola e RT spara. `typecheck`, `build`.
- **Non provato:** un controller vero, e dentro Discord: lì il controller si legge solo se la finestra di Discord lo
  permette. Se non lo permette, il gioco non si rompe: resta con tastiera e mouse. Da provare chi ha un controller.
- **Da fare dopo:** le scritte a schermo dicono ancora «E»; trascinare la roba nell'inventario e i bottoni dei pannelli
  restano col mouse.
