# Il controller su Steam Deck

- **Chi:** Phil, con Claude
- **Ramo:** `controller-deck`
- **Cosa cambia per chi gioca:** si gioca tutto dal controller, e le scritte dicono i suoi pulsanti: `docs/design.md`,
  «Controller».
- **Cos'era rotto:** si leggeva solo il primo controller che il browser chiama «standard» (se era quello muto, niente);
  lavagna, armadio, negozi e borse volevano il mouse e P non aveva un pulsante, quindi non si sceglieva nemmeno il ruolo;
  le scritte dicevano sempre i tasti. In più: in pausa il grilletto dava ancora gas, e chiudere un menu con A o B faceva
  saltare o accucciare.
- **File:** `client/src/base/gamepad.ts` (quale controller, posti, nomi dei pulsanti), `client/src/ui/padCursor.ts` (nuovo:
  il puntatore, che manda gli stessi eventi del mouse), `client/src/ui/keys.ts` (tasti e pulsanti nelle scritte),
  `controlsScreen.ts` (cosa vede il browser, scheda Pannelli). Prove: `server/test/controller.test.ts`.
- **Una scritta nuova che nomina un tasto:** nei suggerimenti («E · apri») fa da sé; in una frase va controllata la lista in
  `keys.ts` (`padWords`).
- **Provato nel gioco** con un controller finto, normale e come lo dà Linux: menu, scena d'inizio, camminare, ruolo alla
  lavagna, armadio, borse, pausa, uscire di notte. Solo quello normale: prendere una cosa, salire in macchina, gas, pausa, freno.
- **Non provato:** uno Steam Deck vero, un controller vero, dentro Discord.
