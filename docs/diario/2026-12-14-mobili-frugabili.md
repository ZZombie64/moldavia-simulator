# Mobili da frugare

- **Chi:** XVII, con Claude
- **Ramo:** `mobili-frugabili` (parte da `casa-blender`)
- **Cosa cambia per chi gioca:** negli appartamenti comodino, scrivania, valigia, toeletta, cassapanca, cassettiera,
  secrétaire, credenza, mobile della TV e scarpiera si frugano: guardandoli da vicino, TIENI E (1,4 s; lo
  Scassinatore 0,9), un po' di rumore, e il mobile si apre davvero (cassetti fuori, ante aperte, coperchio su, valigia
  stesa per terra). Dentro c'è roba piccola che prima non c'era: 1–3 pezzi nelle case povere, 2–5 nelle ricche
  (soldi, orologi, anelli, calzini, videocassette, walkman, collane, icone, cognac). Armadio, letto, fornello, water e
  lavandino restano come sono.
- **Modelli:** tutti e dieci rifatti in Blender, chiusi e aperti (`blender/<mobile>/`). Il comodino tiene la lampada
  (accesa o spenta). Misure, colori («legno», «pelle», «cuscino», «paralume») e punti d'appoggio come prima.
- **Come funziona:**
  - `shared/items.ts`: `DRAWER_FURNITURE`; `rollApartment` aggiunge in fondo gli oggetti con `drawer`, con un
    generatore suo (`aptId/cassetti`), così il resto della casa resta uguale.
  - `world/apartments/apartment.ts`: questi mobili non si cuociono nella casa (solo collisore, luci e punti) e finiscono
    in `apt.drawers`.
  - `items/drawers.ts` (nuovo): li disegna, una geometria per casa, chiusi o aperti; quale guardare e dove sta la roba
    dentro. Vive in `main.ts`, come il bottino.
  - `items/loot.ts`: un oggetto con `drawer` va nel mobile `drawer % quanti mobili ha la casa` e si vede solo quando
    quel mobile è aperto.
  - Messaggi `rummage` / `rummaged`; il server segna "aptId:mN" in `opened` e fa prendere la roba dei cassetti solo
    dopo che in quella casa si è frugato (quale mobile lo sa il client: va bene fra amici, come il movimento).
  - `game/night.ts`: il mobile chiuso che si guarda (`drawer`), il lavoro tenendo E, la scritta, il suono.
- **File toccati:** quelli sopra, più `catalog/casa/casa.ts` e `arredi.ts` (i dieci `build`), `net/net.ts`,
  `server/src/index.ts`, `server/src/room.ts`, `shared/src/index.ts`, `docs/design.md` ([proposta]), `docs/assets.md`.
- **Lavoro di altri:** `room.ts` e `night.ts` sono da toccare uno per volta: qui solo aggiunte piccole, a fianco di
  quelle dei posti chiusi. `apartment.ts`, `loot.ts` e i cataloghi sono di Phil.
- **Provato:** typecheck, build, `npm run controllo`; i venti modelli in galleria; in una casa i mobili chiusi e poi
  aperti; di notte in mock: porta aperta, mobile frugato, il server lo segna e la roba nel cassetto si prende.
- **Non provato:** tenere E davvero in una partita con gli abitanti in casa; in due giocatori.
