# I bambini spariscono in una nebbiolina rossa

- **Chi:** Phil, con Claude
- **Ramo:** `bambini-fumo`
- **Cosa cambia per chi gioca:** un bambino colpito da uno sparo o preso dalla macchina non cade e non si fa male:
  sparisce in una nebbiolina rossa, con un «puff», su tutti gli schermi. Torna il giorno o la notte dopo. Vale per i
  bambini che camminano, quelli alla sabbiera, attorno al castello e sull'altalena.
- **File toccati:**
  - `client/src/npc/life.ts`: la lista dei bambini (`kids`), `vanishKid`, `bringBackKids`; chi è sparito non si vede.
  - `client/src/npc/streetBodies.ts`: la nuvola (sbuffi che salgono e svaniscono), i bambini fra i bersagli dei colpi.
  - `client/src/combat/shooting.ts`: `KID`, la sagoma della persona in piccolo per i colpi.
  - `client/src/assets/catalog/oggetti/fumo-rosso.ts` (nuovo): `fumo-rosso` (prima fumo nero, poi Phil l'ha voluto rosso e leggero, a nebbiolina: batuffoli trasparenti che si allargano e sfumano). `audio/sfx.ts`: `puff`.
  - `client/src/main.ts`: chi guida dice al server quale bambino ha preso (`{ t: 'kid' }`), tutti lo fanno sparire.
  - `client/src/game/night.ts`: un colpo su un bambino lo fa sparire; la scritta del colpo nelle due lingue.
  - `shared/src/index.ts` (`ShotHit` `kid`, messaggi `kid`), `server/src/game.ts`, `server/src/room.ts`: il server
    accetta il colpo senza ucciderlo e rimanda l'investimento a tutti, solo se lo dice chi guida.
  - `docs/design.md` (regola «Per strada»), `docs/assets.md`.
- **Lavoro di altri:** `life.ts`, `streetBodies.ts`, `main.ts` sono di Davide (randagi, investimenti): solo aggiunte, i
  passanti e i randagi funzionano come prima.
- **Provato:** typecheck, build. In locale, di giorno: la nuvola (prima nera, poi rossa) al posto del bambino sull'altalena; alla guida,
  il messaggio al server fa sparire il bambino.
- **Non provato:** l'investimento guidando davvero contro un bambino (scappano quasi sempre); il colpo d'arma (si spara
  solo di notte, quando i bambini sono a casa); la seconda scheda che lo vede sparire (stesso messaggio per tutti).
