# Il sidecar si usa: ci sale uno, o ci si lega una cosa pesante

- **Chi:** Phil, con Claude
- **Ramo:** `sidecar-usabile`
- **Cosa cambia per chi gioca:** su ogni moto col sidecar il secondo che preme E si siede nel sidecar. Al posto suo ci si può legare
  una cosa pesante (televisore, termosifone, tappeto, casse…): E con la roba in mano la carica, E a moto ferma la riprende. Un
  posto solo: o uno o l'altra. All'alba la roba vale se la moto è al garage.
- **File toccati:** `client/src/vehicles/sidecar.ts` (posto, peso, `strap`), `strap.ts` (nuovo: le cinghie, prima in `moped.ts`),
  `characters/sit.ts` (posa `carrozzino`), `items/loot.ts` (`setMotos`), `game/night/` (`actions/vehicles.ts`, `rides.ts`,
  `homes.ts`, `parts.ts`, `messages/`); `shared/src/index.ts` (stato `sidecar` degli oggetti, messaggio `sidecarLoad`);
  `server/src/room/bikes.ts`, `loot.ts`, `dawn.ts`, `job.ts`, `alarm.ts`, `server/src/jobs.ts`, `heist.ts`, `game.ts`.
- **Prove automatiche:** `moto.test.ts` (posto, carico, alba, moto delle villette), `colpo.test.ts` (moto consegnata col carico).
- **Lavoro di altri:** nessuno. Nessun modello nuovo.
- **Provato:** in due nel gioco con la moto della banda. Uno guida e l'altro nel sidecar, da dentro e da fuori, in corsa; chi
  guida scende e l'altro resta; scende dalla sua parte; i cinque ruoli seduti. Il televisore: preso, caricato, portato in giro,
  ripreso dall'altro; lo vede anche chi entra a notte iniziata. Diciotto oggetti pesanti legati, visti uno per uno.
- **Non provato:** nel gioco, la moto delle villette, quella da rubare e quella del colpo (stesso codice, regole nelle prove
  automatiche); controller, inglese e spagnolo sullo schermo, dentro Discord.
