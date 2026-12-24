# L'auto della fuga rifatta, da comprare in officina

- **Chi:** Phil, con Claude
- **Ramo:** `bx-da-garage`
- **Cosa cambia per chi gioca:**
  - **Auto della fuga rifatta** su foto e misure vere: più bassa e più larga, ruote più piccole, lunotto più sdraiato, coda
    e muso giusti, cofano che si apre. Interni completi: sedili, cruscotto, lancette, pedali, leva del cambio, freno a mano,
    manovelle e la leva delle sospensioni, che si muovono.
  - **Si compra** in officina (scheda nuova **auto**, 3500 lei) dopo il primo colpo in banca riuscito, e si scambia con la
    berlina quando si vuole. Ognuna tiene la sua vernice e i suoi pezzi.
  - **Cambio manuale e potenziamenti** come la berlina: motore, marmitta, tre cerchi suoi, ammortizzatori e un kit
    sportivo suo (paraurti davanti e dietro, minigonne, alettone, presa sul cofano).
  - **Si alza e si abbassa** dal posto di guida: K e J (col controller croce su). La vedono tutti.
  - **Freno a mano:** adesso frena anche a marcia inserita, su tutte e due le auto. Prima, lasciato il gas, un filo di
    spinta restava e la fisica ignorava i freni.
- **File toccati:** `blender/auto-fuga/`, `blender/auto-fuga-kit/`, `shared/src/carParts.ts`, `shared/src/garage.ts`,
  `shared/src/index.ts` (`getaway`, `ride`), `server/src/garage.ts`, `server/src/room.ts`, `client/src/vehicles/car.ts`,
  `sidecar.ts`, `client/src/garage/`, catalogo, comandi, `docs/design.md`, `docs/auto/README.md`, `docs/colpo-banca.md`
- **Lavoro di altri:** guida e officina della berlina tenute com'erano, tranne il freno a mano. Sul controller la mappa in
  macchina resta su Back; croce su è passata alle sospensioni.
- **Scelte da confermare** [proposta]: prezzo 3500 lei; altezze -7 / 0 / +10 cm; tasti K e J; da alta, oltre 50 km/h torna
  normale; nel colpo si usa sempre quella rubata, di serie; niente materasso sul tetto.
- **Provato:** acquisto bloccato prima del colpo, colpo giocato fino in fondo e poi acquisto dal pulsante; scambio, vernice,
  tutto il kit, cerchi, motore a cofano aperto; guida con le marce, freni, le tre altezze (anche viste da un secondo
  giocatore), interni, visuale da fuori; colpo con la banda che ha già la sua; baule carico; auto da rubare nella
  preparazione; ponte di Navi saltato da bassa, normale e alta. Prova automatica nuova: `server/test/officina.test.ts`.
- **Non provato:** croce su con un controller vero; una partita intera in più persone con la nuova auto; ogni pezzo combinato con
  ogni altro.
