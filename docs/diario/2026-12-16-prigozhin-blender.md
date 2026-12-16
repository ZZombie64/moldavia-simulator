# 2026-12-16 · prigozhin-blender · XVII (con Claude)

## Cosa ho fatto

Dalla lista di fred (`docs/persone-nuove.md`, voce di Davide): il garage di Prigozhin, Prigozhin e le armi nuove
rifatti in Blender. Stessi id, varianti, etichette e punti di prima.

- `blender/arsenale/arsenale.py` (nuovo): `fucile-militare`, `scaffale-armi`, `rastrelliera-fucili`,
  `cassa-munizioni` (`chiusa`, `aperta`), `bandiera-russa`, `pistola` (la rivoltella: pezzi `tamburo`, `cane`,
  `grilletto` coi perni dove erano; punti `bocca`, `finestra`), `pistola-piombini` (punti `bocca`, `finestra`) e
  `garage-aperto`, l'interno del garage: pavimento a lastre con crepe e olio, zoccolo verde e calce scrostata con le
  colature, soffitto e trave coi travetti, cornice d'acciaio del portone coi cardini, tubo dell'elettricità,
  interruttore e un calendario senza scritte.
- `blender/persona/prigozhin.py` (nuovo): Prigozhin (`venditore-armi`) con le persone di `persone.py`: pelato coi
  ciuffi grigi, rughe, naso grosso, robusto, felpa col cappuccio e i lacci, catenina e orologio d'oro, toppe sui
  gomiti, pantaloni della tuta con le righe, calzini bianchi e ciabatte. Stessi perni (`gamba-s/d`, `braccio-s/d`).
- `catalog/oggetti/arsenale.ts`: ogni voce fa `k.model(...)`; restano le scatole d'urto di prima (la cassa ora ne ha
  una con `k.collider` al posto del blocco pieno). Voce nuova `garage-aperto`. Tolti i modelli a scatole in codice.
- `catalog/oggetti/armi.ts`: la `pistola` fa `k.model('pistola')`; la doppietta resta in codice.
- `world/garage/open.ts`: le scatole non piene di dentro (pavimento, zoccolo, calce, trave) sono il modello
  `garage-aperto`; i muri pieni coi colori del palazzo restano lì. Il modello è fatto per un palazzo profondo 12 m:
  se cambia, `open.ts` lo dice con un errore, come già fa per `ARMS_DEALER`.

## Parti di altri che ho toccato

- `arsenale.ts`, `armi.ts`, `open.ts` (Davide): tolti i modelli a scatole che ora sono in Blender, tenuti id,
  varianti, collisori, punti e posizioni.

## Provato

- In mock: il garage di giorno (Prigozhin davanti alle casse, guarda il portone; bandiera, scaffale, rastrelliera).
- `assetMesh('pistola')`: tag e perni `tamburo` (0; 0,06; -0,046), `cane`, `grilletto` uguali a prima; punti
  `bocca` e `finestra` anche sulla pistola a piombini.
- `npm run typecheck`, `npm run build`, `npm run controllo`.

## Non provato

- Le armi in mano (Q) sparando, e il garage di notte con la saracinesca giù: il guscio di notte non l'ho toccato.
