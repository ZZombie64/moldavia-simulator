# Piombini di base, rivoltella a 5 colpi

- **Chi:** Davide, con Claude
- **Ramo:** `rivoltella`
- **Cosa cambia per chi gioca:**
  - L'Armato parte con la pistola a piombini, gratis. L'arma comprata da Prigozhin la sostituisce, come prima fra pistola
    e doppietta; i piombini si ricomprano a 100 lei.
  - La pistola diventa una rivoltella: 250 lei, 5 colpi (prima 4). Il tamburo gira di un quinto a ogni colpo, niente
    bossoli che saltano fuori; a schermo un'icona sua.
  - I piombini fanno il 30% del rumore di prima (barra 0.9 invece di 3, rumore 1.2 invece di 4) e dopo lo sparo non
    esce più «X ha sparato»: niente colpa, niente eco dello sparo.
- **File toccati:** `shared/src/gear.ts` (`weaponOf`, prezzi, colpi, rumore), `shared/src/armsDealer.ts` (commento),
  `server/src/room.ts` (`shot`), `client/src/assets/catalog/oggetti/armi.ts` (asset `pistola` rifatto come
  rivoltella), `client/src/characters/viewmodel.ts` (tamburo al posto del carrello), `client/src/combat/gunfx.ts`,
  `client/src/game/night.ts`, `client/src/game/hud.ts`, `client/index.html` (icona), `client/src/items/wardrobe.ts`,
  `docs/design.md`, `docs/assets.md`.
- **Lavoro di altri:** il modello `pistola` di Phil (in `armi.ts`) è sostituito dalla rivoltella su richiesta di Davide;
  in `viewmodel.ts` il carrello che scorre è diventato il tamburo che gira; in `gunfx.ts` la pistola non butta più
  bossoli; in `hud.ts` la sagoma vecchia ora è quella dei piombini.
- **Da sapere:** chi non aveva comprato niente prima portava la pistola gratis: ora porta i piombini. Chi aveva la
  doppietta la tiene.
- **Provato:** typecheck, build; copione sul server (si parte coi piombini, non si ricomprano se li hai, rivoltella a
  250, piombini ricomprati a 100, vecchi salvataggi, sparo a piombini senza «ha sparato»); in gioco (mock) rivoltella
  comprata da Prigozhin, in mano con l'icona e i 5 colpi, uno sparo senza errori.
- **Non provato:** due schede.
