# Prigozhin vende i potenziamenti dei ruoli: steroidi, attrezzi da scasso, grilletto limato

- **Chi:** Phil, con Claude
- **Ramo:** `steroidi-prigozhin`
- **Cosa cambia per chi gioca:**
  - **Forte:** dopo un lancio riprende fiato in 60 s (prima 20). Con gli steroidi di Prigozhin (300 lei) in 30 s.
  - **Scassinatore:** senza potenziamento è più lento e rumoroso di prima: serrature ×0,65 invece di ×0,45, cassetti
    1,1 s invece di 0,9, trappole ×0,85 invece di ×0,7, rumore della porta 2,2 invece di 1,2. Gli attrezzi da scasso
    dell'esercito (300 lei) riportano i numeri di prima.
  - **Armato:** i colpi si ricaricano ogni notte come sempre (Phil: niente caricatori). Il grilletto limato (300 lei)
    dimezza l'attesa fra un colpo e l'altro e la ricarica della doppietta.
  - **Autista e Fred:** niente.

  Li compra solo chi fa quel ruolo, con la cassa della banda, e restano. Il banco di Prigozhin li mostra insieme alle
  armi.

- **Come:**
  - `BOOSTS`, `Gear.boosts`, `liftRestMs`, `picker` e `gunPace` in `shared/src/gear.ts`; si comprano come le armi
    (`boost:<id>`, `isDealerStock`);
  - il server controlla il ruolo e usa `liftRestMs` per il fiato del Forte.
- **File toccati:** `shared/src/gear.ts`, `shared/src/armsDealer.ts`, `shared/src/index.ts` (testi dei ruoli),
  `server/src/room.ts`, `client/src/game/night.ts`, `client/src/items/lift.ts`, `client/src/market/arms.ts`,
  `docs/design.md`.
- **Lavoro di altri:** il banco di Prigozhin (`arms.ts`) e il lancio del Forte (`lift.ts`) li hanno fatti Davide e
  Phil. Ho aggiunto i potenziamenti e il tempo di recupero che dipende dalla roba; il resto è com'era.
- **Provato:** typecheck e build. Uno script sulle regole: valori di base, valori coi potenziamenti, acquisto, id
  sbagliati.
- **Non provato:** nel gioco (banco di Prigozhin a schermo, lancio col fiatone di 60 s, scasso più lento).
