# I comandi del controller rifatti

- **Chi:** Phil, con Claude
- **Ramo:** `controller-comandi`
- **Perché:** Phil: i comandi di base «fanno pena», certe cose non sono mappate; anche la guida e le marce.
- **Cosa cambia per chi gioca:** X prende e usa, LT posa o mira, Y borse, croce su la luce (torcia o fari). Croce giù apre una
  ruota con tutto quello che non aveva un pulsante (cibo, sospensioni, canzone, sigaretta). La visuale è dolce vicino al centro.
- **Guida:** il grilletto dà gas appena lo si preme (prima niente fino al 30%, poi uno scatto); sterzo dolce al centro; RT parte in
  prima e LT da fermi mette la retro anche per chi cambia a mano. Salire e scalare resta manuale: l'automatico è dell'Autista.
- **File:** `client/src/base/gamepad.ts`, `client/src/ui/padWheel.ts` (nuovo), `client/src/vehicles/car/driving.ts`,
  `client/src/game/night.ts`, `client/src/ui/controlsScreen.ts`, `server/test/controller.test.ts`.
- **Provato nel gioco** con un controller finto: di giorno lavagna, armadio e borse; di notte la ruota, le borse, salire e
  scendere; la guida da Autista e da Forte (prima, seconda, freno, retro).
- **Non provato:** un controller vero, uno Steam Deck, Discord; nel colpo mira e ricarica (solo nelle prove automatiche);
  motorino, moto, auto della fuga, biliardo.
