# Le mani degli altri si vedono, e le muove solo chi preme

- **Chi:** Phil, con Claude
- **Ramo:** `gesti-visti`
- **Cosa cambia per chi gioca:** cambiando la radio si muove solo la mano di chi ha premuto T, uguale per tutti quelli in
  macchina (prima il gioco tirava a indovinare e dava la colpa a chi stava accanto a chi guida). A piedi si vedono anche dagli
  altri i gesti che prima vedeva solo chi li faceva: prendere, spingere, premere, colpire, mangiare e accendersi una sigaretta,
  lanciare, posare, e il lavoro delle mani tenendo E. Chi porta roba grossa la tiene con le braccia. Sulle due ruote si vede
  la mano che frena.
- **File toccati:** `shared/src/index.ts` (messaggio `gesture`, `work`), `server/src/game.ts`, `room/driving.ts`;
  `client/src/characters/` (`gestures.ts`, `remotePlayers.ts`, `viewmodel.ts`), `game/night/` (`kit.ts`, `rides.ts`,
  `messages/people.ts`), `vehicles/car.ts`, `car/looks.ts`, `car/cabin.ts`, `sidecar.ts`
- **Lavoro di altri:** in prima persona i gesti restano quelli di prima
- **Provato:** prove automatiche (`server/test/gesti-visti.test.ts`); in due nel browser la radio, vista da chi guida e da chi sta
  accanto; tutti i gesti a piedi in fila, fermi a metà
- **Non provato:** su computer diversi; la mano che frena sulle due ruote, vista da un altro
