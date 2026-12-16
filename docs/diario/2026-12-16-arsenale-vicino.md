# Armi e casse di munizioni nel garage aperto

- **Chi:** Davide, con Claude
- **Ramo:** `arsenale-vicino`
- **Cosa cambia per chi gioca:** nel garage aperto del palazzo 12 ci sono ora uno scaffale di metallo con armi
  (fucili coricati, pistole, caricatori, scatole di cartucce, cassette di zinco, elmetti), una rastrelliera da muro con
  sei fucili e quattro casse di munizioni verdi dell'esercito, due impilate e una aperta con le cartucce. Solo da
  guardare: non si prendono e non si sparano.
- **File toccati:** nuovo `client/src/assets/catalog/oggetti/arsenale.ts` (`fucile-militare`, `scaffale-armi`,
  `rastrelliera-fucili`, `cassa-munizioni` con varianti `chiusa` e `aperta`), `client/src/assets/index.ts` (lo
  aggiunge alla libreria), `client/src/world/garage/open.ts`, `docs/assets.md`, `docs/design.md`.
- **Lavoro di altri:** `assets/index.ts`: due righe aggiunte, niente tolto.
- **Provato:** typecheck, build; in gioco (mock) davanti allo scaffale, alla rastrelliera e alle casse, nessun errore
  in console.
- **Non provato:** con due schede.
