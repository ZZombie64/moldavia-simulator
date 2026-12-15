# Il motorino di Fred, veloce, che cade e striscia; il baule più piccolo da aprire

- **Chi:** Phil, con Claude
- **Ramo:** `motorino-fred`
- **Cosa cambia per chi gioca:**
  - **Motorino di Fred** [deciso da Phil]: parcheggiato fuori dalla saracinesca del garage. Ci sale solo chi ha il
    ruolo Fred (gli altri leggono «È il motorino di Fred»); E sale e scende, W gas, S freno (da fermo indietro coi
    piedi), A/D piega, SPAZIO blocca la ruota dietro, H clacson. Gli altri vedono Fred seduto sopra.
  - **Fisica sua** (`vehicles/moped.ts`, niente veicolo di Rapier): bicicletta con le gomme che scivolano, potenza
    costante col variatore, trazione dietro che col gas giù in basso molla (sovrasterzo), trasferimento di carico,
    piega in curva (la visuale si inclina), impennata partendo, scende e sale i marciapiedi bassi, salta giù dai
    gradini, rumore del due tempi (voce `motorino` in `sfx.ts`), di notte si sente.
  - **Schianti** [deciso da Phil: «si schianta, ragdolla e slida per terra»]: contro un muro oltre 8 m/s, o di
    traverso oltre 1 rad sopra 6 m/s, Fred diventa ragdoll (la caduta di sempre, `fallMe`) e scivola, il motorino si
    sdraia di lato e striscia finché si ferma; resta per terra (anche per gli altri) finché Fred non risale.
  - **Baule:** la zona per aprirlo è più piccola (da 2 m invece di 2,8, guardandolo entro ~20° invece di ~35°).
- **File toccati:** `client/src/vehicles/moped.ts` (nuovo), `assets/catalog/veicoli/veicoli.ts` (modello
  `motorino` e `MOPED`), `game/night.ts` (salire, scendere, cadere, comandi, rumore; `lookingAt` col cono
  facoltativo), `main.ts`, `characters/player.ts` (il `ride` può inclinare la visuale: `roll`), `audio/sfx.ts`,
  `shared/src/index.ts` (`MopedState`, `MOPED_HOME`, messaggi `mopedRide` e `moped`, snapshot), `server/src/room.ts` e
  `game.ts` (chi è sopra, solo Fred, vicino; si scende arrestati, uscendo, cambiando ruolo, salendo in macchina; a
  ogni fase si svuota, all'alba torna al garage; chi è caduto manda ancora per 6 s dove striscia), documenti.
- **Lavoro di altri:** `night.ts` e `player.ts` sono di tanti: solo aggiunte (il motorino non tocca la macchina; il
  controllo «non sono in macchina → scendo» ora salta il motorino). Il baule è codice di fred: cambiata solo la soglia.
- **Provato** (modalità mock, due schede, Fred e Forte): 0–50 km/h in 3,35 s, 78 km/h dopo 150 m; frena da 50 in
  12 m; curva in 1,2 s da 30 km/h col gas: gira 75°, coda fuori 8,5° in media (30° al massimo), senza gas 1°, a 60
  km/h col gas 3,4°; muro piano: rimbalza e resta in sella; muro forte e scivolata di traverso: Fred per terra, il
  motorino sdraiato striscia ~6 m da 36 km/h, e l'altra scheda lo vede per terra; Forte non riesce a salire; l'altra
  scheda vede Fred seduto sopra. Typecheck e build.
- **Non provato:** a mano con mouse e tastiera dal vivo, il controller, il clacson sentito dall'altra scheda, il
  motorino contro la milizia e i passanti (non li investe: ci sbattono contro come contro un muro), dentro Discord.
