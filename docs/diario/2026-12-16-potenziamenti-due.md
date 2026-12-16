# Secondo livello di potenziamenti da Prigozhin; il Forte a 40 s

- **Chi:** Phil, con Claude
- **Ramo:** `potenziamenti-due`
- **Cosa cambia per chi gioca:**
  - **Forte:** di base riprende fiato in 40 s (prima 60). Steroidi 30 s; i nuovi steroidi da cavallo (700 lei) 15 s.
  - **Scassinatore:** i nuovi grimaldelli dei servizi segreti (700 lei, dopo gli attrezzi dell'esercito) danno
    serrature ×0,3, cassetti 0,6 s, trappole ×0,5 e una porta quasi muta.
  - **Armato:** il nuovo silenziatore fatto in casa (500 lei, dopo il grilletto limato) toglie il 20% di rumore a
    tutte le armi: barra dei vicini, rumore intorno e scritta della colpa.
  - Il secondo livello si compra solo dopo il primo: il banco lo dice («PRIMA: …») e il server lo controlla.
- **File toccati:** `shared/src/gear.ts` (`BOOSTS.*2`, `silenziatore`, `needs`, `liftRestMs`, `picker`, `gunLoud`),
  `shared/src/index.ts` (testi dei ruoli), `server/src/room.ts`, `client/src/game/night.ts`,
  `client/src/market/arms.ts`, `docs/design.md`.
- **Lavoro di altri:** il banco di Prigozhin e lo sparo sono di Davide. Ho aggiunto solo i livelli e il moltiplicatore
  del rumore.
- **Provato:** typecheck e build. Uno script sulle regole: fiato del Forte 40/30/15 s, numeri dello Scassinatore a
  ogni livello.
- **Non provato:** a schermo.
