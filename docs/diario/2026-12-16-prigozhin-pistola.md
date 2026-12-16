# Prigozhin vende anche la pistola; un'arma sola; il suo garage chiude di notte

- **Chi:** Davide, con Claude
- **Ramo:** `prigozhin-pistola`
- **Cosa cambia per chi gioca:**
  - L'Armato ha un'arma sola. All'inizio la pistola, gratis come prima. Comprare la doppietta da Prigozhin la
    sostituisce; ricomprare la pistola da lui (300 lei, nessun grado) sostituisce la doppietta. Quella che porti non si
    ricompra («Ce l'hai già»). All'armadio del covo non si sceglie più fra le due: la scheda ARMI mostra quella che porti.
  - Le armi le compra solo l'Armato, come sempre: per gli altri ruoli il listino dice «SOLO ARMATO» e il server rifiuta.
  - Di notte il garage di Prigozhin è chiuso: saracinesca giù e un muro nel portone, come lo Sputnik e i vestiti.
- **File toccati:** `shared/src/gear.ts` (`PISTOL`, `offerOf`/`withOffer` per 'pistola', arma posseduta = quella che
  porti), `shared/src/armsDealer.ts` (`DEALER_STOCK` con la pistola), `server/src/room.ts` (`buyGear`: solo l'Armato;
  `arm`: niente scambi gratis), `client/src/market/arms.ts`, `client/src/game/night.ts` (il ruolo al listino),
  `client/src/items/wardrobe.ts` (scheda ARMI), `client/src/world/city/city.ts` (saracinesca e muro di notte, coi
  negozi), `docs/design.md`.
- **Lavoro di altri:** `docs/design.md`, «Una sola arma a notte» (di Phil, [deciso]): cambiato su richiesta di Davide, con
  la nota. In `room.ts` `arm` accetta solo l'arma che già porti. In `city.ts` righe aggiunte nel blocco del garage aperto.
- **Provato:** typecheck, build; copione sul server (pistola già posseduta rifiutata, il Forte non compra, doppietta
  comprata, scambio gratis all'armadio rifiutato, pistola ricomprata, doppietta al covo rifiutata); in gioco (mock) il
  listino di giorno, la saracinesca giù di notte e che non si passa.
- **Non provato:** un acquisto dal listino in gioco (la banda di prova non ha soldi), due schede.
- **Da sapere:** chi aveva già la doppietta e aveva scelto la pistola all'armadio ora porta la pistola; per riavere la
  doppietta la ricompra.
