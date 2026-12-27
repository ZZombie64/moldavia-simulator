# Trappole nuove e stanze a tema

- **Chi:** Phil, con Claude
- **Ramo:** `trappole-stanze`
- **Cosa cambia per chi gioca:** cinque trappole nuove (secchio sopra la porta, colla, biglie, zerbino col campanello,
  pappagallo di guardia) e i modelli delle vecchie rifatti in Blender. Sei piante nuove, ognuna con una stanza a tema
  (distilleria, orto, camera oscura, palestra, radioamatore coi piccioni, sala prove), e un angolo a tema in parte delle
  altre case. Al massimo 8 trappole per casa. Le trappole per terra non finiscono più sotto i tappeti.
- **File toccati:** `shared/src/items.ts` (quali e quante), `shared/src/gear.ts` (cosa si disarma), `server/src/room/homes.ts`
  e `kit.ts` (rumore, campanello che continua), `client/src/items/traps.ts` (posti ed effetti), `game/night/bucket.ts` (il
  secchio in testa), `characters/remotePlayers.ts` (lo si vede agli altri), `world/apartments/temi.ts` e
  `apartmentPlans4.ts` (stanze), `furnish.ts`, `stanze.ts`, `blender/trappole/`, `blender/tema/`, `suoni/`.
- **Lavoro di altri:** nelle piante `classica`, `lungo`, `sartoria` e `studenti` solo un punto da tenere libero; il cane
  di casa di Davide non è cambiato.
- **Provato:** nel gioco, in due: secchio, colla, biglie, campanello e pappagallo che scattano, il secchio in testa visto da
  dentro e dal compagno, chinati sotto il secchio e in mezzo alle biglie, disarmo di secchio, biglie, campanello e
  gabbia, anche in due villette (secchio e biglie); foto delle sei stanze nuove e di quattro angoli a tema; `npm run prove`, `piante`, `garage`, `controllo`.
- **Non provato:** una notte intera giocata con le trappole nuove (se sono troppe o troppo rumorose); i suoni nuovi a
  orecchio; partite su computer diversi.
- **Da sapere:** con sei piante in più ogni casa ha una pianta diversa da prima. `npm run piante -- --casa=a24-1-R`
  disegna la mappa di una casa precisa. Nelle villette il pappagallo non c'è (manca il suo angolo).
